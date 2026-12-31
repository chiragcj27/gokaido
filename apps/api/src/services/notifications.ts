import { Notification, Order, User, type INotification, type IOrder, type NotificationChannel } from "@gokaido/database";
import { sendFlowSms, sendTemplateEmail } from "./msg91.js";
import { sendWhatsAppTemplate } from "./whatsapp.js";

const SITE_URL = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export type OrderEvent =
  | "order_confirmed"
  | "order_shipped"
  | "order_delivered"
  | "order_cancelled";

// Template variables per event, in order. WhatsApp templates take them as
// {{1}}, {{2}}, … in this order; SMS Flow templates as ##var1##, ##var2##, …;
// email templates by name ({{name}}, {{orderNumber}}, …). Create the
// templates (WhatsApp Manager / MSG91) to match — a WhatsApp template with a different param count is
// rejected by Meta.
const EVENT_VARIABLES: Record<OrderEvent, (keyof OrderVars)[]> = {
  order_confirmed: ["name", "orderNumber", "total", "orderUrl"],
  order_shipped: ["name", "orderNumber", "courierPartner", "trackingNumber", "orderUrl"],
  order_delivered: ["name", "orderNumber", "pointsEarned", "orderUrl"],
  order_cancelled: ["name", "orderNumber", "orderUrl"],
};

type OrderVars = {
  name: string;
  orderNumber: string;
  total: string;
  orderUrl: string;
  courierPartner: string;
  trackingNumber: string;
  // Reward points the order earned, as a bare number ("0" for guests and
  // orders under the earning threshold).
  pointsEarned: string;
};

// Template per channel comes from env, e.g. WHATSAPP_TEMPLATE_ORDER_SHIPPED
// (template name), MSG91_SMS_ORDER_SHIPPED (Flow template ID),
// MSG91_EMAIL_ORDER_SHIPPED (email template ID). An unset one just skips that
// channel for that event, so channels can go live as templates get approved.
function templateFor(channel: NotificationChannel, event: OrderEvent): string | undefined {
  const prefix = channel === "whatsapp" ? "WHATSAPP_TEMPLATE" : `MSG91_${channel.toUpperCase()}`;
  return process.env[`${prefix}_${event.toUpperCase()}`] || undefined;
}

type Recipient = {
  userId?: unknown;
  name: string;
  mobile?: string;
  email?: string;
  prefs: { whatsapp: boolean; sms: boolean; email: boolean };
};

async function resolveRecipient(order: IOrder): Promise<Recipient> {
  if (order.user) {
    const user = (await User.findById(order.user)
      .select("name mobile email notifications")
      .lean()) as {
      _id: unknown;
      name?: string;
      mobile?: string;
      email?: string;
      notifications?: Recipient["prefs"];
    } | null;
    if (user) {
      return {
        userId: user._id,
        name: user.name ?? order.shippingAddress.name,
        mobile: user.mobile ?? order.shippingAddress.mobile,
        email: user.email,
        prefs: user.notifications ?? { whatsapp: true, sms: true, email: true },
      };
    }
  }
  return {
    name: order.guestName ?? order.shippingAddress.name,
    mobile: order.guestMobile ?? order.shippingAddress.mobile,
    email: order.guestEmail,
    prefs: { whatsapp: true, sms: true, email: true },
  };
}

// "skipped" = nothing was attempted (no template configured, no address, or
// the customer opted out of that channel).
type DeliveryResult = "sent" | "failed" | "skipped";

async function deliver(
  channel: NotificationChannel,
  event: OrderEvent,
  recipient: Recipient,
  order: IOrder
): Promise<DeliveryResult> {
  const templateId = templateFor(channel, event);
  const to = channel === "email" ? recipient.email : recipient.mobile;
  if (!templateId || !to || !recipient.prefs[channel]) return "skipped";

  const all: OrderVars = {
    name: recipient.name,
    orderNumber: order.orderNumber,
    total: `₹${order.total.toLocaleString("en-IN")}`,
    orderUrl: `${SITE_URL}/orders/${order.orderNumber}`,
    courierPartner: order.courierPartner ?? "our courier partner",
    trackingNumber: order.trackingNumber ?? "-",
    pointsEarned: String(order.rewardPointsEarned ?? 0),
  };
  const keys = EVENT_VARIABLES[event];
  const vars = Object.fromEntries(keys.map((k) => [k, all[k]])) as Record<string, string>;

  const log = {
    user: recipient.userId,
    channel,
    type: event,
    to,
    body: templateId,
    metadata: { orderNumber: order.orderNumber, vars },
  };
  try {
    let externalId: string | undefined;
    if (channel === "whatsapp") {
      // Only for templates approved with a variable in their header.
      const header = process.env[`WHATSAPP_HEADER_${event.toUpperCase()}`] || undefined;
      externalId = await sendWhatsAppTemplate(to, templateId, keys.map((k) => all[k]), header);
    } else if (channel === "sms") {
      await sendFlowSms(
        to,
        templateId,
        Object.fromEntries(keys.map((k, i) => [`var${i + 1}`, all[k]]))
      );
    } else {
      await sendTemplateEmail({ email: to, name: recipient.name }, templateId, vars);
    }
    await Notification.create({ ...log, status: "sent", sentAt: new Date(), externalId });
    return "sent";
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    console.error(`[notifications] ${channel} ${event} for ${order.orderNumber} failed:`, error);
    await Notification.create({ ...log, status: "failed", error });
    return "failed";
  }
}

// Fire-and-forget. Channel order (client decision, Dec 2026): WhatsApp first,
// SMS only when WhatsApp wasn't sent (not configured, opted out, or Meta
// refused it), email always, in parallel. If Meta accepts a message but then
// can't deliver it, its webhook triggers the SMS (sendSmsFallback). Never
// throws — a notification failure must not fail the order request that
// triggered it.
export function notifyOrder(order: IOrder, event: OrderEvent): void {
  void (async () => {
    try {
      const recipient = await resolveRecipient(order);
      await Promise.all([
        (async () => {
          const whatsapp = await deliver("whatsapp", event, recipient, order);
          if (whatsapp !== "sent") await deliver("sms", event, recipient, order);
        })(),
        deliver("email", event, recipient, order),
      ]);
    } catch (err) {
      console.error(`[notifications] ${event} for ${order.orderNumber} failed:`, err);
    }
  })();
}

/** SMS for an order update whose WhatsApp message Meta reported as undelivered. Other message types get none. */
export async function sendSmsFallback(notification: INotification): Promise<void> {
  if (!(notification.type in EVENT_VARIABLES)) return;
  const order = (await Order.findOne({ orderNumber: notification.metadata?.orderNumber })) as IOrder | null;
  if (order) await deliver("sms", notification.type as OrderEvent, await resolveRecipient(order), order);
}
