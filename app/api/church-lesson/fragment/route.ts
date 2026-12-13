import { NextResponse } from "next/server";
import { HERO_IDS, LESSON_SLUG, clampPrompt } from "@/lib/church-lesson";
import { lessonAdmin } from "@/lib/church-lesson.server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { slug?: string; heroId?: string; fragment?: string; promptIndex?: number } | null;
  if (body?.slug !== LESSON_SLUG) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const fragment = String(body.fragment || "").replace(/\s+/g, " ").trim().slice(0, 80);
  if (!fragment) return NextResponse.json({ error: "empty" }, { status: 400 });
  const heroId = body.heroId && HERO_IDS.has(body.heroId) ? body.heroId : null;
  const { error } = await lessonAdmin().from("church_lesson_fragments").insert({ session_slug: LESSON_SLUG, hero_id: heroId, fragment, prompt_index: clampPrompt(body.promptIndex) });
  if (error) return NextResponse.json({ error: "save failed" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
