import type { Request, Response } from "express";
import { Notification, User } from "@gokaido/database";
import { sendSmsFallback } from "../services/notifications.js";
import { sendWhatsAppText, verifyWhatsAppSignature, whatsappPhoneNumberId } from "../services/whatsapp.js";

// Unset = no auto-reply. The number is shared with another Gokaido system, so
// only set it once nobody else answers messages there.
const SUPPORT_NUMBER = process.env.WHATSAPP_SUPPORT_NUMBER;

// The "Stop reminders" button on the cart template, or the same thing typed.
const STOP_RE = /^\s*(stop|stop reminders|stop promotions|unsubscribe)\s*[.!]*\s*$/i;

// Message kinds a person sends us (not reactions, system notices, …).
const REPLYABLE = new Set(["text", "button", "interactive", "image", "video", "audio", "document", "location", "contacts"]);

const AUTO_REPLY_INTERVAL_MS = 24 * 60 * 60 * 1000;
const lastAutoReply = new Map<string, number>();

type StatusEvent = { id?: string; status?: string; errors?: { code?: number; title?: string; message?: string }[] };
type InboundMessage = { from?: string; type?: string; text?: { body?: string }; button?: { text?: string } };
type WebhookBody = {
  entry?: {
    changes?: {
      field?: string;
      value?: {
        metadata?: { phone_number_id?: string };
        statuses?: StatusEvent[];
        messages?: InboundMessage[];
      };
    }[];
  }[];
};

// Meta calls this once, when the webhook URL is saved in the app dashboard.
// Read from the raw URL: sanitizeMongoKeys strips dotted keys ("hub.mode").
export function verifyWebhook(req: Request, res: Response): void {
  const params = new URL(req.originalUrl, "http://localhost").searchParams;
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;
  if (expected && params.get("hub.mode") === "subscribe" && params.get("hub.verify_token") === expected) {
    res.type("text/plain").send(params.get("hub.challenge") ?? "");
    return;
  }
  res.sendStatus(403);
}

export async function receiveWebhook(req: Request, res: Response): Promise<void> {
  const { rawBody } = req as Request & { rawBody?: Buffer };
  if (!verifyWhatsAppSignature(rawBody, req.header("x-hub-signature-256"))) {
    res.sendStatus(401);
    return;
  }

  for (const entry of (req.body as WebhookBody).entry ?? []) {
    for (const { field, value } of entry.changes ?? []) {
      if (field !== "messages" || value?.metadata?.phone_number_id !== whatsappPhoneNumberId()) continue;
      for (const status of value?.statuses ?? []) await handleStatus(status);
      for (const message of value?.messages ?? []) await handleMessage(message);
    }
  }
  // Anything but 200 makes Meta redeliver, so a DB error above (→ 500) is
  // retried. Both handlers are safe to run twice.
  res.sendStatus(200);
}

// Meta accepted the message but couldn't deliver it (e.g. the number isn't on
// WhatsApp): record it, and send the SMS instead for order updates.
async function handleStatus({ id, status, errors }: StatusEvent): Promise<void> {
  if (status !== "failed" || !id) return;
  const { code, title, message } = errors?.[0] ?? {};
  const update = { $set: { status: "failed", error: `WhatsApp #${code ?? "?"}: ${message ?? title ?? "undelivered"}` } };

  // The status can beat our own write of the notification by a moment.
  let notification = await Notification.findOneAndUpdate({ externalId: id, status: "sent" }, update, { new: true });
  if (!notification && !(await Notification.exists({ externalId: id }))) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    notification = await Notification.findOneAndUpdate({ externalId: id, status: "sent" }, update, { new: true });
  }
  if (notification) await sendSmsFallback(notification);
}

async function handleMessage({ from, type, text, button }: InboundMessage): Promise<void> {
  if (!from || !type || !REPLYABLE.has(type)) return;

  if (STOP_RE.test(button?.text ?? text?.body ?? "")) {
    const result = await User.updateOne(
      { mobile: from.replace(/^91(?=\d{10}$)/, ""), "marketing.whatsapp": true },
      { $set: { "marketing.whatsapp": false, "marketing.updatedAt": new Date(), "marketing.source": "whatsapp_stop" } }
    );
    if (result.modifiedCount > 0) {
      await reply(from, "Done. You won't get bag reminders or offers from Gokaido on WhatsApp any more. Order updates will still reach you.");
    }
    return;
  }

  // Point people to support, once a day at most.
  if (!SUPPORT_NUMBER) return;
  const now = Date.now();
  if (now - (lastAutoReply.get(from) ?? 0) < AUTO_REPLY_INTERVAL_MS) return;
  if (lastAutoReply.size > 10_000) lastAutoReply.clear();
  lastAutoReply.set(from, now);
  await reply(from, `Oss! This number only sends automatic updates. For any help, please call or message us on ${SUPPORT_NUMBER}.`);
}

async function reply(to: string, body: string): Promise<void> {
  try {
    await sendWhatsAppText(to, body);
  } catch (err) {
    console.error("[whatsapp] auto-reply failed:", err instanceof Error ? err.message : err);
  }
}
