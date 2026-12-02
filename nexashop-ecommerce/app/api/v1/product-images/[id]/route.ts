import { getAuth } from "../../../../../lib/server/auth";
import { connectDatabase } from "../../../../../lib/server/database";
import { Product, ProductImage } from "../../../../../lib/server/catalogue/models";
import { idSchema } from "../../../../../lib/server/catalogue/validation";
import { Campaign, liveCampaign } from "../../../../../lib/server/discovery/models";

export const runtime = "nodejs";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) return new Response(null, { status: 404 });

  await connectDatabase();
  const publicImage = await Product.exists({ status: "active", imageIds: id })
    || await Campaign.exists({ ...liveCampaign(), bannerId: id });
  if (!publicImage) {
    const auth = await getAuth();
    const session = await auth.api.getSession({
      headers: request.headers,
      query: { disableRefresh: true, disableCookieCache: true },
    });
    if (session?.user.role !== "admin") return new Response(null, { status: 404 });
  }

  const image = await ProductImage.findById(id);
  if (!image) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
