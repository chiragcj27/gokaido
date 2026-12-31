import type { Request, Response } from "express";
import ExcelJS from "exceljs";
import type { z } from "zod";
import {
  Order,
  Cart,
  Product,
  Address,
  Coupon,
  User,
  mongoose,
  type ICartItem,
  type IOrder,
  type OrderStatus,
} from "@gokaido/database";
import {
  createOrderSchema,
  adminOrderFilterSchema,
  adminOrderListQuerySchema,
  adminUpdateOrderSchema,
} from "../schemas/order.schema.js";
import { addSheet, EXPORT_ROW_LIMIT, istDateRange, sendWorkbook } from "../utils/excel.js";
import { validateCoupon } from "../utils/coupon.js";
import { escapeRegex } from "../utils/regex.js";
import { gatewayTxnNo, generateOrderNumber } from "../utils/orderNumber.js";
import {
  GiftUnavailableError,
  InsufficientPointsError,
  buildGiftItems,
  creditOrderPoints,
  expireDuePoints,
  getMembership,
  redeemPoints,
  releaseOrderPoints,
  restoreRedeemedPoints,
  reverseOrderPoints,
} from "../services/rewards.js";
import {
  initiateSale,
  checkTransactionStatus,
  verifyInboundHash,
  getSecretKey,
} from "../services/iciciPg.js";
import { notifyOrder, type OrderEvent } from "../services/notifications.js";

const SITE_URL = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const API_PUBLIC_URL = (process.env.API_PUBLIC_URL ?? "http://localhost:3001").replace(/\/$/, "");
const GUEST_FALLBACK_EMAIL = "guest@icicibank.com";

type OwnerFilter = { user: string } | { guestId: string };

function resolveOwnerFilter(req: Request): OwnerFilter | null {
  if (req.user) return { user: req.user.id };
  const guestId = req.header("x-guest-id")?.trim();
  if (guestId) return { guestId };
  return null;
}

class InsufficientStockError extends Error {
  constructor(public productName: string, public available: number) {
    super(`Only ${available} of ${productName} in stock`);
  }
}

async function restoreStock(order: { items: IOrder["items"] }): Promise<void> {
  await Promise.all(
    order.items.map((item) =>
      Product.updateOne(
        { _id: item.product, "variants.sku": item.variantSku },
        { $inc: { "variants.$.stock": item.quantity } }
      )
    )
  );
}

// Reserves stock (paid and gift lines alike) and deducts the points spent on
// gifts for an order —
// shared by createOrder and retryPayment so both attempts get the identical
// atomicity guarantee: the $gte guard in the stock/points update filters
// means a concurrent request racing the same inventory or balance can't
// double-spend it, and either both succeed together in the transaction or
// neither is left half-applied.
async function reserveStockAndPoints(
  order: mongoose.HydratedDocument<IOrder>,
  userId: string | undefined,
  session: mongoose.ClientSession
): Promise<void> {
  for (const item of order.items) {
    const result = await Product.updateOne(
      {
        _id: item.product,
        variants: { $elemMatch: { sku: item.variantSku, stock: { $gte: item.quantity } } },
      },
      { $inc: { "variants.$.stock": -item.quantity } },
      { session }
    );
    if (result.modifiedCount === 0) {
      throw new InsufficientStockError(item.productName, 0);
    }
  }

  if (order.rewardPointsUsed > 0 && userId) {
    await redeemPoints(order, userId, order.rewardPointsUsed, session);
  }
}

