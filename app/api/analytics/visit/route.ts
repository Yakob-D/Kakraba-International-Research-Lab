import { cookies } from "next/headers";
import { supabaseAdmin } from "@/app/lib/supabase-admin";
import { CONSENT_COOKIE, VISITOR_COOKIE, UUID_RE } from "@/app/lib/consent";

const BOT_RE = /bot|crawl|spider|slurp|preview|headless|lighthouse/i;

// Records one page view. Always answers 204 so it never reveals anything.
export async function POST(request: Request) {
  const done = () => new Response(null, { status: 204 });

  // Double-check consent on the server, not just in the browser
  const store = await cookies();
  if (store.get(CONSENT_COOKIE)?.value !== "granted") return done();

  const visitorId = store.get(VISITOR_COOKIE)?.value;
  if (!visitorId || !UUID_RE.test(visitorId)) return done();

  // Skip search engines and link previews (the user agent is not stored)
  if (BOT_RE.test(request.headers.get("user-agent") ?? "")) return done();

  let path = "/";
  try {
    const body = await request.json();
    if (typeof body?.path === "string") path = body.path;
  } catch {
    return done();
  }
  if (!path.startsWith("/") || path.startsWith("/portal") || path.startsWith("/api")) {
    return done();
  }

  const { error } = await supabaseAdmin.rpc("record_visit", {
    p_visitor: visitorId,
    p_path: path.slice(0, 200),
  });
  if (error) console.error("Analytics visit failed:", error.message);

  return done();
}
