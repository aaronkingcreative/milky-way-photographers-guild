import { NextResponse } from "next/server";
import { HERO_IDS, LESSON_SLUG } from "@/lib/church-lesson";
import { lessonAdmin } from "@/lib/church-lesson.server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { slug?: string; heroId?: string } | null;
  if (body?.slug !== LESSON_SLUG || !body.heroId || !HERO_IDS.has(body.heroId)) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const { error } = await lessonAdmin().from("church_lesson_picks").insert({ session_slug: LESSON_SLUG, hero_id: body.heroId });
  if (error) return NextResponse.json({ error: "save failed" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
