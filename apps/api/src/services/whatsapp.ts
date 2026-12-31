// WhatsApp through Meta's Cloud API, called directly (SMS, OTP and email stay
// on MSG91). Templates are created and approved in WhatsApp Manager first;
// this file only sends against them.
//
// With the credentials unset (local dev) sends are logged to the console.

import { createHmac, timingSafeEqual } from "node:crypto";

const GRAPH_VERSION = process.env.WHATSAPP_GRAPH_VERSION || "v23.0";

export function whatsappPhoneNumberId(): string | undefined {
  return process.env.WHATSAPP_PHONE_NUMBER_ID || undefined;
}

// Country code + number, no "+": 10-digit Indian numbers get "91".
export function toWhatsAppNumber(mobile: string): string {
  const digits = mobile.replace(/\D/g, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

/** Sends one message; returns Meta's message id (what delivery webhooks refer to), or undefined when only logged. */
async function send(mobile: string, message: Record<string, unknown>): Promise<string | undefined> {
  const to = toWhatsAppNumber(mobile);
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = whatsappPhoneNumberId();
  if (!token || !phoneNumberId) {
    console.log(`[WhatsApp] → ${to}`, JSON.stringify(message));
    return undefined;
  }

  const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, ...message }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as {
    messages?: { id?: string }[];
    error?: { code?: number; message?: string; error_data?: { details?: string } };
  };
  if (!res.ok || data.error) {
    const { code, message: reason, error_data } = data.error ?? {};
    throw new Error(`WhatsApp ${res.status}${code ? ` (#${code})` : ""}: ${error_data?.details ?? reason ?? "send failed"}`);
  }
  return data.messages?.[0]?.id;
}

/**
 * Approved template message. `bodyParams` fill the body's {{1}}, {{2}}, … in
 * order; `headerParam` fills the text header's variable, and must be given
 * exactly when the template has one (Meta rejects a mismatch either way).
 */
export function sendWhatsAppTemplate(
  mobile: string,
  templateName: string,
  bodyParams: string[],
  headerParam?: string
): Promise<string | undefined> {
  // Meta rejects parameters containing newlines, tabs or long runs of spaces.
  const component = (type: "header" | "body", params: string[]) => ({
    type,
    parameters: params.map((text) => ({ type: "text", text: text.replace(/\s+/g, " ").trim() || "-" })),
  });
  const components = [
    ...(headerParam ? [component("header", [headerParam])] : []),
    ...(bodyParams.length > 0 ? [component("body", bodyParams)] : []),
  ];
  return send(mobile, {
    type: "template",
    template: {
      name: templateName,
      language: { code: process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en" },
      ...(components.length > 0 && { components }),
    },
  });
}

/** Free-form text. Only allowed within 24h of the customer's last message to us. */
export function sendWhatsAppText(mobile: string, body: string): Promise<string | undefined> {
  return send(mobile, { type: "text", text: { body, preview_url: false } });
}

/** Checks Meta's X-Hub-Signature-256 (HMAC-SHA256 of the raw body with the app secret). */
export function verifyWhatsAppSignature(rawBody: Buffer | undefined, header: string | undefined): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !rawBody || !header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  const received = Buffer.from(header.slice("sha256=".length), "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}
