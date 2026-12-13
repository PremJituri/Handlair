import type { ReactNode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProductGrid } from "@/components/product-grid";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

afterEach(cleanup);

describe("Homepage product photos", () => {
  it.each([
    "air-cooling-units",
    "bag-filter-dust-collectors",
    "cyclone-dust-collectors",
    "wet-scrubbers",
  ])("uses the supplied primary photo for %s without overriding it", (slug) => {
    const primary = `/api/public/product-photo/${slug}-primary.jpg`;
    render(<ProductGrid products={[{ slug, name: slug, summary: "", image: primary }]} />);
    expect(screen.getByRole("img", { name: slug }).getAttribute("src")).toBe(primary);
  });

  it("does not substitute a bundled photo when the primary photo is empty", () => {
    render(
      <ProductGrid
        products={[
          { slug: "air-cooling-units", name: "Air Cooling Units", summary: "", image: "" },
        ]}
      />,
    );
    expect(
      screen
        .getByRole("img", { name: "Air Cooling Units: no photo available" })
        .getAttribute("src"),
    ).toBeNull();
  });
});
