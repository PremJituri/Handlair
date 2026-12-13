import type { ComponentProps, ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProductEditor } from "@/components/admin/product-editor";

const mocks = vi.hoisted(() => ({
  rename: vi.fn(),
  saveProduct: vi.fn(),
  invalidateContent: vi.fn(),
  routerInvalidate: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  useNavigate: () => vi.fn(),
  useRouter: () => ({ invalidate: mocks.routerInvalidate }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/cms.functions", () => ({
  getAdminData: vi.fn(),
  saveProduct: mocks.saveProduct,
  uploadImage: vi.fn(),
  deleteImage: vi.fn(),
  updateImageName: mocks.rename,
}));
vi.mock("@/lib/invalidate-content", () => ({
  invalidateContent: mocks.invalidateContent,
}));

const productId = "6c54f1bd-98f1-4f18-b58f-c1a8b08de1c8";
const categoryId = "daaf8b50-b473-4b2e-8b2c-ea2c58cebb5e";
const image = {
  id: "1098abcf-bd19-473f-8542-c2a2a30d90c4",
  product_id: productId,
  image_url: "/api/public/product-photo/blower.jpg",
  filename: "blower.jpg",
  alt_text: "Centrifugal Blowers",
  display_order: 0,
  created_at: "2026-01-01T00:00:00Z",
};
const data: ComponentProps<typeof ProductEditor>["data"] = {
  products: [
    {
      id: productId,
      category_id: categoryId,
      name: "Centrifugal Blowers",
      slug: "centrifugal-blowers",
      summary: "",
      detail: "",
      subcategory: "Centrifugal Blowers",
      body_json: [],
      specs_json: [],
      sections_json: [],
      thumbnail_url: image.image_url,
      missing: null,
      display_order: 0,
      is_published: true,
      catalogue_visible: true,
      source_slug: "centrifugal-blowers",
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    },
  ],
  categories: [
    {
      id: categoryId,
      name: "Air Cooling / Ventilation Systems",
      slug: "air",
      description: "",
      display_order: 0,
      created_at: "2026-01-01T00:00:00Z",
      count: 1,
    },
  ],
  images: [image],
};

function renderEditor() {
  const queries = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queries}>
      <ProductEditor data={data} id={productId} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  mocks.rename.mockImplementation(({ data: input }) =>
    Promise.resolve({ ...image, alt_text: input.alt_text }),
  );
  mocks.invalidateContent.mockResolvedValue(undefined);
  mocks.routerInvalidate.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Admin product photo names", () => {
  it("saves a trimmed change on Enter and refreshes catalogue data without saving the product", async () => {
    renderEditor();
    const input = screen.getByLabelText("Photo name");
    fireEvent.blur(input);
    expect(mocks.rename).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "  Belt-driven blower, side view  " } });
    fireEvent.keyDown(input, { key: "Enter" });
    await screen.findByText("Saved");

    expect(mocks.rename).toHaveBeenCalledTimes(1);
    expect(mocks.rename).toHaveBeenCalledWith({
      data: { id: image.id, alt_text: "Belt-driven blower, side view" },
    });
    expect(mocks.invalidateContent).toHaveBeenCalledWith(expect.anything(), "catalogue");
    expect(mocks.routerInvalidate).toHaveBeenCalledTimes(1);
    expect(mocks.saveProduct).not.toHaveBeenCalled();
    expect(input).toHaveValue("Belt-driven blower, side view");

    fireEvent.blur(input);
    expect(mocks.rename).toHaveBeenCalledTimes(1);
  });

  it("saves on blur and shows the existing inline error style on failure", async () => {
    mocks.rename.mockRejectedValueOnce(new Error("Unable to save photo name."));
    renderEditor();
    const input = screen.getByLabelText("Photo name");
    fireEvent.change(input, { target: { value: "Rear view" } });
    fireEvent.blur(input);

    await screen.findByRole("alert");
    expect(screen.getByRole("alert")).toHaveTextContent("Unable to save photo name.");
    expect(screen.queryByText("Saved")).not.toBeInTheDocument();
    await waitFor(() => expect(mocks.rename).toHaveBeenCalledTimes(1));
    expect(mocks.saveProduct).not.toHaveBeenCalled();
  });
});
