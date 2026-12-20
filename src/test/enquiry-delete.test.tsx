import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentType, ReactNode } from "react";

const mocks = vi.hoisted(() => ({
  remove: vi.fn(),
  navigate: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  page: 1,
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: object) => ({
    options,
    useSearch: () => ({ page: mocks.page }),
    useNavigate: () => mocks.navigate,
  }),
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/lib/enquiry.functions", () => ({ deleteEnquiries: mocks.remove }));
vi.mock("sonner", () => ({
  toast: { success: mocks.success, error: mocks.error },
  Toaster: () => null,
}));
const items = [1, 2, 3].map((n) => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  first_name: `Visitor ${n}`,
  last_name: "",
  company: "",
  email: `visitor${n}@example.com`,
  mobile: "9811164523",
  city: "",
  country: "",
  message: "A test requirement",
  created_at: "2026-12-20T00:00:00Z",
}));
vi.mock("@/lib/admin-query", () => ({
  adminEnquiriesQuery: (page: number) => ({
    queryKey: ["admin", "enquiries", page],
    queryFn: async () => ({ items: [], total: 0, page, pages: 2 }),
    staleTime: Infinity,
  }),
}));
import { Route } from "@/routes/_admin.admin.enquiries";
function setup(initial = items) {
  const queries = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  queries.setQueryData(["admin", "enquiries", mocks.page], {
    items: initial,
    total: initial.length,
    page: mocks.page,
    pages: 2,
  });
  const Component = Route.options.component as ComponentType;
  const view = render(
    <QueryClientProvider client={queries}>
      <Component />
    </QueryClientProvider>,
  );
  return { queries, ...view };
}
beforeEach(() => {
  mocks.page = 1;
  mocks.remove.mockResolvedValue({ deleted: 1 });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
describe("enquiry deletion", () => {
  it("requires confirmation for a single deletion and refreshes the list", async () => {
    const { queries } = setup();
    const invalidate = vi.spyOn(queries, "invalidateQueries");
    fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[0]!);
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Delete 1 enquiry?");
    expect(mocks.remove).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await screen.findByText("No enquiries yet.");
    expect(mocks.remove).toHaveBeenCalledWith({ data: { ids: [items[0]!.id] } });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "enquiries"] });
    expect(mocks.success).toHaveBeenCalled();
  });
  it("selects a few or all current-page enquiries and cancellation does not delete", async () => {
    setup();
    expect(screen.getByRole("button", { name: "Delete selected" })).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select enquiry from Visitor 1" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select enquiry from Visitor 2" }));
    expect(screen.getByRole("checkbox", { name: "Select all" })).toHaveAttribute(
      "aria-checked",
      "mixed",
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete selected" }));
    let dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Delete 2 enquiries?");
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(mocks.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all" }));
    expect(screen.getByText("3 selected")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete selected" }));
    dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await screen.findByText("No enquiries yet.");
    expect(mocks.remove).toHaveBeenCalledWith({ data: { ids: items.map((item) => item.id) } });
  });
  it("keeps selection on failure and disables confirmation while deleting", async () => {
    let reject!: (error: Error) => void;
    mocks.remove.mockImplementation(
      () =>
        new Promise((_resolve, fail) => {
          reject = fail;
        }),
    );
    setup();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete selected" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(await screen.findByRole("button", { name: "Deleting…" })).toBeDisabled();
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeDisabled();
    reject(new Error("failed"));
    await within(dialog).findByRole("button", { name: "Delete" });
    expect(screen.getByText("3 selected")).toBeInTheDocument();
    expect(mocks.error).toHaveBeenCalledWith("Unable to delete enquiries.");
  });
  it("returns to the previous page when the refreshed page is empty", async () => {
    mocks.page = 2;
    setup([items[0]!]);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await screen.findByText("No enquiries yet.");
    expect(mocks.navigate).toHaveBeenCalledWith({ to: "/admin/enquiries", search: { page: 1 } });
  });
  it("drops selection and confirmation for rows no longer on the current page", async () => {
    const { queries } = setup();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select enquiry from Visitor 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete selected" }));
    await screen.findByRole("alertdialog");
    await act(async () => {
      queries.setQueryData(["admin", "enquiries", 1], {
        items: items.slice(1),
        total: 3,
        page: 1,
        pages: 2,
      });
    });
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(screen.getByText("0 selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete selected" })).toBeDisabled();
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("clears selection when navigating to another page", async () => {
    const { queries, rerender } = setup();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all" }));
    queries.setQueryData(["admin", "enquiries", 2], { items, total: 3, page: 2, pages: 2 });
    mocks.page = 2;
    const Component = Route.options.component as ComponentType;
    rerender(
      <QueryClientProvider client={queries}>
        <Component />
      </QueryClientProvider>,
    );
    expect(screen.getByText("0 selected")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Select all" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });
});
