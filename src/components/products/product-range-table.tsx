import { getProductRangeTable } from "@/data/product-range-tables";
import { cn } from "@/lib/utils";

export function ProductRangeTable({ slug }: { slug: string }) {
  const table = getProductRangeTable(slug);
  if (!table) return null;
  const numeric = (index: number) => table.numericColumns.includes(index);
  return (
    <section className="mx-auto site-container px-5 pb-16 lg:px-8">
      <h2 className="type-h3">{table.title}</h2>
      {table.intro && <p className="mt-5 max-w-3xl type-body">{table.intro}</p>}
      <div className="mt-6 overflow-x-auto rounded-lg border border-border">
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
    </section>
  );
}
