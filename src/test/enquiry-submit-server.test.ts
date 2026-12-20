import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  insert: vi.fn(),
  single: vi.fn(),
  rpc: vi.fn(),
  send: vi.fn(),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    inputValidator: (validate: (input: unknown) => unknown) => ({
      handler: (handler: (arg: { data: unknown }) => unknown) => async (arg: { data: unknown }) =>
        handler({ data: validate(arg.data) }),
    }),
  }),
}));
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: () => "203.0.113.7" }));
vi.mock("@/lib/cms-auth.server", () => ({ requireAdmin: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: { from: mocks.from, rpc: mocks.rpc },
}));
vi.mock("@lovable.dev/email-js", () => ({ sendLovableEmail: mocks.send }));
import { submitEnquiry } from "@/lib/enquiry.functions";

const submit = submitEnquiry as unknown as (arg: { data: unknown }) => Promise<unknown>;
const valid = {
  firstName: "Ravi",
  lastName: "Kumar",
  company: "Acme Steel",
  email: "ravi@example.com",
  mobile: "+91 (98111) 64523",
  city: "Faridabad",
  country: "India",
  message: "Need a bag filter quote",
};
const limits = { check_enquiry_limit: true, claim_enquiry_email_slot: true };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("LOVABLE_API_KEY", "test-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  limits.check_enquiry_limit = true;
  limits.claim_enquiry_email_slot = true;
  mocks.rpc.mockImplementation(async (name: keyof typeof limits) => ({
    data: limits[name],
    error: null,
  }));
  mocks.from.mockReturnValue({ insert: mocks.insert });
  mocks.insert.mockImplementation((row: Record<string, string>) => ({
    select: () => ({
      single: () =>
        mocks.single().then(
          (result: unknown) =>
            result ?? {
              data: { id: "enq-1", created_at: "2026-12-20T10:00:00.000Z", ...row },
              error: null,
            },
        ),
    }),
  }));
  mocks.single.mockResolvedValue(undefined);
  mocks.send.mockResolvedValue({ success: true });
});

describe("enquiry submission", () => {
  it("saves a valid enquiry, then sends one email to the three team addresses in order", async () => {
    expect(await submit({ data: valid })).toEqual({ ok: true });
    expect(mocks.insert).toHaveBeenCalledTimes(1);
    expect(mocks.send).toHaveBeenCalledTimes(1);
    expect(mocks.insert.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.send.mock.invocationCallOrder[0]!,
    );
    const email = mocks.send.mock.calls[0]![0];
    expect(email.to).toBe("sales@handlair.co.in");
    expect(email.cc).toEqual(["handlairdelhi@gmail.com", "handlairsales@gmail.com"]);
    expect(email.reply_to).toBe("ravi@example.com");
    expect(email.subject).toBe("New enquiry from Ravi Kumar – Acme Steel");
    expect(email.idempotency_key).toBe("enquiry-notification-enq-1");
    for (const part of ["Ravi Kumar", "Acme Steel", "ravi@example.com", "Faridabad", "India"]) {
      expect(email.html).toContain(part);
      expect(email.text).toContain(part);
    }
    expect(email.text).toContain("20 Dec 2026, 03:30 pm IST");
  });

  it("skips empty subject parts and strips line breaks from the subject", async () => {
    await submit({
      data: { ...valid, firstName: "Ravi\r\nBcc: x@evil.example", lastName: "", company: "" },
    });
    const { subject } = mocks.send.mock.calls[0]![0];
    expect(subject).toBe("New enquiry from Ravi Bcc: x@evil.example");
    expect(subject).not.toMatch(/[\r\n]/);
  });

  it("shows visitor text as plain text, never as HTML or links", async () => {
    await submit({
      data: { ...valid, message: '<a href="https://evil.example">click</a><script>x</script>' },
    });
    const { html } = mocks.send.mock.calls[0]![0];
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("<script");
    expect(html).toContain("&lt;a href=");
  });

  it("still saves and reports success when the email fails", async () => {
    mocks.send.mockRejectedValue(Object.assign(new Error("nope"), { code: "domain_not_verified" }));
    expect(await submit({ data: valid })).toEqual({ ok: true });
    expect(mocks.insert).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalled();
  });

  it("past the daily cap, saves the enquiry but sends no email and logs it", async () => {
    limits.claim_enquiry_email_slot = false;
    expect(await submit({ data: valid })).toEqual({ ok: true });
    expect(mocks.insert).toHaveBeenCalledTimes(1);
    expect(mocks.send).not.toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalled();
  });

  it("quietly drops bot-trap submissions without saving or emailing", async () => {
    expect(await submit({ data: { ...valid, website: "" } })).toEqual({ ok: true });
    vi.clearAllMocks();
    await expect(submit({ data: { ...valid, website: "spam" } })).rejects.toThrow();
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("rejects rate-limited visitors without saving or emailing", async () => {
    limits.check_enquiry_limit = false;
    expect(await submit({ data: valid })).toEqual({ ok: false, reason: "rate_limited" });
    expect(mocks.insert).not.toHaveBeenCalled();
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("sends no email when saving fails", async () => {
    mocks.single.mockResolvedValue({ data: null, error: { message: "db" } });
    expect(await submit({ data: valid })).toEqual({ ok: false, reason: "failed" });
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("rejects an invalid mobile number on the server", async () => {
    await expect(submit({ data: { ...valid, mobile: "call me maybe" } })).rejects.toThrow();
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});
