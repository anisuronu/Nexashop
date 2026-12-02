import Image from "next/image";
import Link from "next/link";
import { imageURL } from "../../lib/catalogue";

export function CampaignGrid({ campaigns }: {
  campaigns: { name: string; slug: string; kind: string; description: string; bannerId?: { toString(): string } | null }[];
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {campaigns.map(({ name, slug, description, kind, bannerId }) => (
        <li key={slug}>
          <Link href={"/collections/" + encodeURIComponent(slug)} className="block h-full overflow-hidden rounded-2xl border border-white/15 bg-[#222c1e] hover:border-[#e1ed9d]/50">
            {bannerId && <div className="relative aspect-[2/1]"><Image src={imageURL(String(bannerId))} alt="" fill unoptimized className="object-cover" /></div>}
            <div className="p-5">
              <p className="text-sm font-semibold text-[#e1ed9d] capitalize">{kind}</p>
              <h2 className="mt-2 break-words font-serif text-3xl">{name}</h2>
              <p className="mt-2 line-clamp-3 break-words text-sm text-[#d3d7c7]">{description}</p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
