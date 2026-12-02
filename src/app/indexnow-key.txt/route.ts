import { indexNowKey } from "@/lib/seo/index-now";

// Read when the server runs (INDEXNOW_KEY is a runtime setting).
export const dynamic = "force-dynamic";

/** `/indexnow-key.txt`: the IndexNow key, so engines can check the API's submissions. */
export function GET() {
  const key = indexNowKey();
  if (!key) return new Response("Not found", { status: 404 });
  return new Response(key, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      "X-Robots-Tag": "noindex",
    },
  });
}