// Applies a gateway result (from the browser return, the server-to-server
// advice, or a manual status check) to an order. Idempotent — a second call
// after the order is already "paid" is a no-op, since the return and advice
// channels can both fire for the same attempt.
async function applyGatewayResult(
  order: mongoose.HydratedDocument<IOrder>,
  result: {
    responseCode?: unknown;
    txnID?: unknown;
    paymentID?: unknown;
    paymentMode?: unknown;
  }
): Promise<void> {
  if (order.payment.status === "paid") return;

  const responseCode = typeof result.responseCode === "string" ? result.responseCode : "";
  const isSuccess = responseCode === "000" || responseCode === "0000";
  const isPending = responseCode === "R1000";

  // The team cancelled it while the customer was still on the payment page.
  // Its stock and points are already released, so don't revive it: record
  // the payment as owed back (refunds happen outside the website).
  if (order.status === "cancelled") {
    if (isSuccess && order.payment.status !== "refunded") {
      order.payment.status = "refunded";
      if (typeof result.txnID === "string") order.payment.txnID = result.txnID;
      if (typeof result.paymentID === "string") order.payment.paymentID = result.paymentID;
      order.payment.responseCode = responseCode;
      order.payment.paidAt = new Date();
      order.statusHistory.push({
        status: "cancelled",
        timestamp: new Date(),
        note: "Payment received after cancellation — refund it outside the website",
      });
      await order.save();
    }
    return;
  }

  if (isSuccess) {
    order.payment.status = "paid";
    if (typeof result.txnID === "string") order.payment.txnID = result.txnID;
    if (typeof result.paymentID === "string") order.payment.paymentID = result.paymentID;
    if (typeof result.paymentMode === "string") order.payment.paymentMode = result.paymentMode;
    order.payment.responseCode = responseCode;
    order.payment.paidAt = new Date();
    order.status = "confirmed";
    order.statusHistory.push({
      status: "confirmed",
      timestamp: new Date(),
      note: "Payment confirmed by ICICI PG",
    });
    if (order.couponCode) {
      await Coupon.updateOne({ code: order.couponCode }, { $inc: { usedCount: 1 } });
    }
    await creditOrderPoints(order);
  } else if (isPending) {
    order.payment.responseCode = responseCode;
  } else if (order.payment.status !== "failed") {
    order.payment.status = "failed";
    order.payment.responseCode = responseCode || undefined;
    await restoreStock(order);
    await restoreRedeemedPoints(order);
  }

  await order.save();
  if (isSuccess) {
    await clearPaidCart(order);
    notifyStatus(order);
  }
}

// Empties the customer's saved bag once its order is paid, unless they've
// changed the bag since (a late callback must not wipe a newer one).
async function clearPaidCart(order: mongoose.HydratedDocument<IOrder>): Promise<void> {
  if (!order.user) return;
  await Cart.updateOne(
    { user: order.user, itemsChangedAt: { $not: { $gt: order.createdAt } } },
    { $set: { items: [], couponDiscount: 0 }, $unset: { appliedCoupon: "" } }
  );
}

// Customer notification sent when an order lands in each status.
const STATUS_EVENTS: Partial<Record<OrderStatus, OrderEvent>> = {
  confirmed: "order_confirmed",
  shipped: "order_shipped",
  delivered: "order_delivered",
  cancelled: "order_cancelled",
};

function notifyStatus(order: mongoose.HydratedDocument<IOrder>): void {
  const event = STATUS_EVENTS[order.status];
  if (event) notifyOrder(order, event);
}

// Only the team cancels (customers can't, client policy), at any stage.
const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: ["cancelled"],
  cancelled: [],
};

// Admin cancel. There is no gateway refund: for a paid order the money goes
// back outside the website, so payment is only marked "refunded" (shown as
// "Cancelled & Refunded"). Stock and redeemed points come back only if the
// order hadn't left the warehouse; points it earned are always reversed.
async function cancelOrder(order: mongoose.HydratedDocument<IOrder>): Promise<void> {
  const dispatched = order.status === "shipped" || order.status === "delivered";
  const { status: paymentStatus } = order.payment;

  // A failed payment already released its stock and points.
  if (!dispatched && (paymentStatus === "paid" || paymentStatus === "pending")) {
    await restoreStock(order);
    await restoreRedeemedPoints(order);
  }
  if (paymentStatus === "paid") {
    await reverseOrderPoints(order);
    order.payment.status = "refunded";
  } else {
    order.payment.status = "cancelled";
  }
  order.status = "cancelled";
}

