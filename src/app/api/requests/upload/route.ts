import { buildUrl } from "@/lib/api/client";
import { settings } from "@/lib/env";
import { clientFrom, clientHeaders } from "@/lib/session/api";

/**
 * One photo or video for the request form (owner, 2026-12-17), passed
 * straight on to the API as it arrives (never held whole in memory here).
 * Left out of `proxy.ts`, which would otherwise buffer the body and cut it
 * at 10 MB. The API checks the type and size again.
 */

/** A 50 MB video, plus the form's own bytes. */
const MAX_BYTES = 51 * 1024 * 1024;

const fail = (status: number, message: string) =>
  Response.json({ success: false, code: "UPLOAD_FAILED", message, errors: [] }, { status });

export async function POST(request: Request): Promise<Response> {
  const type = request.headers.get("content-type") ?? "";
  if (!type.startsWith("multipart/form-data") || !request.body)
    return fail(415, "Send the file as a form upload.");
  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > MAX_BYTES) return fail(413, "Videos can be at most 50 MB, and photos 10 MB.");

  const { apiBaseUrl } = settings();
  let upstream: Response;
  try {
    upstream = await fetch(buildUrl(apiBaseUrl, "/requests/uploads"), {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": type,
        ...(length ? { "Content-Length": String(length) } : {}),
        ...clientHeaders(clientFrom(request.headers)),
      },
      body: request.body,
      // Streams the body on (Node's fetch needs this for a stream).
      duplex: "half",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(5 * 60 * 1000),
    } as RequestInit & { duplex: "half" });
  } catch {
    return fail(502, "The upload didn't reach the shop. Please try again.");
  }
  const body = await upstream.text();
  return new Response(body, {
    status: upstream.status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
