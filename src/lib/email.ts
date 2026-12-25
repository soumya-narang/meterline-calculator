import { SITE_NAME } from "./site";
import type { Lead } from "./leads";

/** The report email, and the only file that talks to the email provider (Resend). */

export interface EmailContent {
  subject: string;
  text: string;
  html: string;
}

/** Only our own words and numbers go in. Nothing the visitor typed is repeated, so nothing needs escaping. */
export function reportEmail(kind: Lead["kind"], url: string, yearly: string, wantsCall: boolean): EmailContent {
  const priceDrop = kind === "price_drop";
  const subject = priceDrop ? `You are on the ${SITE_NAME} price list` : `Your LLM cost report: save ${yearly} a year`;
  const paragraphs = [
    priceDrop
      ? "Your setup is already efficient, so there is nothing to change today. We saved it, and will email you if a price change means you could pay less."
      : `Your report found a possible saving of ${yearly} a year. The link shows which changes make the difference and what to test first.`,
    ...(wantsCall ? ["You asked for a call with Meterline. Someone will reply to this address to find a time."] : []),
    "Anyone with the link can open the report. It does not show your email or company.",
  ];
  const footer = `You got this because this address was entered on ${SITE_NAME}. If that was not you, you can ignore it.`;
  return {
    subject,
    text: [...paragraphs, `Open your report: ${url}`, footer].join("\n\n"),
    html: `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#16211e;max-width:560px">${paragraphs
      .map((p) => `<p>${p}</p>`)
      .join("")}<p><a href="${url}" style="display:inline-block;background:#0b6350;color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none">Open your report</a></p><p style="font-size:13px;color:#5b6b66">${footer}</p></div>`,
  };
}

export async function sendEmail(to: string, content: EmailContent): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || `${SITE_NAME} <onboarding@resend.dev>`, to: [to], ...content }),
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok) throw new Error(`Resend returned HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`);
}