export async function createOrder(req: Request, res: Response): Promise<void> {
  const filter = resolveOwnerFilter(req);
  if (!filter) {
    res.status(400).json({ error: "Authentication or X-Guest-Id header required" });
    return;
  }

  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });
    return;
  }

  const cart = await Cart.findOne(filter);
  if (!cart || cart.items.length === 0) {
    res.status(400).json({ error: "Your cart is empty" });
    return;
  }

  // Resolve shipping address: saved address (auth only) or inline (guest, or
  // an authenticated customer shipping to a one-off address).
  let shippingAddress: {
    name: string;
    mobile: string;
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  };
  if (parsed.data.addressId) {
    if (!req.user) {
      res.status(400).json({ error: "addressId requires authentication" });
      return;
    }
    const address = (await Address.findOne({
      _id: parsed.data.addressId,
      user: req.user.id,
    }).lean()) as
      | {
          name: string;
          mobile: string;
          line1: string;
          line2?: string;
          city: string;
          state: string;
          pincode: string;
        }
      | null;
    if (!address) {
      res.status(404).json({ error: "Address not found" });
      return;
    }
    shippingAddress = {
      name: address.name,
      mobile: address.mobile,
      line1: address.line1,
      line2: address.line2,
      city: address.city,
      state: address.state,
      pincode: address.pincode,
    };
  } else if (parsed.data.shippingAddress) {
    shippingAddress = parsed.data.shippingAddress;
  } else {
    res.status(400).json({ error: "Either addressId or shippingAddress is required" });
    return;
  }

  if (!req.user && !parsed.data.guestName) {
    res.status(400).json({ error: "guestName is required for guest checkout" });
    return;
  }

  const subtotal = (cart.items as ICartItem[]).reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  // Validated again here: the discount saved on the cart may be from before the
  // coupon expired or was used up on another order.
  let couponDiscount = 0;
  if (cart.appliedCoupon) {
    const coupon = await validateCoupon(
      cart.appliedCoupon,
      req.user?.id,
      (cart.items as ICartItem[]).map((i) => ({
        product: String(i.product),
        quantity: i.quantity,
        unitPrice: i.unitPrice,
      }))
    );
    if ("error" in coupon) {
      res.status(400).json({ error: `${cart.appliedCoupon}: ${coupon.error}` });
      return;
    }
    couponDiscount = coupon.discount;
  }
  const deliveryCharge = 0; // TODO: real shipping-cost policy, not yet specified by client

  // Reward gifts: picked at checkout, shipped at ₹0, paid for in points —
  // never a discount on the bill (see apps/api/src/utils/rewardPoints.ts).
  const cartItems = cart.items as ICartItem[];
  const giftSelections = parsed.data.gifts ?? [];
  let giftItems: IOrder["items"] = [];
  if (giftSelections.length > 0) {
    if (!req.user) {
      res.status(400).json({ error: "Log in to redeem reward gifts" });
      return;
    }
    if (!cartItems.some((i) => i.unitPrice > 0)) {
      res.status(400).json({ error: "A gift can only be redeemed together with a purchase" });
      return;
    }
    try {
      const membership = await getMembership(req.user.id);
      giftItems = await buildGiftItems(giftSelections, membership.tier);
    } catch (err) {
      if (err instanceof GiftUnavailableError) {
        res.status(400).json({ error: err.message });
        return;
      }
      throw err;
    }
    // Expired batches must be swept before spending, or the balance overstates.
    await expireDuePoints({ userId: req.user.id });
  }
  const rewardPointsUsed = giftItems.reduce((sum, i) => sum + (i.pointsCost ?? 0), 0);

  const total = Math.round(Math.max(subtotal - couponDiscount + deliveryCharge, 0) * 100) / 100;

  const orderNumber = await generateOrderNumber();
  const merchantTxnNo = gatewayTxnNo(orderNumber);

  const order = new Order({
    orderNumber,
    user: req.user?.id,
    guestName: !req.user ? parsed.data.guestName : undefined,
    guestMobile: !req.user ? shippingAddress.mobile : undefined,
    guestEmail: !req.user ? parsed.data.guestEmail : undefined,
    items: cartItems.map((item) => ({
      product: item.product,
      productName: item.productName,
      variantSku: item.variantSku,
      variantColor: item.variantColor,
      variantSize: item.variantSize,
      variantImage: item.variantImage,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.quantity * item.unitPrice,
    })).concat(giftItems),
    shippingAddress,
    deliveryInstructions: parsed.data.deliveryInstructions,
    subtotal,
    deliveryCharge,
    couponCode: cart.appliedCoupon,
    couponDiscount,
    rewardPointsUsed,
    rewardPointsValue: 0,
    total,
    payment: { gateway: "icici", merchantTxnNo, status: "pending" },
    status: "placed",
    statusHistory: [{ status: "placed", timestamp: new Date() }],
  });

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await reserveStockAndPoints(order, req.user?.id, session);
      await order.save({ session });
    });
  } catch (err) {
    if (err instanceof InsufficientStockError) {
      res.status(400).json({ error: `${err.productName} no longer has enough stock` });
      return;
    }
    if (err instanceof InsufficientPointsError) {
      res.status(400).json({ error: err.message });
      return;
    }
    throw err;
  } finally {
    await session.endSession();
  }

  let customerEmailID = parsed.data.guestEmail ?? GUEST_FALLBACK_EMAIL;
  if (req.user) {
    const authUser = (await User.findById(req.user.id).select("email").lean()) as
      | { email?: string }
      | null;
    customerEmailID = authUser?.email ?? GUEST_FALLBACK_EMAIL;
  }

  const saleResult = await initiateSale({
    merchantTxnNo,
    amount: total,
    customerEmailID,
    customerMobileNo: shippingAddress.mobile,
    customerName: shippingAddress.name,
    returnURL: `${API_PUBLIC_URL}/api/orders/payment-return`,
  });

  if (saleResult.responseCode !== "R1000" || !saleResult.redirectURI || !saleResult.tranCtx) {
    order.payment.status = "failed";
    await restoreStock(order);
    await restoreRedeemedPoints(order);
    await order.save();
    res.status(502).json({
      error: saleResult.responseDescription ?? "Could not initiate payment. Please try again.",
    });
    return;
  }

  order.payment.tranCtx = saleResult.tranCtx;
  await order.save();

  // A customer's bag is kept until the payment succeeds (clearPaidCart), so an
  // abandoned payment can be reminded about. Guests can't be reminded.
  if (!req.user) {
    cart.items = [];
    cart.appliedCoupon = undefined;
    cart.couponDiscount = 0;
    await cart.save();
  }

  res.status(201).json({
    order,
    redirectURI: saleResult.redirectURI,
    tranCtx: saleResult.tranCtx,
  });
}

