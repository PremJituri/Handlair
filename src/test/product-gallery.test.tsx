import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProductGallery } from "@/components/products/product-gallery";

afterEach(cleanup);

const images = [
  { src: "/front.jpg", name: "Belt-driven blower, side view" },
  { src: "/rear.jpg", name: "Motor and belt guard" },
];

describe("Product gallery photo names", () => {
  it("shows the current photo name and uses it for thumbnail controls", () => {
    render(<ProductGallery name="Centrifugal Blowers" images={images} />);
    const caption = screen.getByText("Belt-driven blower, side view");
    expect(caption).toHaveAttribute("aria-live", "polite");
    expect(caption).toHaveAttribute("title", "Belt-driven blower, side view");
    expect(
      screen.getAllByRole("button", { name: "Show Belt-driven blower, side view" })[0],
    ).toHaveAttribute("title", "Show Belt-driven blower, side view");

    fireEvent.click(screen.getByRole("button", { name: "Next product image" }));
    expect(screen.getByText("Motor and belt guard")).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText("Image 2 of 2")).toBeInTheDocument();
  });

  it("falls back to the product name when a photo name is empty", () => {
    render(
      <ProductGallery name="Centrifugal Blowers" images={[{ src: "/blower.jpg", name: "" }]} />,
    );
    expect(screen.getByText("Centrifugal Blowers")).toHaveAttribute("title", "Centrifugal Blowers");
  });
});
