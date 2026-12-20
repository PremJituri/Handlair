import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode, Ref } from "react";
const values = vi.hoisted(() => [] as { set: ReturnType<typeof vi.fn> }[]);
vi.mock("framer-motion", () => ({
  useMotionValue: () => {
    const value = { set: vi.fn() };
    values.push(value);
    return value;
  },
  useSpring: (value: unknown) => value,
  useTransform: () => 0,
  motion: {
    div: ({ children, ref }: { children: ReactNode; ref: Ref<HTMLDivElement> }) => (
      <div ref={ref}>{children}</div>
    ),
  },
}));
import { Magnetic, MagneticLabel } from "@/components/core/magnetic";
afterEach(() => {
  cleanup();
  values.length = 0;
  vi.restoreAllMocks();
});
function move(x: number, y: number, pointerType = "mouse") {
  const event = new Event("pointermove");
  Object.assign(event, { clientX: x, clientY: y, pointerType });
  fireEvent(window, event);
}
describe("subtle magnetic movement", () => {
  it("caps both axes at six pixels and resets outside the range", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 100,
      height: 40,
      right: 100,
      bottom: 40,
      x: 0,
      y: 0,
      toJSON() {},
    });
    render(
      <Magnetic actionArea="global">
        <button>Enquiry</button>
      </Magnetic>,
    );
    move(130, 100);
    expect(values[0]!.set).toHaveBeenLastCalledWith(6);
    expect(values[1]!.set).toHaveBeenLastCalledWith(6);
    move(-30, -60);
    expect(values[0]!.set).toHaveBeenLastCalledWith(-6);
    expect(values[1]!.set).toHaveBeenLastCalledWith(-6);
    move(500, 500);
    expect(values[0]!.set).toHaveBeenLastCalledWith(0);
    expect(values[1]!.set).toHaveBeenLastCalledWith(0);
  });
  it("caps label movement at three pixels and ignores touch", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      width: 100,
      height: 40,
      right: 100,
      bottom: 40,
      x: 0,
      y: 0,
      toJSON() {},
    });
    render(<MagneticLabel>Enquiry</MagneticLabel>);
    move(130, 100);
    expect(values[0]!.set).toHaveBeenLastCalledWith(3);
    expect(values[1]!.set).toHaveBeenLastCalledWith(3);
    values.forEach((value) => value.set.mockClear());
    move(100, 100, "touch");
    expect(values[0]!.set).not.toHaveBeenCalled();
    expect(values[1]!.set).not.toHaveBeenCalled();
  });
  it("does not attach movement when reduced motion is requested", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    render(<Magnetic>Enquiry</Magnetic>);
    move(100, 100);
    expect(values[0]!.set).not.toHaveBeenCalled();
  });
});