export async function paymentReturn(req: Request, res: Response): Promise<void> {
  const body = req.body as Record<string, unknown>;
  const merchantTxnNo = typeof body.merchantTxnNo === "string" ? body.merchantTxnNo : undefined;

  if (!verifyInboundHash(body, getSecretKey()) || !merchantTxnNo) {
    res.redirect(303, `${SITE_URL}/checkout/failed?reason=invalid_response`);
    return;
  }

  const order = await Order.findOne({ "payment.merchantTxnNo": merchantTxnNo });
  if (!order) {
    res.redirect(303, `${SITE_URL}/checkout/failed?reason=order_not_found`);
    return;
  }

  await applyGatewayResult(order, body);

  const outcome =
    order.payment.status === "paid" ? "success" : order.payment.status === "failed" ? "failed" : "pending";
  res.redirect(303, `${SITE_URL}/orders/${order.orderNumber}?status=${outcome}`);
}

export async function paymentAdvice(req: Request, res: Response): Promise<void> {
  const body = req.body as Record<string, unknown>;
  const merchantTxnNo = typeof body.merchantTxnNo === "string" ? body.merchantTxnNo : undefined;

  if (!verifyInboundHash(body, getSecretKey()) || !merchantTxnNo) {
    res.sendStatus(400);
    return;
  }

  const order = await Order.findOne({ "payment.merchantTxnNo": merchantTxnNo });
  if (!order) {
    res.sendStatus(200); // acknowledge delivery even if we can't match it, per spec guidance
    return;
  }

  await applyGatewayResult(order, body);
  res.sendStatus(200);
}

