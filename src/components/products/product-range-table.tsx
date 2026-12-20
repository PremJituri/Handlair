import { getProductRangeTable } from "@/data/product-range-tables";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";

export function ProductRangeTable({ slug }: { slug: string }) {
  const table = getProductRangeTable(slug);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    const update = () => {
      setCanScrollLeft(node.scrollLeft > 4);
      setCanScrollRight(node.scrollLeft + node.clientWidth < node.scrollWidth - 4);
    };
    update();
    node.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    return () => {
      node.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [slug]);
  if (!table) return null;
  const numeric = (index: number) => table.numericColumns.includes(index);
  return (
    <section className="mx-auto site-container px-5 pb-16 lg:px-8">
      <h2 className="type-h3">{table.title}</h2>
      {table.intro && <p className="mt-5 max-w-3xl type-body">{table.intro}</p>}
      <div className="relative mt-6">
        <p
          aria-hidden={!canScrollRight}
          className={cn(
            "absolute -top-6 flex h-6 items-center gap-2 text-sm text-muted-foreground transition-opacity duration-200",
            canScrollRight ? "opacity-100" : "opacity-0",
          )}
        >
          Swipe to see more <ArrowRight className="size-4" aria-hidden="true" />
        </p>
        <div
          ref={scrollRef}
          tabIndex={0}
          role="region"
          aria-label={`${table.title}, scroll horizontally`}
          className="overflow-x-auto rounded-lg border border-border"
        >
          <table className="w-full min-w-[640px] border-collapse text-left">
            <caption className="sr-only">{table.title}</caption>
            <thead className="bg-secondary/40">
              <tr>
                {table.columns.map((column, index) => (
                  <th
                    key={column}
                    scope="col"
                    className={cn(
                      "px-4 py-4 align-top type-body font-semibold text-foreground",
                      numeric(index) && "whitespace-nowrap",
                    )}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border border-t border-border">
              {table.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, index) =>
                    index === 0 ? (
                      <th
                        key={index}
                        scope="row"
                        className="px-4 py-4 align-top type-body font-semibold text-foreground"
                      >
                        {cell}
                      </th>
                    ) : (
                      <td
                        key={index}
                        className={cn(
                          "px-4 py-4 align-top type-body",
                          numeric(index) && "whitespace-nowrap tabular-nums",
                        )}
                      >
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div
          aria-hidden="true"
          data-testid="table-left-fade"
          className={cn(
            "pointer-events-none absolute inset-y-0 left-0 w-10 rounded-l-lg bg-linear-to-r from-background to-transparent transition-opacity duration-200",
            canScrollLeft ? "opacity-100" : "opacity-0",
          )}
        />
        <div
          aria-hidden="true"
          data-testid="table-right-fade"
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 w-10 rounded-r-lg bg-linear-to-l from-background to-transparent transition-opacity duration-200",
            canScrollRight ? "opacity-100" : "opacity-0",
          )}
        />
      </div>
    </section>
  );
}
