import { describe, expect, it } from "vitest";
import { enquirySchema } from "@/lib/enquiry-schema";

const valid = {
  firstName: "Ravi",
  email: "ravi@example.com",
  mobile: "9811164523",
  message: "Need a bag filter quote",
};

describe("enquiry rules", () => {
  it("accepts a complete enquiry", () => expect(enquirySchema.safeParse(valid).success).toBe(true));
  it("requires a requirement of at least 10 characters", () =>
    expect(enquirySchema.safeParse({ ...valid, message: "short" }).success).toBe(false));
  it("rejects an invalid email", () =>
    expect(enquirySchema.safeParse({ ...valid, email: "nope" }).success).toBe(false));
  it("rejects requirements over 5000 characters", () =>
    expect(enquirySchema.safeParse({ ...valid, message: "x".repeat(5001) }).success).toBe(false));
  it("allows only digits, spaces, +, - and brackets in the mobile number", () => {
    for (const mobile of ["9811164523", "+91 98111-64523", "(0129) 222 9101", "1234567"])
      expect(enquirySchema.safeParse({ ...valid, mobile }).success).toBe(true);
    for (const mobile of ["98111a64523", "9811164523 ext. 2", "98111.64523", "+91#9811164523"])
      expect(enquirySchema.safeParse({ ...valid, mobile }).success).toBe(false);
  });
  it("requires 7 to 15 digits in the mobile number with the standard message", () => {
    for (const mobile of ["123456", "+ - ( )", "", "1234567890123456"]) {
      const result = enquirySchema.safeParse({ ...valid, mobile });
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.message).toBe("Enter a valid mobile number");
    }
    expect(enquirySchema.safeParse({ ...valid, mobile: "123456789012345" }).success).toBe(true);
  });
});
