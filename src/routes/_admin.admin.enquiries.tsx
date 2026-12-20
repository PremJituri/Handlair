import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { adminEnquiriesQuery } from "@/lib/admin-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { Mail, Phone, Trash2 } from "lucide-react";
import { adminHead } from "@/lib/admin-head";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { deleteEnquiries } from "@/lib/enquiry.functions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
} from "@/components/ui/alert-dialog";
import { toast, Toaster } from "sonner";

export const Route = createFileRoute("/_admin/admin/enquiries")({
  validateSearch: z.object({ page: z.number().int().min(1).optional().catch(undefined) }),
  loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
  loader: ({ deps, context }) =>
    context.queryClient.ensureQueryData(adminEnquiriesQuery(deps.page)),
  errorComponent: () => <p role="alert">This page could not load. Please try again.</p>,
  notFoundComponent: () => <p>Enquiries not found.</p>,
  head: () => adminHead("Enquiries"),
  component: Enquiries,
});

function Enquiries() {
  const search = Route.useSearch();
  const {
    data: { items, total, page, pages },
  } = useSuspenseQuery(adminEnquiriesQuery(search.page ?? 1));
  const queries = useQueryClient();
  const navigate = Route.useNavigate();
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmIds, setConfirmIds] = useState<string[]>([]);
  useEffect(() => {
    setSelected([]);
    setConfirmIds([]);
  }, [page]);
  useEffect(() => {
    const visibleIds = new Set(items.map((item) => item.id));
    setSelected((previous) => previous.filter((id) => visibleIds.has(id)));
    setConfirmIds((previous) => previous.filter((id) => visibleIds.has(id)));
  }, [items]);
  const remove = useServerFn(deleteEnquiries);
  const deletion = useMutation({
    mutationFn: (input: { data: { ids: string[] } }) => remove(input),
    onSuccess: async ({ deleted }) => {
      toast.success(`${deleted} ${deleted === 1 ? "enquiry" : "enquiries"} deleted.`);
      setSelected([]);
      setConfirmIds([]);
      await queries.invalidateQueries({ queryKey: ["admin", "enquiries"] });
      const refreshed = queries.getQueryData(adminEnquiriesQuery(page).queryKey);
      if (page > 1 && refreshed?.items.length === 0) {
        await navigate({ to: "/admin/enquiries", search: { page: page - 1 } });
      }
    },
    onError: () => toast.error("Unable to delete enquiries."),
  });
  const allSelected = items.length > 0 && items.every((item) => selected.includes(item.id));
  return (
    <>
      <h1 className="type-h2">Enquiries</h1>
      <p className="mt-2 text-muted-foreground">
        {total} received, newest first.{pages > 1 && ` Page ${page} of ${pages}.`}
      </p>
      <Toaster />
      {items.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-sm">
            <Checkbox
              aria-label="Select all"
              disabled={deletion.isPending}
              checked={allSelected ? true : selected.length > 0 ? "indeterminate" : false}
              onCheckedChange={(checked) =>
                setSelected(checked === true ? items.map((item) => item.id) : [])
              }
            />
            Select all
          </label>
          <span className="text-sm text-muted-foreground">{selected.length} selected</span>
          <Button
            variant="destructive"
            disabled={selected.length === 0 || deletion.isPending}
            onClick={() => setConfirmIds([...selected])}
          >
            Delete selected
          </Button>
        </div>
      )}
      {items.length === 0 ? (
        <p className="mt-8 rounded-lg border border-border p-8 text-center text-muted-foreground">
          No enquiries yet.
        </p>
      ) : (
        <ul className="mt-6 grid gap-4">
          {items.map((e) => (
            <li key={e.id} className="rounded-lg border border-border p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex min-w-0 items-baseline gap-3">
                  <Checkbox
                    aria-label={`Select enquiry from ${[e.first_name, e.last_name].filter(Boolean).join(" ")}`}
                    disabled={deletion.isPending}
                    checked={selected.includes(e.id)}
                    onCheckedChange={(checked) =>
                      setSelected((previous) =>
                        checked === true
                          ? [...previous.filter((id) => id !== e.id), e.id]
                          : previous.filter((id) => id !== e.id),
                      )
                    }
                  />
                  <p className="font-bold">
                    {[e.first_name, e.last_name].filter(Boolean).join(" ")}
                    {e.company && (
                      <span className="font-normal text-muted-foreground"> · {e.company}</span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <time className="text-sm text-muted-foreground" dateTime={e.created_at}>
                    {new Date(e.created_at).toLocaleString("en-IN")}
                  </time>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={deletion.isPending}
                    onClick={() => setConfirmIds([e.id])}
                  >
                    <Trash2 aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                <a
                  className="inline-flex items-center gap-1 hover:text-primary-text"
                  href={`mailto:${e.email}`}
                >
                  <Mail className="size-4" />
                  {e.email}
                </a>
                <a
                  className="inline-flex items-center gap-1 hover:text-primary-text"
                  href={`tel:${e.mobile.replace(/[^+\d]/g, "")}`}
                >
                  <Phone className="size-4" />
                  {e.mobile}
                </a>
                {(e.city || e.country) && (
                  <span className="text-muted-foreground">
                    {[e.city, e.country].filter(Boolean).join(", ")}
                  </span>
                )}
              </div>
              <p className="mt-3 whitespace-pre-wrap [overflow-wrap:anywhere]">{e.message}</p>
            </li>
          ))}
        </ul>
      )}
      <AlertDialog
        open={confirmIds.length > 0}
        onOpenChange={(open) => {
          if (!open && !deletion.isPending) setConfirmIds([]);
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle className="text-lg font-semibold">
            Delete {confirmIds.length} {confirmIds.length === 1 ? "enquiry" : "enquiries"}?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-muted-foreground">
            This can't be undone.
          </AlertDialogDescription>
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              disabled={deletion.isPending}
              onClick={() => setConfirmIds([])}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deletion.isPending}
              onClick={() =>
                deletion.mutate({
                  data: { ids: confirmIds.filter((id) => items.some((item) => item.id === id)) },
                })
              }
            >
              {deletion.isPending ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
      {pages > 1 && (
        <nav aria-label="Enquiry pages" className="mt-8 flex items-center justify-between gap-4">
          {page > 1 ? (
            <Link
              to="/admin/enquiries"
              search={{ page: page - 1 }}
              className="rounded-lg border border-border px-4 py-2"
            >
              Newer
            </Link>
          ) : (
            <span />
          )}
          {page < pages && (
            <Link
              to="/admin/enquiries"
              search={{ page: page + 1 }}
              className="rounded-lg border border-border px-4 py-2"
            >
              Older
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