export async function listMyOrders(req: Request, res: Response): Promise<void> {
  const orders = await Order.find({ user: req.user!.id }).sort({ createdAt: -1 });
  res.json({ orders });
}

export async function getOrder(req: Request, res: Response): Promise<void> {
  const order = await Order.findOne({ _id: req.params.id, user: req.user!.id });
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json({ order });
}

export async function checkPaymentStatus(req: Request, res: Response): Promise<void> {
  const order = await Order.findOne({ _id: req.params.id, user: req.user!.id });
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  // No txnID is required: this endpoint exists for orders whose return/advice
  // callback never arrived, and txnID only comes from that callback.
  if (order.payment.status !== "pending" || !order.payment.merchantTxnNo) {
    res.json({ order });
    return;
  }

  // Spec §12.1: originalTxnNo is *our* merchantTxnNo for the attempt, and
  // merchantTxnNo is "same as originalTxnNo" (verified live against UAT:
  // P0030 "Awaiting user action" for an attempt the customer abandoned).
  const statusResult = await checkTransactionStatus(order.payment.merchantTxnNo, order.payment.merchantTxnNo);
  if (statusResult.txnStatus === "SUC") {
    await applyGatewayResult(order, {
      responseCode: "000",
      txnID: statusResult.txnID ?? order.payment.txnID,
      paymentID: statusResult.txnAuthID,
    });
  } else if (statusResult.txnStatus === "REJ" || statusResult.txnStatus === "ERR") {
    await applyGatewayResult(order, { responseCode: statusResult.txnResponseCode ?? "999" });
  }

  res.json({ order });
}

// Re-initiates payment for an order whose previous attempt failed, without
// making the customer re-shop. Stock and any redeemed points were released
// back when that attempt failed, so this re-reserves both under the same
// atomicity guarantee as the original checkout before calling ICICI again
// with a fresh merchantTxnNo (required — ICICI rejects a reused one).
export async function retryPayment(req: Request, res: Response): Promise<void> {
  const order = await Order.findOne({ _id: req.params.id, user: req.user!.id });
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  if (order.payment.status !== "failed") {
    res.status(400).json({ error: "This order is not in a state that can be retried" });
    return;
  }

  if (order.rewardPointsUsed > 0) await expireDuePoints({ userId: req.user!.id });

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await reserveStockAndPoints(order, req.user!.id, session);
    });
  } catch (err) {
    if (err instanceof InsufficientStockError) {
      res.status(400).json({ error: `${err.productName} no longer has enough stock` });
      return;
    }
    if (err instanceof InsufficientPointsError) {
      res.status(400).json({ error: err.message });
      return;
    }
    throw err;
  } finally {
    await session.endSession();
  }

  const authUser = (await User.findById(req.user!.id).select("email").lean()) as
    | { email?: string }
    | null;

  const newMerchantTxnNo = gatewayTxnNo(order.orderNumber, "P");
  const saleResult = await initiateSale({
    merchantTxnNo: newMerchantTxnNo,
    amount: order.total,
    customerEmailID: authUser?.email ?? GUEST_FALLBACK_EMAIL,
    customerMobileNo: order.shippingAddress.mobile,
    customerName: order.shippingAddress.name,
    returnURL: `${API_PUBLIC_URL}/api/orders/payment-return`,
  });

  if (saleResult.responseCode !== "R1000" || !saleResult.redirectURI || !saleResult.tranCtx) {
    await restoreStock(order);
    await restoreRedeemedPoints(order);
    res.status(502).json({
      error: saleResult.responseDescription ?? "Could not initiate payment. Please try again.",
    });
    return;
  }

  order.payment.merchantTxnNo = newMerchantTxnNo;
  order.payment.tranCtx = saleResult.tranCtx;
  order.payment.status = "pending";
  order.payment.responseCode = undefined;
  await order.save();

  res.json({ order, redirectURI: saleResult.redirectURI, tranCtx: saleResult.tranCtx });
}

