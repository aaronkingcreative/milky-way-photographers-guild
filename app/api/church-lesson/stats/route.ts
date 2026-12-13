import { NextResponse } from "next/server";
import { LESSON_SLUG } from "@/lib/church-lesson";
import { isPresenterKey, lessonAdmin } from "@/lib/church-lesson.server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const key = new URL(req.url).searchParams.get("key");
  if (!isPresenterKey(key)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const db = lessonAdmin();
  const [picks, frags] = await Promise.all([
    db.from("church_lesson_picks").select("hero_id").eq("session_slug", LESSON_SLUG).limit(5000),
    db.from("church_lesson_fragments").select("id,hero_id,fragment,created_at").eq("session_slug", LESSON_SLUG).order("created_at", { ascending: true }).limit(1000),
  ]);
  if (picks.error || frags.error) return NextResponse.json({ error: "load failed" }, { status: 500 });
  const counts: Record<string, number> = {};
  for (const p of picks.data || []) counts[p.hero_id] = (counts[p.hero_id] || 0) + 1;
  return NextResponse.json(
    { counts, totalPicks: (picks.data || []).length, fragments: frags.data || [] },
    { headers: { "Cache-Control": "no-store" } },
  );
}
