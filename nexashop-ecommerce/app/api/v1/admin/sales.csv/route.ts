import { listCategories } from "../../../../../lib/server/catalogue/queries";
import { reportCategoryIds, salesFilters, salesReport } from "../../../../../lib/server/discovery/sales";
import { getCurrentUser } from "../../../../../lib/server/session";

export const runtime = "nodejs";

function textCell(value: string) {
  const safe = /^[\s\uFEFF]*[=+\-@]/.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  if (user.role !== "admin") return new Response(null, { status: 403 });
  const filters = salesFilters(Object.fromEntries(new URL(request.url).searchParams));
  if (filters.invalid) return new Response("End date must be on or after the start date.", { status: 400 });
  const categories = filters.category ? await listCategories() : [];
  const { rows } = await salesReport(filters, reportCategoryIds(filters.category, categories));
  const csv = [
    "Rank,Product,Code,Net units,Net sales (BDT),Available stock,From,To",
    ...rows.map((row, index) => [
      index + 1, textCell(row.name), textCell(row.code ?? ""), row.units, (row.revenue / 100).toFixed(2), row.stock,
      textCell(filters.from), textCell(filters.to),
    ].join(",")),
  ].join("\r\n");
  return new Response("\uFEFF" + csv + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="nexashop-sales.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
