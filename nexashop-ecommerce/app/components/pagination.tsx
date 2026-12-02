import Link from "next/link";

export function Pagination({ page, hasNext, path }: {
  page: number;
  hasNext: boolean;
  path: string;
}) {
  if (page === 1 && !hasNext) return null;
  const href = (number: number) => path + (path.includes("?") ? "&" : "?") + "page=" + number;

  return (
    <nav aria-label="Pagination" className="mt-6 flex flex-wrap items-center gap-5 text-sm">
      {page > 1 && <Link href={href(page - 1)} className="text-[#e1ed9d] underline">Previous page</Link>}
      <span>Page {page}</span>
      {hasNext && <Link href={href(page + 1)} className="text-[#e1ed9d] underline">Next page</Link>}
    </nav>
  );
}
