import { describe, expect, it } from "vitest";
import { trustedClientIp } from "@/lib/client-ip";

describe("attempt-limit visitor address", () => {
  it("accepts the address stamped by the hosting edge", () => {
    expect(trustedClientIp("203.0.113.7")).toBe("203.0.113.7");
    expect(trustedClientIp(" 2001:DB8::1 ")).toBe("2001:db8::1");
  });
  it("puts missing or malformed addresses in one shared bucket", () => {
    for (const value of [undefined, null, "", "1.2.3.4, 5.6.7.8", "not-an-ip", "x".repeat(500)])
      expect(trustedClientIp(value)).toBe("unknown");
  });
});
