import Image from "next/image";
import Link from "next/link";
import { imageURL } from "../../lib/catalogue";
import { orderDate } from "../../lib/orders";
import { reviewView } from "../../lib/server/retention/reviews";
import { ActionForm } from "../components/action-form";
import { fieldClass } from "../components/form-styles";
import { writeReview } from "../retention-actions";

export async function ProductReviews({ productId, accountId }: { productId: string; accountId?: string }) {
  const { published, own, eligible } = await reviewView(productId, accountId);
  return (
    <section className="mt-12 border-t border-white/15 pt-8" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="font-serif text-4xl">Verified reviews</h2>
      {published.length ? (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {published.map((item) => (
            <li key={String(item._id)} className="rounded-2xl border border-white/15 p-5">
              <p className="font-semibold text-[#e1ed9d]">{item.rating} out of 5 · Verified customer</p>
              <p className="mt-1 text-sm text-[#d3d7c7]">{orderDate(item.updatedAt)}</p>
              <p className="mt-3 whitespace-pre-line break-words">{item.body}</p>
              {item.imageId && <Image src={imageURL(String(item.imageId))} alt="Customer review photo" width={200} height={200} unoptimized className="mt-4 aspect-square rounded-lg object-contain" />}
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-[#d3d7c7]">No published reviews yet.</p>}
      {own && <p className="mt-5 text-sm">Your review status · <span className="capitalize text-[#e1ed9d]">{own.status}</span></p>}
      {eligible ? (
        <details className="mt-6 rounded-2xl border border-white/15 bg-[#222c1e] p-5">
          <summary className="cursor-pointer font-semibold">{own ? "Edit your review" : "Write a review"}</summary>
          <div className="mt-5">
            <ActionForm action={writeReview} label="Submit for review">
              <input name="productId" type="hidden" value={productId} />
              <label>Rating<select name="rating" defaultValue={own?.rating ?? 5} className={fieldClass}>{[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} out of 5</option>)}</select></label>
              <label>Review<textarea name="body" required minLength={20} maxLength={600} rows={4} defaultValue={own?.body} className={fieldClass} /></label>
              {own?.imageId && <label className="flex gap-2"><input name="removeImage" type="checkbox" /> Remove the existing photo</label>}
              <label>Photo (optional)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className={fieldClass} />
                <span className="mt-2 block text-sm text-[#d3d7c7]">JPEG, PNG or WebP up to 1.5 MB.</span>
              </label>
            </ActionForm>
          </div>
        </details>
      ) : !accountId ? (
        <Link href="/login" className="mt-5 inline-block text-sm text-[#e1ed9d] underline">Sign in to review a purchase</Link>
      ) : null}
    </section>
  );
}
