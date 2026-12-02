import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { imageURL } from "../../../lib/catalogue";
import { Product } from "../../../lib/server/catalogue/models";
import { connectDatabase } from "../../../lib/server/database";
import { ProductReview } from "../../../lib/server/retention/models";
import { requireUser } from "../../../lib/server/session";
import { ActionForm } from "../../components/action-form";
import { setReviewStatus } from "../../retention-actions";
import { AdminShell } from "../admin-shell";

export default async function ReviewsAdmin({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if ((await requireUser("/admin")).role !== "admin") notFound();
  const { status: requested } = await searchParams;
  const statuses = ["pending", "approved", "rejected"] as const;
  const status = statuses.find((value) => value === requested) ?? "pending";
  await connectDatabase();
  const reviews = await ProductReview.find({ status }).sort({ updatedAt: -1 }).limit(50).lean();
  const products = await Product.find({ _id: { $in: reviews.map(({ productId }) => productId) } }).select("name").lean();
  const names = new Map(products.map(({ _id, name }) => [String(_id), name]));

  return (
    <AdminShell section="Reviews">
      <h1 className="font-serif text-4xl">Product reviews</h1>
      <nav className="my-5 flex flex-wrap gap-4" aria-label="Review status">
        {statuses.map((value) => <Link key={value} href={"/admin/reviews?status=" + value} aria-current={value === status ? "page" : undefined} className="text-[#e1ed9d] capitalize underline">{value}</Link>)}
      </nav>
      {reviews.length === 0 && <p>No {status} reviews.</p>}
      <ul className="grid gap-4">
        {reviews.map((item) => (
          <li key={String(item._id)} className="rounded-2xl border border-white/15 bg-[#222c1e] p-5">
            <h2 className="font-semibold">{names.get(String(item.productId)) ?? "Product unavailable"} · {item.rating} out of 5</h2>
            <p className="mt-3 whitespace-pre-line break-words">{item.body}</p>
            {item.imageId && <Image src={imageURL(String(item.imageId))} alt="Submitted review photo" width={220} height={220} unoptimized className="mt-3 max-h-60 rounded-lg object-contain" />}
            {status === "pending" && <div className="mt-4 flex flex-wrap gap-4">
              {(["approved", "rejected"] as const).map((decision) => (
                <ActionForm key={decision} action={setReviewStatus} label={decision === "approved" ? "Approve review" : "Reject review"} secondary={decision === "rejected"}>
                  <input type="hidden" name="id" value={String(item._id)} />
                  <input type="hidden" name="status" value={decision} />
                  <input type="hidden" name="revision" value={item.updatedAt.toISOString()} />
                </ActionForm>
              ))}
            </div>}
          </li>
        ))}
      </ul>
    </AdminShell>
  );
}