function buildAdminOrderFilter({
  status,
  paymentStatus,
  search,
  from,
  to,
}: z.infer<typeof adminOrderFilterSchema>): Record<string, unknown> {
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (paymentStatus) filter["payment.status"] = paymentStatus;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { orderNumber: pattern },
      { guestName: pattern },
      { guestMobile: pattern },
      { "shippingAddress.name": pattern },
      { "shippingAddress.mobile": pattern },
      { trackingNumber: pattern },
    ];
  }
  const createdAt = istDateRange(from, to);
  if (createdAt) filter.createdAt = createdAt;
  return filter;
}

export async function adminListOrders(req: Request, res: Response): Promise<void> {
  const parsed = adminOrderListQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query" });
    return;
  }
  const { page, limit } = parsed.data;
  const filter = buildAdminOrderFilter(parsed.data);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({ path: "user", select: "name mobile" }),
    Order.countDocuments(filter),
  ]);

  res.json({
    orders,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

type ExportOrder = IOrder & { user?: { name?: string; mobile?: string; email?: string } };
type ExportItem = IOrder["items"][number] & { order: ExportOrder };

const customerName = (o: ExportOrder) => o.guestName ?? o.user?.name ?? o.shippingAddress?.name;
const customerMobile = (o: ExportOrder) => o.guestMobile ?? o.user?.mobile ?? o.shippingAddress?.mobile;

// Same filters as the list view. Two sheets: one row per order for accounts,
// one row per line item for packing / SKU analysis.
export async function adminExportOrders(req: Request, res: Response): Promise<void> {
  const parsed = adminOrderFilterSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query" });
    return;
  }

  const orders = await Order.find(buildAdminOrderFilter(parsed.data))
    .sort({ createdAt: -1 })
    .limit(EXPORT_ROW_LIMIT)
    .populate({ path: "user", select: "name mobile email" })
    .lean<ExportOrder[]>();

  const workbook = new ExcelJS.Workbook();
  addSheet<ExportOrder>(
    workbook,
    "Orders",
    [
      { header: "Order number", width: 18, value: (o) => o.orderNumber },
      { header: "Placed", format: "date", width: 18, value: (o) => o.createdAt },
      { header: "Status", width: 16, value: (o) => o.status },
      { header: "Payment status", value: (o) => o.payment?.status },
      { header: "Payment mode", value: (o) => o.payment?.paymentMode },
      { header: "Paid at", format: "date", width: 18, value: (o) => o.payment?.paidAt },
      { header: "ICICI txn ID", width: 20, value: (o) => o.payment?.txnID },
      { header: "Customer", width: 22, value: customerName },
      { header: "Mobile", width: 14, value: customerMobile },
      { header: "Email", width: 26, value: (o) => o.guestEmail ?? o.user?.email },
      { header: "Account", value: (o) => (o.user ? "Registered" : "Guest") },
      { header: "Items", value: (o) => o.items.reduce((n, i) => n + i.quantity, 0) },
      { header: "Subtotal", format: "money", value: (o) => o.subtotal },
      { header: "Delivery", format: "money", value: (o) => o.deliveryCharge },
      { header: "Coupon", value: (o) => o.couponCode },
      { header: "Coupon discount", format: "money", value: (o) => o.couponDiscount },
      { header: "Gift points redeemed", value: (o) => o.rewardPointsUsed },
      { header: "Points earned", value: (o) => o.rewardPointsEarned },
      { header: "Tier", value: (o) => o.rewardTier },
      { header: "Total", format: "money", value: (o) => o.total },
      {
        header: "Ship to",
        width: 40,
        value: (o) => [o.shippingAddress?.line1, o.shippingAddress?.line2].filter(Boolean).join(", "),
      },
      { header: "City", value: (o) => o.shippingAddress?.city },
      { header: "State", value: (o) => o.shippingAddress?.state },
      { header: "Pincode", value: (o) => o.shippingAddress?.pincode },
      { header: "Delivery instructions", width: 30, value: (o) => o.deliveryInstructions },
      { header: "Courier", value: (o) => o.courierPartner },
      { header: "Tracking number", width: 20, value: (o) => o.trackingNumber },
    ],
    orders
  );
  addSheet<ExportItem>(
    workbook,
    "Items",
    [
      { header: "Order number", width: 18, value: (i) => i.order.orderNumber },
      { header: "Placed", format: "date", width: 18, value: (i) => i.order.createdAt },
      { header: "Order status", width: 16, value: (i) => i.order.status },
      { header: "Customer", width: 22, value: (i) => customerName(i.order) },
      { header: "Product", width: 32, value: (i) => i.productName },
      { header: "SKU", width: 20, value: (i) => i.variantSku },
      { header: "Colour", value: (i) => i.variantColor },
      { header: "Size", value: (i) => i.variantSize },
      { header: "Qty", value: (i) => i.quantity },
      { header: "Gift", value: (i) => (i.isGift ? `Yes (${i.pointsCost} pts)` : "") },
      { header: "Unit price", format: "money", value: (i) => i.unitPrice },
      { header: "Line total", format: "money", value: (i) => i.totalPrice },
      { header: "Image", width: 50, value: (i) => i.variantImage },
    ],
    orders.flatMap((order) => order.items.map((item) => ({ ...item, order })))
  );
  await sendWorkbook(res, workbook, "orders");
}

export async function adminGetOrder(req: Request, res: Response): Promise<void> {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }

  const order = await Order.findById(req.params.id).populate({
    path: "user",
    select: "name mobile email",
  });
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }
  res.json({ order });
}

