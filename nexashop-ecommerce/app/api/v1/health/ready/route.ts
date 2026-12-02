import { connectDatabase } from "../../../../../lib/server/database";

export const runtime = "nodejs";

export async function GET() {
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
  try {
    const connection = await connectDatabase();
    const { setName, isWritablePrimary } = await connection.getClient().db("admin")
      .command({ hello: 1 }, { timeoutMS: 1000 });
    if (typeof setName === "string" && isWritablePrimary === true) {
      return Response.json({ status: "ready" }, { headers });
    }
  } catch {
    // The public probe reports only whether the store can accept traffic.
  }
  return Response.json({ status: "unavailable" }, { status: 503, headers });
}
