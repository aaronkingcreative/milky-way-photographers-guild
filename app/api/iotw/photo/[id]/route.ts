import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Anonymous ballot photo. Streams a resized WebP of an Image of the Week entry by field report id,
 * so the storage URL (which contains the member id) never reaches voters. Cached for a year at the CDN.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return new Response("Not found", { status: 404 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return new Response("Not configured", { status: 500 });
  const w = new URL(request.url).searchParams.get("w");
  const width = w === "2000" ? 2000 : w === "640" ? 640 : 900;
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data } = await admin.rpc("iotw_entry_photo_source", { p_report_id: id });
  const row = Array.isArray(data) ? data[0] : null;
  const source = row?.bucket && row?.path ? `${url.replace(/\/$/, "")}/storage/v1/object/public/${row.bucket}/${row.path}` : row?.image_url;
  if (!source) return new Response("Not found", { status: 404 });
  const original = await fetch(source, { cache: "no-store", signal: AbortSignal.timeout(20000) }).catch(() => null);
  if (!original?.ok) return new Response("Not found", { status: 404 });
  const bytes = Buffer.from(await original.arrayBuffer());
  const out = await sharp(bytes, { failOn: "none" }).rotate().resize({ width, height: width, fit: "inside", withoutEnlargement: true }).webp({ quality: width > 1000 ? 84 : width < 700 ? 74 : 78 }).toBuffer();
  return new Response(new Uint8Array(out), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable" } });
}