export async function adminUpdateOrder(req: Request, res: Response): Promise<void> {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400).json({ error: "Invalid order id" });
    return;
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  const parsed = adminUpdateOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid request" });
    return;
  }

  if (parsed.data.trackingNumber !== undefined) order.trackingNumber = parsed.data.trackingNumber;
  if (parsed.data.courierPartner !== undefined) order.courierPartner = parsed.data.courierPartner;

  const statusChanged = Boolean(parsed.data.status && parsed.data.status !== order.status);
  if (parsed.data.status && parsed.data.status !== order.status) {
    const allowed = ALLOWED_STATUS_TRANSITIONS[order.status as OrderStatus];
    if (!allowed.includes(parsed.data.status)) {
      res.status(400).json({
        error: `Cannot move an order from "${order.status}" to "${parsed.data.status}"`,
      });
      return;
    }

    if (parsed.data.status === "cancelled") {
      await cancelOrder(order);
    } else {
      order.status = parsed.data.status;
      // Points become spendable once the order ships.
      if (order.status === "shipped" || order.status === "delivered") {
        await releaseOrderPoints(order);
      }
    }

    order.statusHistory.push({
      status: order.status,
      timestamp: new Date(),
      note: parsed.data.note ?? "Updated by admin",
    });
  }

  await order.save();
  if (statusChanged) notifyStatus(order);
  await order.populate({ path: "user", select: "name mobile email" });
  res.json({ order });
}
