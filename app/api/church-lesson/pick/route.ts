import { NextResponse } from "next/server";
import { HERO_IDS, LESSON_SLUG } from "@/lib/church-lesson";
import { lessonAdmin } from "@/lib/church-lesson.server";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// First pick inserts a row and returns its id. Switching heroes sends that id back and updates the same row,
// so a visitor is only ever counted once.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { slug?: string; heroId?: string; pickId?: string } | null;
  if (body?.slug !== LESSON_SLUG || !body.heroId || !HERO_IDS.has(body.heroId)) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const db = lessonAdmin();
  if (body.pickId && UUID.test(body.pickId)) {
    const { data, error } = await db.from("church_lesson_picks").update({ hero_id: body.heroId }).eq("id", body.pickId).eq("session_slug", LESSON_SLUG).select("id");
    if (error) return NextResponse.json({ error: "save failed" }, { status: 500 });
    if (data && data.length) return NextResponse.json({ ok: true, id: data[0].id });
  }
  const { data, error } = await db.from("church_lesson_picks").insert({ session_slug: LESSON_SLUG, hero_id: body.heroId }).select("id").single();
  if (error || !data) return NextResponse.json({ error: "save failed" }, { status: 500 });
  return NextResponse.json({ ok: true, id: data.id });
}
