import { describe, expect, it } from "vitest";
import { footerNav } from "@/components/site-shell";
import { contact } from "@/data/handlair";

describe("Footer contact details", () => {
  it("links every public page in the Navigate list", () => {
    expect(footerNav.map(([, to]) => to)).toEqual([
      "/",
      "/about",
      "/products",
      "/contact",
      "/enquiry",
    ]);
  });

  it("lists the four mobile numbers as tel links and no landline", () => {
    expect(contact).not.toHaveProperty("phone");
    expect(contact).not.toHaveProperty("phoneHref");
    expect(contact.mobiles).toEqual([
      { label: "+91 9811164523", href: "tel:+919811164523" },
      { label: "+91 9910494523", href: "tel:+919910494523" },
      { label: "+91 7892410639", href: "tel:+917892410639" },
      { label: "+91 7042898441", href: "tel:+917042898441" },
    ]);
  });

  it("lists the three emails as mailto links", () => {
    expect(contact.emails).toEqual([
      { label: "sales@handlair.co.in", href: "mailto:sales@handlair.co.in" },
      { label: "handlairdelhi@gmail.com", href: "mailto:handlairdelhi@gmail.com" },
      { label: "handlairsales@gmail.com", href: "mailto:handlairsales@gmail.com" },
    ]);
  });

  it("shows the company name and works address", () => {
    expect(contact.company).toBe("Handlair Engineering Technologies");
    expect(contact.address).toBe(
      "Indira Industrial Complex, Jeevan Nagar, Wazirpur Road, Old Faridabad, Haryana – 121002",
    );
  });
});
