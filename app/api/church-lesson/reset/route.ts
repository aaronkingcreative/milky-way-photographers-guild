import { NextResponse } from "next/server";
import { LESSON_SLUG } from "@/lib/church-lesson";
import { isPresenterKey, lessonAdmin } from "@/lib/church-lesson.server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { key?: string } | null;
  if (!isPresenterKey(body?.key)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const db = lessonAdmin();
  const [a, b, c] = await Promise.all([
    db.from("church_lesson_picks").delete().eq("session_slug", LESSON_SLUG),
    db.from("church_lesson_fragments").delete().eq("session_slug", LESSON_SLUG),
    db.from("church_lesson_state").upsert({ session_slug: LESSON_SLUG, active_prompt: 1, audio_playing: false, updated_at: new Date().toISOString() }),
  ]);
  if (a.error || b.error || c.error) return NextResponse.json({ error: "reset failed" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
