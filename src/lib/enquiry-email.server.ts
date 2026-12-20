import { createElement } from "react";
import {
  EnquiryNotificationEmail,
  enquiryNotificationText,
  type EnquiryEmailData,
} from "./email-templates/enquiry-notification";

/** Sender the project's email domain is set up with. Sends are refused, and
 * safely skipped, until this domain is verified. */
const SENDER_DOMAIN = "notify.handlair.in";
const FROM = { name: "Handlair Enquiries", address: `enquiries@${SENDER_DOMAIN}` };
/** Server-only recipient list, in delivery order: first is To, the rest Cc. */
const RECIPIENTS = ["sales@handlair.co.in", "handlairdelhi@gmail.com", "handlairsales@gmail.com"];

export type EnquiryRecord = {
  id: string;
  created_at: string;
  first_name: string;
  last_name: string;
  company: string;
  email: string;
  mobile: string;
  city: string;
  country: string;
  message: string;
};

type Db = {
  rpc: (
    name: "claim_enquiry_email_slot",
  ) => PromiseLike<{ data: boolean | null; error: { message: string } | null }>;
};

/** Collapse line breaks and control characters so visitor text cannot add headers. */
const oneLine = (value: string) =>
  value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export function enquirySubject(
  enquiry: Pick<EnquiryRecord, "first_name" | "last_name" | "company">,
) {
  const name = [enquiry.first_name, enquiry.last_name].map(oneLine).filter(Boolean).join(" ");
  const company = oneLine(enquiry.company);
  return [name ? `New enquiry from ${name}` : "New enquiry", company]
    .filter(Boolean)
    .join(" – ")
    .slice(0, 200);
}

export function formatIst(iso: string) {
  const date = new Date(iso);
  const safe = Number.isNaN(date.getTime()) ? new Date() : date;
  return `${new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(safe)} IST`;
}

export type EnquiryEmailOutcome = "sent" | "cap_reached" | "skipped" | "failed";

/** Emails the team about a saved enquiry. Never throws: the enquiry is already
 * stored, so every failure here is logged and reported as an outcome only. */
export async function sendEnquiryNotification(
  db: Db,
  enquiry: EnquiryRecord,
): Promise<EnquiryEmailOutcome> {
  try {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) {
      console.error("[enquiry-email] skipped: email key is not configured");
      return "skipped";
    }
    const { data: allowed, error } = await db.rpc("claim_enquiry_email_slot");
    if (error) {
      console.error("[enquiry-email] skipped: daily cap check failed:", error.message);
      return "skipped";
    }
    if (!allowed) {
      console.warn(
        `[enquiry-email] daily cap of 100 reached; enquiry ${enquiry.id} saved, no email`,
      );
      return "cap_reached";
    }
    const data: EnquiryEmailData = {
      name: [enquiry.first_name, enquiry.last_name].map(oneLine).filter(Boolean).join(" "),
      company: oneLine(enquiry.company),
      email: oneLine(enquiry.email),
      mobile: oneLine(enquiry.mobile),
      city: oneLine(enquiry.city),
      country: oneLine(enquiry.country),
      message: enquiry.message,
      submittedAt: formatIst(enquiry.created_at),
    };
    const [{ render }, { sendLovableEmail }] = await Promise.all([
      import("@react-email/render"),
      import("@lovable.dev/email-js"),
    ]);
    const html = await render(createElement(EnquiryNotificationEmail, data));
    const [to, ...cc] = RECIPIENTS;
    await sendLovableEmail(
      {
        to: to!,
        cc,
        from: FROM,
        sender_domain: SENDER_DOMAIN,
        reply_to: data.email,
        subject: enquirySubject(enquiry),
        html,
        text: enquiryNotificationText(data),
        purpose: "transactional",
        idempotency_key: `enquiry-notification-${enquiry.id}`,
      },
      { apiKey },
    );
    return "sent";
  } catch (error) {
    const code = (error as { code?: unknown } | null)?.code;
    console.error(
      `[enquiry-email] not sent for enquiry ${enquiry.id}:`,
      typeof code === "string" ? code : "",
      error instanceof Error ? error.message : "unknown error",
    );
    return "failed";
  }
}
