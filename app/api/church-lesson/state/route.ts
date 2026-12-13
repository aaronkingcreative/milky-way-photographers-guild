import { NextResponse } from "next/server";
import { LESSON_SLUG, clampPrompt } from "@/lib/church-lesson";
import { isPresenterKey, lessonAdmin } from "@/lib/church-lesson.server";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  if (new URL(req.url).searchParams.get("slug") !== LESSON_SLUG) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const { data, error } = await lessonAdmin().from("church_lesson_state").select("active_prompt,audio_playing").eq("session_slug", LESSON_SLUG).maybeSingle();
  if (error) return NextResponse.json({ error: "load failed" }, { status: 500 });
  return NextResponse.json({ activePrompt: clampPrompt(data?.active_prompt ?? 1), audioPlaying: !!data?.audio_playing }, { headers: NO_STORE });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { key?: string; activePrompt?: number; audioPlaying?: boolean } | null;
  if (!isPresenterKey(body?.key)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const activePrompt = clampPrompt(body?.activePrompt);
  const audioPlaying = body?.audioPlaying === true;
  const { error } = await lessonAdmin().from("church_lesson_state").upsert({ session_slug: LESSON_SLUG, active_prompt: activePrompt, audio_playing: audioPlaying, updated_at: new Date().toISOString() });
  if (error) return NextResponse.json({ error: "save failed" }, { status: 500 });
  return NextResponse.json({ ok: true, activePrompt, audioPlaying }, { headers: NO_STORE });
}
