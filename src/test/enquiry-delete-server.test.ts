import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ auth: vi.fn(), from: vi.fn(), remove: vi.fn(), ids: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    inputValidator: (validate: (input: unknown) => unknown) => ({
      handler: (handler: (arg: { data: unknown }) => unknown) => async (arg: { data: unknown }) =>
        handler({ data: validate(arg.data) }),
    }),
  }),
}));
vi.mock("@/lib/cms-auth.server", () => ({ requireAdmin: mocks.auth }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.from } }));
import { deleteEnquiries } from "@/lib/enquiry.functions";
const id = "00000000-0000-4000-8000-000000000001";
beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ id });
  mocks.from.mockReturnValue({ delete: mocks.remove });
  mocks.remove.mockReturnValue({ in: mocks.ids });
  mocks.ids.mockResolvedValue({ count: 1, error: null });
});
describe("delete enquiries server authorization and validation", () => {
  it("checks admin first and deletes only requested ids with an exact count", async () => {
    expect(await deleteEnquiries({ data: { ids: [id] } })).toEqual({ deleted: 1 });
    expect(mocks.auth.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.from.mock.invocationCallOrder[0]!,
    );
    expect(mocks.from).toHaveBeenCalledWith("enquiries");
    expect(mocks.remove).toHaveBeenCalledWith({ count: "exact" });
    expect(mocks.ids).toHaveBeenCalledWith("id", [id]);
  });
  it("does not access enquiries without admin authorization", async () => {
    mocks.auth.mockRejectedValue(new Error("Please sign in"));
    await expect(deleteEnquiries({ data: { ids: [id] } })).rejects.toThrow("Please sign in");
    expect(mocks.from).not.toHaveBeenCalled();
  });
  it("rejects invalid ids and batches outside 1–50", async () => {
    for (const ids of [[], ["invalid"], Array(51).fill(id)]) {
      await expect(deleteEnquiries({ data: { ids } })).rejects.toThrow();
    }
    expect(mocks.auth).not.toHaveBeenCalled();
    await expect(deleteEnquiries({ data: { ids: Array(50).fill(id) } })).resolves.toEqual({
      deleted: 1,
    });
  });
  it("returns a friendly deletion error", async () => {
    mocks.ids.mockResolvedValue({ count: null, error: { message: "private detail" } });
    await expect(deleteEnquiries({ data: { ids: [id] } })).rejects.toThrow(
      "Unable to delete enquiries.",
    );
  });
});
