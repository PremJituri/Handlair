import { z } from "zod";

const optional = (max: number) => z.string().trim().max(max).optional().default("");

/** Digits, spaces, +, - and brackets only, with 7–15 digits in total. */
const isValidMobile = (value: string) => {
  const digits = value.replace(/\D/g, "").length;
  return /^[\d\s+\-()]+$/.test(value) && digits >= 7 && digits <= 15;
};

export const enquirySchema = z.object({
  firstName: z.string().trim().min(2, "Please enter your first name").max(100),
  lastName: optional(100),
  company: optional(150),
  email: z.string().trim().email("Enter a valid email").max(255),
  mobile: z
    .string()
    .trim()
    .max(30, "Enter a valid mobile number")
    .refine(isValidMobile, "Enter a valid mobile number"),
  city: optional(100),
  country: optional(100),
  message: z
    .string()
    .trim()
    .min(10, "Please tell us a little more")
    .max(5000, "Please keep this under 5000 characters"),
  website: z.string().max(0).optional().default(""),
});

export type EnquiryInput = z.input<typeof enquirySchema>;
