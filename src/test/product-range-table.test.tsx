import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProductRangeTable } from "@/components/products/product-range-table";

afterEach(cleanup);

describe("Product range table", () => {
  it("shows the blower range on Centrifugal Blowers", () => {
    render(<ProductRangeTable slug="centrifugal-blowers" />);
    expect(screen.getByRole("table", { name: "Range of blowers" })).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(4);
    expect(screen.getByRole("rowheader", { name: "DIDW (Limit load)" })).toBeInTheDocument();
    expect(screen.getByText("5,000 – 2,50,000")).toBeInTheDocument();
  });

  it("shows models and sizes with the intro on Axial Flow Fans", () => {
    render(<ProductRangeTable slug="axial-flow-fans" />);
    expect(screen.getByRole("table", { name: "Models and sizes" })).toBeInTheDocument();
    expect(screen.getByText(/capacity ranging from 1,000 m³\/hr/)).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "HVP series" })).toBeInTheDocument();
  });

  it("renders nothing for any other product", () => {
    const { container } = render(<ProductRangeTable slug="roof-extractors" />);
    expect(container).toBeEmptyDOMElement();
  });
});
