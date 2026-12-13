import { NextResponse } from "next/server";
import { LESSON_SLUG, clampPrompt } from "@/lib/church-lesson";
import { isPresenterKey, lessonAdmin } from "@/lib/church-lesson.server";

export const dynamic = "force-dynamic";

// Same normalization the presenter uses to merge duplicate fragments.
const fragKey = (t: string) => t.toLowerCase().replace(/[^a-z0-9' ]/g, "").replace(/\s+/g, " ").trim();
const wordsOf = (t: string) => t.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z' ]/g, " ").split(/\s+/).map((w) => w.replace(/^'+|'+$/g, "")).filter(Boolean);

// Presenter-only: remove an answer (or a merged group / key word) from one section.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null) as { key?: string; promptIndex?: number; mode?: string; value?: string } | null;
  if (!isPresenterKey(body?.key)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const value = String(body?.value || "");
  const mode = body?.mode === "word" ? "word" : "fragment";
  if (!value.trim()) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const promptIndex = clampPrompt(body?.promptIndex);
  const db = lessonAdmin();
  const { data, error } = await db.from("church_lesson_fragments").select("id,fragment").eq("session_slug", LESSON_SLUG).eq("prompt_index", promptIndex).limit(2000);
  if (error) return NextResponse.json({ error: "load failed" }, { status: 500 });
  const ids = (data || []).filter((r) => mode === "word" ? wordsOf(String(r.fragment)).includes(value.toLowerCase()) : fragKey(String(r.fragment)) === fragKey(value)).map((r) => r.id);
  if (ids.length) {
    const del = await db.from("church_lesson_fragments").delete().eq("session_slug", LESSON_SLUG).in("id", ids);
    if (del.error) return NextResponse.json({ error: "delete failed" }, { status: 500 });
  }
  return NextResponse.json({ ok: true, removed: ids.length }, { headers: { "Cache-Control": "no-store" } });
}
