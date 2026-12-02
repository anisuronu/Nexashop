import { getAuth } from "../../../../../lib/server/auth";

export const runtime = "nodejs";

async function handleAuth(request: Request) {
  try {
    const auth = await getAuth();
    return await auth.handler(request);
  } catch {
    return Response.json({ message: "Account services are temporarily unavailable." }, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

export { handleAuth as GET, handleAuth as POST };
