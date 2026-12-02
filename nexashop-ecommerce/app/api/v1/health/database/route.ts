import { connectDatabase } from "../../../../../lib/server/database";

export const runtime = "nodejs";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new Response(null, { status: 404 });
  }

  const headers = { "Cache-Control": "no-store" };

  try {
    const connection = await connectDatabase();
    const { setName } = await connection.getClient().db("admin").command({ hello: 1 });
    if (typeof setName !== "string") {
      return Response.json({ status: "replica_set_required" }, { status: 503, headers });
    }

    return Response.json({ status: "ready" }, { headers });
  } catch {
    return Response.json({ status: "unavailable" }, { status: 503, headers });
  }
}
