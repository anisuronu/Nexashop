import Image from "next/image";
import { notFound } from "next/navigation";
import { imageURL } from "../../../lib/catalogue";
import { campaignKinds, dayField } from "../../../lib/discovery";
import { adminCampaigns } from "../../../lib/server/discovery/catalogue";
import { codesForProducts } from "../../../lib/server/discovery/configuration";
import { requireUser } from "../../../lib/server/session";
import { ActionForm } from "../../components/action-form";
import { fieldClass } from "../../components/form-styles";
import { AdminShell } from "../admin-shell";
import { updateCampaign } from "../discovery-actions";

type CampaignRow = Awaited<ReturnType<typeof adminCampaigns>>[number];

export default async function AdminCollectionsPage() {
  if ((await requireUser("/admin")).role !== "admin") notFound();
  const campaigns = await adminCampaigns();
  const codes = await codesForProducts(campaigns.flatMap(({ productIds }) => productIds));

  return (
    <AdminShell section="Collections">
      <h1 className="font-serif text-4xl">Collections</h1>
      <section className="my-6 rounded-2xl border border-white/15 bg-[#222c1e] p-5 sm:p-6">
        <h2 className="mb-5 text-xl font-semibold">Add a collection</h2>
        <CollectionForm />
      </section>
      <h2 className="mb-3 text-xl font-semibold">Saved collections</h2>
      <div className="grid gap-3">
        {campaigns.length === 0 && <p className="text-[#d3d7c7]">Create a collection to feature it in Discover.</p>}
        {campaigns.map((campaign) => (
          <details key={String(campaign._id)} className="rounded-2xl border border-white/15 p-5">
            <summary className="cursor-pointer font-semibold">{campaign.name} · {campaign.active ? "Enabled" : "Disabled"}</summary>
            <div className="mt-5">
              <CollectionForm campaign={campaign} productCodes={campaign.productIds.map((id) => codes.get(String(id))).filter(Boolean).join(", ")} />
            </div>
          </details>
        ))}
      </div>
    </AdminShell>
  );
}

function CollectionForm({ campaign, productCodes }: { campaign?: CampaignRow; productCodes?: string }) {
  return (
    <ActionForm action={updateCampaign} label={campaign ? "Save collection" : "Add collection"}>
      <input type="hidden" name="id" value={campaign ? String(campaign._id) : ""} />
      <input type="hidden" name="version" value={campaign?.__v ?? 0} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Name<input required name="name" maxLength={100} className={fieldClass} defaultValue={campaign?.name} /></label>
        <label>Slug (optional)<input name="slug" maxLength={120} className={fieldClass} defaultValue={campaign?.slug} /></label>
        <label>Type
          <select name="kind" className={fieldClass + " capitalize"} defaultValue={campaign?.kind ?? "seasonal"}>
            {campaignKinds.map((kind) => <option key={kind}>{kind}</option>)}
          </select>
        </label>
        <label>Display order<input required type="number" min={0} max={9999} name="rank" className={fieldClass} defaultValue={campaign?.rank ?? 10} /></label>
        <label>Start date<input type="date" name="from" className={fieldClass} defaultValue={dayField(campaign?.startsAt)} /></label>
        <label>End date<input type="date" name="to" className={fieldClass} defaultValue={dayField(campaign?.endsAt)} /></label>
      </div>
      <label>Description<textarea required name="description" rows={2} maxLength={500} className={fieldClass} defaultValue={campaign?.description} /></label>
      <label>Product codes
        <textarea required name="products" rows={2} maxLength={3000} className={fieldClass} defaultValue={productCodes} placeholder="TEE-001, PANTS-002" />
        <span className="mt-2 block text-sm text-[#d3d7c7]">Enter the codes from Products in display order.</span>
      </label>
      <div className="grid gap-3">
        {campaign?.bannerId && (
          <>
            <Image src={imageURL(String(campaign.bannerId))} alt="Current collection banner" width={240} height={90} unoptimized className="max-w-full rounded-xl object-contain" />
            <label className="flex gap-2"><input type="checkbox" name="removeBanner" /> Remove current banner</label>
          </>
        )}
        <label>Banner image
          <input type="file" name="banner" accept="image/jpeg,image/png,image/webp" className={fieldClass} />
          <span className="mt-2 block text-sm text-[#d3d7c7]">JPEG, PNG or WebP, up to 1.5 MB.</span>
        </label>
      </div>
      <label className="flex gap-2"><input type="checkbox" name="active" defaultChecked={campaign?.active ?? true} /> Publish during the date range</label>
    </ActionForm>
  );
}
