import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProductRangeTable } from "@/components/products/product-range-table";

let resize: () => void;
const disconnect = vi.fn();
beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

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

  it("updates scroll hints at both ends and after resizing, then cleans up", () => {
    const view = render(<ProductRangeTable slug="axial-flow-fans" />);
    const region = screen.getByRole("region", { name: "Models and sizes, scroll horizontally" });
    expect(region).toHaveAttribute("tabindex", "0");
    Object.defineProperties(region, {
      clientWidth: { configurable: true, value: 335 },
      scrollWidth: { configurable: true, value: 640 },
    });
    fireEvent.scroll(region);
    expect(screen.getByText("Swipe to see more")).toHaveAttribute("aria-hidden", "false");
    expect(screen.getByTestId("table-right-fade")).toHaveClass("opacity-100");
    expect(screen.getByTestId("table-left-fade")).toHaveClass("opacity-0");
    region.scrollLeft = 305;
    fireEvent.scroll(region);
    expect(screen.getByText("Swipe to see more")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("table-right-fade")).toHaveClass("opacity-0");
    expect(screen.getByTestId("table-left-fade")).toHaveClass("opacity-100");
    Object.defineProperty(region, "clientWidth", { value: 640 });
    region.scrollLeft = 0;
    fireEvent.scroll(region);
    expect(screen.getByTestId("table-left-fade")).toHaveClass("opacity-0");
    expect(screen.getByTestId("table-right-fade")).toHaveClass("opacity-0");
    expect(resize).toBeTypeOf("function");
    view.unmount();
    expect(disconnect).toHaveBeenCalled();
  });
});
