import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { enquirySchema } from "./enquiry-schema";
import { requireAdmin } from "./cms-auth.server";
import { trustedClientIp } from "./client-ip";

export const submitEnquiry = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => enquirySchema.parse(input))
  .handler(async ({ data }) => {
    // Hidden "website" field is a bot trap; quietly accept without storing.
    if (data.website) return { ok: true as const };
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    // Enquiries have their own 15-minute limiter (10 per window), separate from
    // admin sign-in, keyed only by the address the hosting edge stamps.
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const { createHash } = await import("node:crypto");
    const ip = trustedClientIp(getRequestHeader("cf-connecting-ip"));
    const key = createHash("sha256").update(`enquiry:${ip}`).digest("hex");
    const { data: allowed, error: limitError } = await db.rpc("check_enquiry_limit", {
      limit_key: key,
    });
    if (limitError || !allowed) return { ok: false as const, reason: "rate_limited" as const };
    const { data: saved, error } = await db
      .from("enquiries")
      .insert({
        first_name: data.firstName,
        last_name: data.lastName,
        company: data.company,
        email: data.email,
        mobile: data.mobile,
        city: data.city,
        country: data.country,
        message: data.message,
      })
      .select()
      .single();
    if (error || !saved) return { ok: false as const, reason: "failed" as const };
    // The enquiry is saved; the team email is best-effort and never changes the result.
    try {
      const { sendEnquiryNotification } = await import("./enquiry-email.server");
      await sendEnquiryNotification(db, saved);
    } catch (emailError) {
      console.error("[enquiry-email] not sent:", emailError);
    }
    return { ok: true as const };
  });

export const ENQUIRIES_PAGE_SIZE = 50;

export const deleteEnquiries = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ ids: z.array(z.string().uuid()).min(1).max(50) }).parse(input),
  )
  .handler(async ({ data: { ids } }) => {
    await requireAdmin();
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { count, error } = await db.from("enquiries").delete({ count: "exact" }).in("id", ids);
    if (error) throw new Error("Unable to delete enquiries.");
    return { deleted: count ?? 0 };
  });

export const getEnquiries = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) =>
    z.object({ page: z.number().int().min(1).max(100000).default(1) }).parse(input ?? {}),
  )
  .handler(async ({ data: { page } }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const from = (page - 1) * ENQUIRIES_PAGE_SIZE;
    const [, { data, error, count }] = await Promise.all([
      requireAdmin(),
      db
        .from("enquiries")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, from + ENQUIRIES_PAGE_SIZE - 1),
    ]);
    if (error) throw new Error("Unable to load enquiries.");
    const total = count ?? 0;
    return {
      items: data ?? [],
      total,
      page,
      pages: Math.max(1, Math.ceil(total / ENQUIRIES_PAGE_SIZE)),
    };
  });
