// Abandoned-bag reminder on WhatsApp: one message, an hour after a logged-in
// customer last changed their bag, if they opted in to marketing messages
// (User.marketing.whatsapp) and haven't ordered. An unpaid order counts as
// abandoned too, because the bag is only emptied once payment succeeds.

import { Cart, Notification, Order, type ICart } from "@gokaido/database";
import { sendWhatsAppTemplate } from "./whatsapp.js";

const HOUR_MS = 60 * 60 * 1000;
const SWEEP_INTERVAL_MS = 10 * 60 * 1000;
const ABANDONED_AFTER_MS = HOUR_MS;
// Older than this and the moment has passed. Long enough for a bag left at
// night to be picked up in the morning.
const MAX_AGE_MS = 24 * HOUR_MS;
const COOLDOWN_MS = 3 * 24 * HOUR_MS;
// Only between 9:00 and 21:00 IST.
const FROM_HOUR = 9;
const TO_HOUR = 21;
const BATCH_SIZE = 200;

function isDaytimeIst(now: Date): boolean {
  const hour = new Date(now.getTime() + 5.5 * HOUR_MS).getUTCHours();
  return hour >= FROM_HOUR && hour < TO_HOUR;
}

function describeItems(items: ICart["items"]): string {
  const [first, ...rest] = [...new Set(items.map((i) => i.productName))];
  if (rest.length === 0) return first!;
  return rest.length === 1 ? `${first} and ${rest[0]}` : `${first} and ${rest.length} more items`;
}

type Candidate = Pick<ICart, "items"> & {
  _id: unknown;
  itemsChangedAt: Date;
  customer: { _id: unknown; name?: string; mobile: string };
};

/** Returns how many reminders were sent. Safe to run on several instances: each bag is claimed first. */
export async function sendCartReminders(now = new Date()): Promise<number> {
  const template = process.env.WHATSAPP_TEMPLATE_ABANDONED_CART;
  if (!template || !isDaytimeIst(now)) return 0;

  const notRecentlyReminded = {
    $or: [{ reminderSentAt: null }, { reminderSentAt: { $lt: new Date(now.getTime() - COOLDOWN_MS) } }],
  };
  const candidates = await Cart.aggregate<Candidate>([
    {
      $match: {
        user: { $exists: true },
        "items.0": { $exists: true },
        itemsChangedAt: {
          $gte: new Date(now.getTime() - MAX_AGE_MS),
          $lte: new Date(now.getTime() - ABANDONED_AFTER_MS),
        },
        ...notRecentlyReminded,
      },
    },
    { $sort: { itemsChangedAt: 1 } },
    { $lookup: { from: "users", localField: "user", foreignField: "_id", as: "customer" } },
    { $unwind: "$customer" },
    {
      $match: {
        "customer.isActive": { $ne: false },
        "customer.marketing.whatsapp": true,
        "customer.notifications.whatsapp": { $ne: false },
        "customer.mobile": { $type: "string" },
      },
    },
    { $limit: BATCH_SIZE },
    { $project: { items: 1, itemsChangedAt: 1, "customer._id": 1, "customer.name": 1, "customer.mobile": 1 } },
  ]);

  let sent = 0;
  for (const cart of candidates) {
    const { customer } = cart;
    // Already ordered since, or still in the middle of paying.
    const ordered = await Order.exists({
      user: customer._id,
      $or: [
        { createdAt: { $gte: cart.itemsChangedAt }, status: { $ne: "placed" } },
        { "payment.status": "pending", updatedAt: { $gte: new Date(now.getTime() - ABANDONED_AFTER_MS) } },
      ],
    });
    if (ordered) continue;

    const claimed = await Cart.updateOne(
      { _id: cart._id, itemsChangedAt: cart.itemsChangedAt, ...notRecentlyReminded },
      { $set: { reminderSentAt: now } }
    );
    if (claimed.modifiedCount === 0) continue;

    const vars = { name: customer.name?.split(" ")[0] ?? "there", items: describeItems(cart.items) };
    const log = {
      user: customer._id,
      channel: "whatsapp",
      type: "abandoned_cart",
      to: customer.mobile,
      body: template,
      metadata: { vars },
    };
    try {
      const externalId = await sendWhatsAppTemplate(customer.mobile, template, [vars.name, vars.items]);
      sent++;
      await Notification.create({ ...log, status: "sent", sentAt: new Date(), externalId });
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      console.error("[cart reminders] send failed:", error);
      await Notification.create({ ...log, status: "failed", error });
    }
  }
  return sent;
}

export function startCartReminderSweep(): void {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await sendCartReminders();
    } catch (err) {
      console.error("Cart reminder sweep failed:", err);
    } finally {
      running = false;
    }
  };
  void run();
  setInterval(run, SWEEP_INTERVAL_MS).unref();
}
