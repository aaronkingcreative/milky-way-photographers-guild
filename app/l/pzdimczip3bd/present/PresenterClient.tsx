"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { HEROES, PROMPTS, PROMPT_COUNT } from "@/lib/church-lesson";
import s from "../lesson.module.css";

type Frag = { id: string; hero_id: string | null; fragment: string; prompt_index: number; created_at: string };
type Stats = { counts: Record<string, number>; totalPicks: number; fragments: Frag[]; activePrompt: number; audioPlaying?: boolean };

const FONTS = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Nunito:wght@600;700;800;900&display=swap";
const STOP = new Set("a an the and or but of to in on at for with by from up down out over into as is was were be been am are it its i me my we our us you your he she they them their his her this that these those not no so too very just almost didn't didnt dont don't did do does had has have will would could should can got get when what who how why there here then than about after before because".split(" "));
const heroColor = (id: string | null) => HEROES.find((h) => h.id === id)?.color || "#fff8ec";
const WORD_COLORS = ["#ffd166", "#ff9a8a", "#7be0c3", "#8cc8ff", "#c9b0ff", "#ffb26b", "#c8e87a", "#ff8fb8"];

export function PresenterClient({ presenterKey }: { presenterKey: string }) {
  const [stats, setStats] = useState<Stats>({ counts: {}, totalPicks: 0, fragments: [], activePrompt: 1 });
  const [active, setActive] = useState(1);
  const [mode, setMode] = useState<"fragments" | "words">("fragments");
  const [online, setOnline] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const holdUntil = useRef(0);
  const cloudRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [prog, setProg] = useState({ t: 0, d: 0 });
  const [vp, setVp] = useState(0);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/church-lesson/stats?key=" + encodeURIComponent(presenterKey), { cache: "no-store" });
      if (!res.ok) throw new Error();
      const j: Stats = await res.json();
      setStats(j); setOnline(true);
      if (Date.now() > holdUntil.current) setActive(j.activePrompt);
    } catch { setOnline(false); }
  }, [presenterKey]);

  useEffect(() => {
    load();
    const t = setInterval(load, 2500);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    const on = () => setVp((v) => v + 1);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  async function postState(prompt: number, audioPlaying: boolean) {
    try {
      await fetch("/api/church-lesson/state", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: presenterKey, activePrompt: prompt, audioPlaying }) });
    } catch { setOnline(false); }
  }

  function stopAudio() {
    const a = audioRef.current;
    if (a) { a.pause(); try { a.currentTime = 0; } catch {} }
    setPlaying(false); setProg({ t: 0, d: 0 });
  }

  async function setPrompt(n: number) {
    const v = Math.min(PROMPT_COUNT, Math.max(1, n));
    stopAudio();
    setActive(v); holdUntil.current = Date.now() + 4000;
    await postState(v, false);
  }

  async function togglePlay() {
    const a = audioRef.current;
    if (!a) return;
    if (playing) { a.pause(); setPlaying(false); holdUntil.current = Date.now() + 4000; await postState(active, false); return; }
    try { await a.play(); setPlaying(true); holdUntil.current = Date.now() + 4000; await postState(active, true); } catch { setPlaying(false); }
  }

  async function onEnded() {
    setPlaying(false);
    const a = audioRef.current; if (a) { try { a.currentTime = 0; } catch {} }
    setProg((p) => ({ t: 0, d: p.d }));
    await postState(active, false);
  }

  async function reset() {
    if (!confirm) { setConfirm(true); setTimeout(() => setConfirm(false), 4000); return; }
    setConfirm(false);
    await fetch("/api/church-lesson/reset", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: presenterKey }) }).catch(() => {});
    stopAudio(); setActive(1); holdUntil.current = Date.now() + 4000;
    load();
  }

  const promptFrags = useMemo(() => stats.fragments.filter((f) => (f.prompt_index || 1) === active), [stats.fragments, active]);

  const grouped = useMemo(() => {
    const m = new Map<string, { text: string; n: number; hero: string | null }>();
    for (const f of promptFrags) {
      const k = f.fragment.toLowerCase().replace(/[^a-z0-9' ]/g, "").replace(/\s+/g, " ").trim();
      const g = m.get(k);
      if (g) g.n++; else m.set(k, { text: f.fragment, n: 1, hero: f.hero_id });
    }
    return [...m.values()];
  }, [promptFrags]);

  const words = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of promptFrags) for (const w of f.fragment.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z' ]/g, " ").split(/\s+/)) {
      const t = w.replace(/^'+|'+$/g, "");
      if (t.length < 3 || STOP.has(t)) continue;
      m.set(t, (m.get(t) || 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 80);
  }, [promptFrags]);
  const wMax = Math.max(1, ...words.map((w) => w[1]));
  const showCloud = true;

  // Auto-fit: find the largest base font size at which the whole cloud still fits its free area.
  useLayoutEffect(() => {
    const el = cloudRef.current;
    if (!el || !showCloud) return;
    let lo = 11, hi = 84;
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      el.style.setProperty("--fs", mid + "px");
      if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) hi = mid; else lo = mid;
    }
    el.style.setProperty("--fs", lo + "px");
  }, [grouped, words, mode, showCloud, vp, active]);

  const prompt = PROMPTS[active - 1] || PROMPTS[0];
  const hero = HEROES[active - 1] || HEROES[0];
  const left = Math.max(0, Math.ceil(prog.d - prog.t));

  const cloud = (
    <div ref={cloudRef} className={s.pvCloud} data-testid="fragment-cloud" data-count={promptFrags.length}>
      {promptFrags.length === 0 ? <p className={s.pvEmpty}>Answers appear here</p> : mode === "fragments" ? (
        grouped.map((g, i) => (
          <span key={g.text + i} className={s.pvChip} style={{ fontSize: "calc(var(--fs, 28px) * " + (1 + Math.min(3, g.n - 1) * 0.28) + ")", borderColor: heroColor(g.hero), transform: "rotate(" + ((i % 3) - 1) * 0.6 + "deg)" }}>
            {g.text}{g.n > 1 && <span className={s.chipCount}>×{g.n}</span>}
          </span>
        ))
      ) : (
        words.map(([w, n], i) => (
          <span key={w} className={s.word} style={{ fontSize: "calc(var(--fs, 28px) * " + (0.8 + (n / wMax) * 1.6) + ")", color: WORD_COLORS[i % WORD_COLORS.length] }}>{w}</span>
        ))
      )}
    </div>
  );

  return (
    <div className={s.pvShell}>
      <link rel="stylesheet" href={FONTS} precedence="default" />
      <audio ref={audioRef} src={hero.uchtdorf.clip} preload="auto" onEnded={onEnded} onTimeUpdate={(e) => setProg({ t: e.currentTarget.currentTime, d: e.currentTarget.duration || 0 })} onLoadedMetadata={(e) => setProg({ t: 0, d: e.currentTarget.duration || 0 })} data-testid="p-audio" />
      <div className={s.pvEyebrow} data-testid="p-eyebrow">Section {active} of {PROMPT_COUNT} · {hero.name}</div>
      <h1 className={s.pvQuestion} data-testid="p-question">{prompt.q}</h1>
      <div className={s.pvStage}>{cloud}</div>

      <div className={s.pvDock}>
        <div className={s.pvRow} data-testid="p-numbers">
          {PROMPTS.map((q) => (
            <button key={q.n} type="button" className={s.pvBtn + (q.n === active ? " " + s.pvOn : "")} onClick={() => setPrompt(q.n)} aria-label={"Prompt " + q.n}>{q.n}</button>
          ))}
        </div>
        <span className={s.pvSep} />
        <div className={s.pvRow}>
          <span data-testid="p-prevnext" className={s.pvRow} style={{ gap: 6 }}>
            <button type="button" className={s.pvBtn} onClick={() => setPrompt(active - 1)} disabled={active <= 1} aria-label="Previous prompt">← Prev</button>
            <button type="button" className={s.pvBtn} onClick={() => setPrompt(active + 1)} disabled={active >= PROMPT_COUNT} aria-label="Next prompt">Next →</button>
          </span>
          <span className={s.pvSep} />
          <button type="button" className={s.pvBtn + " " + s.pvPlay + (playing ? " " + s.pvPlayOn : "")} onClick={togglePlay} data-testid="p-play" aria-label={playing ? "Pause Uchtdorf clip" : "Play Uchtdorf clip"}>
            {playing ? "⏸ Pause · " + left + "s" : "▶ Play Uchtdorf"}
            <span className={s.pvProg} style={{ width: (prog.d ? (prog.t / prog.d) * 100 : 0) + "%" }} />
          </button>
          {<><span className={s.pvSep} />
            <button type="button" className={s.pvBtn + (mode === "fragments" ? " " + s.pvOn : "")} onClick={() => setMode("fragments")}>Fragments</button>
            <button type="button" className={s.pvBtn + (mode === "words" ? " " + s.pvOn : "")} onClick={() => setMode("words")}>Key words</button></>}
          <span className={s.pvSep} />
          <span className={s.pvMeta}>{promptFrags.length} answers{!online ? " · reconnecting…" : ""}</span>
        </div>
      </div>
      <button type="button" className={s.pvRs + (confirm ? " " + s.pvRsOn : "")} onClick={reset} aria-label="Reset session" data-testid="rs">{confirm ? "RS?" : "RS"}</button>
    </div>
  );
}
