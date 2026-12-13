"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CLOSING_CLIP, CLOSING_END_LINE, CLOSING_STAGE, HEROES, PROMPTS, PROMPT_COUNT } from "@/lib/church-lesson";
import { Hex, QrSvg } from "../icons";
import s from "../lesson.module.css";

type Frag = { id: string; hero_id: string | null; fragment: string; prompt_index: number; created_at: string };
type Stats = { counts: Record<string, number>; totalPicks: number; fragments: Frag[]; activePrompt: number; audioPlaying?: boolean };

const FONTS = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Nunito:wght@600;700;800;900&display=swap";
const STOP = new Set("a an the and or but of to in on at for with by from up down out over into as is was were be been am are it its i me my we our us you your he she they them their his her this that these those not no so too very just almost didn't didnt dont don't did do does had has have will would could should can got get when what who how why there here then than about after before because".split(" "));
const heroColor = (id: string | null) => HEROES.find((h) => h.id === id)?.color || "#fff8ec";
// Removal matching, identical to /api/church-lesson/remove.
const fragKey = (t: string) => t.toLowerCase().replace(/[^a-z0-9' ]/g, "").replace(/\s+/g, " ").trim();
const wordsOf = (t: string) => t.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z' ]/g, " ").split(/\s+/).map((w) => w.replace(/^'+|'+$/g, "")).filter(Boolean);
type Removal = { prompt: number; mode: "fragment" | "word"; value: string };
const isRemoved = (f: Frag, list: Removal[]) => list.some((h) => h.prompt === (f.prompt_index || 1) && (h.mode === "word" ? wordsOf(f.fragment).includes(h.value) : fragKey(f.fragment) === fragKey(h.value)));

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
  const [qr, setQr] = useState(false);
  const [fs, setFs] = useState(false);
  const [done, setDone] = useState(false);
  const [toast, setToast] = useState("");
  // v5.3: tap an answer once to arm it, tap it again to remove it.
  const [armed, setArmed] = useState<string | null>(null);
  const [popping, setPopping] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Removal[]>([]);
  const armTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // v5.2: each freshly selected section opens on the Clip Stage (hero + big play circle) until the clip ends or Aaron taps "Show question".
  const [revealed, setRevealed] = useState(false);
  const [closingDone, setClosingDone] = useState(false);
  const statsRef = useRef<Stats>(stats);
  statsRef.current = stats;
  const stageFor = (n: number) => statsRef.current.fragments.some((f) => (f.prompt_index || 1) === n);
  const firstLoad = useRef(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/church-lesson/stats?key=" + encodeURIComponent(presenterKey), { cache: "no-store" });
      if (!res.ok) throw new Error();
      const j: Stats = await res.json();
      setStats(j); setOnline(true);
      if (firstLoad.current) { firstLoad.current = false; if (j.fragments.some((f) => (f.prompt_index || 1) === j.activePrompt)) setRevealed(true); }
      if (Date.now() > holdUntil.current) setActive((cur) => { if (j.activePrompt !== cur) setRevealed(j.fragments.some((f) => (f.prompt_index || 1) === j.activePrompt)); return j.activePrompt; });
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
    const v = Math.min(CLOSING_STAGE, Math.max(1, n));
    disarm();
    stopAudio();
    if (v !== active) { setRevealed(v <= PROMPT_COUNT && stageFor(v)); setClosingDone(false); }
    setActive(v); holdUntil.current = Date.now() + 4000;
    await postState(v, false);
  }

  // v5.5: restart the current clip from the beginning and keep it playing (phones stay in listening mode).
  async function restartClip() {
    const a = audioRef.current;
    if (!a) return;
    try { a.currentTime = 0; } catch {}
    setProg((pr) => ({ t: 0, d: pr.d }));
    if (closing) setClosingDone(false);
    try { await a.play(); setPlaying(true); holdUntil.current = Date.now() + 4000; await postState(active, true); } catch { setPlaying(false); }
  }

  async function togglePlay() {
    const a = audioRef.current;
    if (!a) return;
    if (playing) { a.pause(); setPlaying(false); holdUntil.current = Date.now() + 4000; await postState(active, false); return; }
    if (a.ended || (a.duration && a.currentTime >= a.duration - 0.05)) { try { a.currentTime = 0; } catch {} }
    if (closing) setClosingDone(false);
    try { await a.play(); setPlaying(true); holdUntil.current = Date.now() + 4000; await postState(active, true); } catch { setPlaying(false); }
  }

  async function onEnded() {
    setPlaying(false);
    if (active === CLOSING_STAGE) setClosingDone(true); else setRevealed(true);
    const a = audioRef.current; if (a) { try { a.currentTime = 0; } catch {} }
    setProg((p) => ({ t: 0, d: p.d }));
    await postState(active, false);
  }

  function showToast(msg: string, ms: number) { setToast(msg); setTimeout(() => setToast((t) => (t === msg ? "" : t)), ms); }

  async function reset() {
    if (done) return;
    if (!confirm) { setConfirm(true); setTimeout(() => setConfirm(false), 4000); return; }
    setConfirm(false);
    let ok = true;
    try {
      const res = await fetch("/api/church-lesson/reset", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: presenterKey }) });
      ok = res.ok;
    } catch { ok = false; }
    stopAudio(); setActive(1); setRevealed(false); setClosingDone(false); holdUntil.current = Date.now() + 4000;
    load();
    setDone(true); setTimeout(() => setDone(false), 2500);
    showToast(ok ? "Session reset ✓" : "Reset didn’t go through. Tap RS again.", 2500);
  }

  // Fullscreen (with the Safari / iPadOS webkit fallback). Older iPad Safari can't, so point to Add to Home Screen.
  useEffect(() => {
    const on = () => { const d = document as any; setFs(!!(d.fullscreenElement || d.webkitFullscreenElement)); };
    document.addEventListener("fullscreenchange", on); document.addEventListener("webkitfullscreenchange", on);
    return () => { document.removeEventListener("fullscreenchange", on); document.removeEventListener("webkitfullscreenchange", on); };
  }, []);

  useEffect(() => {
    if (!qr) return;
    const on = (e: KeyboardEvent) => { if (e.key === "Escape") setQr(false); };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [qr]);

  async function toggleFs() {
    const d = document as any; const el = document.documentElement as any;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) {
        if (d.exitFullscreen) await d.exitFullscreen(); else if (d.webkitExitFullscreen) d.webkitExitFullscreen();
        return;
      }
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else { showToast("Tip: Share → Add to Home Screen for full screen", 3000); return; }
      setTimeout(() => { if (!(d.fullscreenElement || d.webkitFullscreenElement)) showToast("Tip: Share → Add to Home Screen for full screen", 3000); }, 700);
    } catch { showToast("Tip: Share → Add to Home Screen for full screen", 3000); }
  }

  // Drop optimistic removals once the server no longer returns those answers.
  useEffect(() => {
    setHidden((h) => { const next = h.filter((x) => stats.fragments.some((f) => isRemoved(f, [x]))); return next.length === h.length ? h : next; });
  }, [stats.fragments]);

  function disarm() { if (armTimer.current) clearTimeout(armTimer.current); setArmed(null); }

  function tapItem(e: React.MouseEvent, key: string, mode: "fragment" | "word", value: string) {
    e.stopPropagation();
    if (popping) return;
    if (armed !== key) {
      if (armTimer.current) clearTimeout(armTimer.current);
      setArmed(key);
      armTimer.current = setTimeout(() => setArmed((a) => (a === key ? null : a)), 3000);
      return;
    }
    disarm();
    const rm: Removal = { prompt: active, mode, value };
    setPopping(key);
    setTimeout(async () => {
      setHidden((h) => [...h, rm]); setPopping(null);
      let ok = true;
      try {
        const res = await fetch("/api/church-lesson/remove", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: presenterKey, promptIndex: rm.prompt, mode, value }) });
        ok = res.ok;
      } catch { ok = false; }
      if (!ok) { setHidden((h) => h.filter((x) => x !== rm)); showToast("Couldn’t remove that answer. Try again.", 2500); }
      else load();
    }, 260);
  }

  const promptFrags = useMemo(() => stats.fragments.filter((f) => (f.prompt_index || 1) === active && !isRemoved(f, hidden)), [stats.fragments, active, hidden]);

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
  const closing = active === CLOSING_STAGE;
  const hero = HEROES[Math.min(active, PROMPT_COUNT) - 1] || HEROES[0];
  const left = Math.max(0, Math.ceil(prog.d - prog.t));
  const frac = prog.d ? Math.min(1, prog.t / prog.d) : 0;
  const RING = 2 * Math.PI * 70;
  const clipStage = !revealed;

  const clip = (
    <div className={s.csWrap} data-testid="clip-stage">
      <div className={s.csEyebrow}>Section {active} of {PROMPT_COUNT}</div>
      <div className={s.csHero}>
        <Hex color={hero.color} icon={hero.icon} size={72} />
        <div className={s.csHeroText}>
          <div className={s.csName}>{hero.name}</div>
          <div className={s.csTake} style={{ color: hero.color }}>“{hero.takeaway}”</div>
        </div>
      </div>
      <div className={s.csLabel}>President Uchtdorf · {hero.uchtdorf.section}</div>
      <button type="button" className={s.csPlay} onClick={togglePlay} data-testid="cs-play" aria-label={playing ? "Pause Uchtdorf clip" : "Play Uchtdorf clip"}>
        <svg className={s.csRing} viewBox="0 0 160 160" aria-hidden="true">
          <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(255,248,236,.22)" strokeWidth="6" />
          <circle cx="80" cy="80" r="70" fill="none" stroke="#ffd166" strokeWidth="6" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING * (1 - frac)} transform="rotate(-90 80 80)" style={{ transition: "stroke-dashoffset .25s linear" }} />
        </svg>
        {playing
          ? <svg className={s.csIcon} viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4" fill="#fff8ec" /><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4" fill="#fff8ec" /></svg>
          : <svg className={s.csIcon + " " + s.csTri} viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.55.83l10.3-6.8a1 1 0 0 0 0-1.66L9.55 4.37A1 1 0 0 0 8 5.2z" fill="#fff8ec" /></svg>}
      </button>
      <div className={s.csStatus} data-testid="cs-status">{playing ? "Listening to President Uchtdorf · " + left + "s" : prog.t > 0 ? "Paused · " + left + "s left" : "Tap to play President Uchtdorf"}</div>
      <button type="button" className={s.csRestart} onClick={restartClip} data-testid="cs-restart" aria-label="Restart clip">↺ Restart clip</button>
      <button type="button" className={s.csSkip} onClick={() => setRevealed(true)} data-testid="cs-skip">Show question →</button>
    </div>
  );

  const cloud = (
    <div ref={cloudRef} className={s.pvCloud} data-testid="fragment-cloud" data-count={promptFrags.length} onClick={() => { if (armed) disarm(); }}>
      {promptFrags.length === 0 ? <p className={s.pvEmpty}>Answers appear here</p> : mode === "fragments" ? (
        grouped.map((g, i) => (
          (() => { const key = "f:" + fragKey(g.text); const on = armed === key; return (
          <span key={g.text + i} role="button" data-testid="chip" data-armed={on ? "1" : "0"} onClick={(e) => tapItem(e, key, "fragment", g.text)} className={s.pvChip + " " + s.pvRemovable + (on ? " " + s.pvArmed : "") + (popping === key ? " " + s.pvPop : "")} style={{ fontSize: "calc(var(--fs, 28px) * " + (1 + Math.min(3, g.n - 1) * 0.28) + ")", borderColor: on ? "#ff6f61" : heroColor(g.hero), transform: "rotate(" + (on ? 0 : ((i % 3) - 1) * 0.6) + "deg)" }}>
            {g.text}{g.n > 1 && <span className={s.chipCount}>×{g.n}</span>}
            {on && <span className={s.pvArmHint} aria-hidden="true">×</span>}
          </span>
        ); })()
        ))
      ) : (
        words.map(([w, n], i) => (
          (() => { const key = "w:" + w; const on = armed === key; return (
          <span key={w} role="button" data-testid="chip" data-armed={on ? "1" : "0"} onClick={(e) => tapItem(e, key, "word", w)} className={s.word + " " + s.pvRemovable + (on ? " " + s.pvArmed + " " + s.pvArmedWord : "") + (popping === key ? " " + s.pvPop : "")} style={{ fontSize: "calc(var(--fs, 28px) * " + (0.8 + (n / wMax) * 1.6) + ")", color: on ? "#ff8f82" : WORD_COLORS[i % WORD_COLORS.length] }}>{w}{on && <span className={s.pvArmHint} aria-hidden="true">×</span>}</span>
        ); })()
        ))
      )}
    </div>
  );

  const closingStage = (
    <div className={s.csWrap} data-testid="closing-stage" data-done={closingDone ? "1" : "0"}>
      <div className={s.csEyebrow}>Closing</div>
      {closingDone && !playing ? (<>
        <p className={s.clEnd} data-testid="closing-end">{CLOSING_END_LINE.split("\n").map((l, i) => <span key={i}>{l}</span>)}</p>
        <div className={s.csLabel}>President Uchtdorf · Christ-Centered Unity</div>
      </>) : (<>
        <div className={s.clTitle} data-testid="closing-title">President Uchtdorf’s Testimony</div>
        <div className={s.csLabel}>The end of “Christ-Centered Unity”</div>
      </>)}
      <button type="button" className={s.csPlay} onClick={togglePlay} data-testid="cs-play" aria-label={playing ? "Pause Uchtdorf clip" : "Play Uchtdorf clip"}>
        <svg className={s.csRing} viewBox="0 0 160 160" aria-hidden="true">
          <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(255,248,236,.22)" strokeWidth="6" />
          <circle cx="80" cy="80" r="70" fill="none" stroke="#ffd166" strokeWidth="6" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING * (1 - frac)} transform="rotate(-90 80 80)" style={{ transition: "stroke-dashoffset .25s linear" }} />
        </svg>
        {playing
          ? <svg className={s.csIcon} viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4" fill="#fff8ec" /><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4" fill="#fff8ec" /></svg>
          : <svg className={s.csIcon + " " + s.csTri} viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.55.83l10.3-6.8a1 1 0 0 0 0-1.66L9.55 4.37A1 1 0 0 0 8 5.2z" fill="#fff8ec" /></svg>}
      </button>
      <div className={s.csStatus} data-testid="cs-status">{playing ? "Listening to President Uchtdorf · " + Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0") : prog.t > 0 ? "Paused · " + left + "s left" : closingDone ? "Tap to play it again" : "Tap to play President Uchtdorf’s testimony"}</div>
      <div className={s.csActions}>
        <button type="button" className={s.csRestart} onClick={restartClip} data-testid="cs-restart" aria-label="Restart clip">↺ Restart clip</button>
        <button type="button" className={s.csBack} onClick={() => setPrompt(PROMPT_COUNT)} data-testid="closing-back">← Back to the lesson</button>
      </div>
    </div>
  );

  return (
    <div className={s.pvShell}>
      <link rel="stylesheet" href={FONTS} precedence="default" />
      <audio ref={audioRef} src={closing ? CLOSING_CLIP : hero.uchtdorf.clip} preload="auto" onEnded={onEnded} onTimeUpdate={(e) => setProg({ t: e.currentTarget.currentTime, d: e.currentTarget.duration || 0 })} onLoadedMetadata={(e) => setProg({ t: 0, d: e.currentTarget.duration || 0 })} data-testid="p-audio" />
      {closing ? closingStage : clipStage ? clip : (<>
      <div className={s.pvEyebrow} data-testid="p-eyebrow">Section {active} of {PROMPT_COUNT} · {hero.name}</div>
      <h1 className={s.pvQuestion} data-testid="p-question">{prompt.q}</h1>
      <div className={s.pvStage}>{cloud}</div>
      </>)}

      <div className={s.pvDock}>
        <div className={s.pvRow} data-testid="p-numbers">
          {PROMPTS.map((q) => (
            <button key={q.n} type="button" className={s.pvBtn + (q.n === active ? " " + s.pvOn : "")} onClick={() => setPrompt(q.n)} aria-label={"Prompt " + q.n}>{q.n}</button>
          ))}
          <button type="button" className={s.pvBtn + (closing ? " " + s.pvOn : "")} onClick={() => setPrompt(CLOSING_STAGE)} aria-label="Closing" data-testid="p-closing">✦ Close</button>
        </div>
        <span className={s.pvSep} />
        <div className={s.pvRow}>
          <span data-testid="p-prevnext" className={s.pvRow} style={{ gap: 6 }}>
            <button type="button" className={s.pvBtn} onClick={() => setPrompt(active - 1)} disabled={active <= 1} aria-label="Previous prompt">← Prev</button>
            <button type="button" className={s.pvBtn} onClick={() => setPrompt(active + 1)} disabled={active >= CLOSING_STAGE} aria-label="Next prompt">Next →</button>
          </span>
          <span className={s.pvSep} />
          <button type="button" className={s.pvBtn + " " + s.pvPlay + (playing ? " " + s.pvPlayOn : "")} onClick={togglePlay} data-testid="p-play" aria-label={playing ? "Pause Uchtdorf clip" : "Play Uchtdorf clip"}>
            {playing ? "⏸ Pause · " + left + "s" : "▶ Play Uchtdorf"}
            <span className={s.pvProg} style={{ width: (prog.d ? (prog.t / prog.d) * 100 : 0) + "%" }} />
          </button>
          <button type="button" className={s.pvBtn} onClick={restartClip} data-testid="p-restart" aria-label="Restart clip">↺ Restart</button>
          {!closing && <><span className={s.pvSep} />
            <button type="button" className={s.pvBtn + (mode === "fragments" ? " " + s.pvOn : "")} onClick={() => setMode("fragments")}>Fragments</button>
            <button type="button" className={s.pvBtn + (mode === "words" ? " " + s.pvOn : "")} onClick={() => setMode("words")}>Key words</button></>}
          <span className={s.pvSep} />
          <span className={s.pvMeta}>{closing ? "Closing testimony" : promptFrags.length + " answers"}{!online ? " · reconnecting…" : ""}</span>
          <span className={s.pvSep} />
          <button type="button" className={s.pvBtn + (qr ? " " + s.pvOn : "")} onClick={() => setQr(true)} data-testid="p-qr" aria-label="Show QR code">QR</button>
          <button type="button" className={s.pvBtn} onClick={toggleFs} data-testid="p-fs" aria-label={fs ? "Exit full screen" : "Full screen"}>{fs ? "⛶ Exit" : "⛶ Fullscreen"}</button>
        </div>
      </div>
      <button type="button" className={s.pvRs + (confirm ? " " + s.pvRsOn : "") + (done ? " " + s.pvRsDone : "")} onClick={reset} aria-label="Reset session" data-testid="rs">{done ? "✓" : confirm ? "RS?" : "RS"}</button>
      {toast && <div className={s.pvToast} role="status" data-testid="p-toast">{toast}</div>}
      {qr && (
        <div className={s.pvQrBack} onClick={() => setQr(false)} data-testid="qr-overlay">
          <div className={s.pvQrCard} onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Scan to join">
            <h2 className={s.pvQrHead}>Scan to join</h2>
            <span className={s.pvQrTile}><QrSvg size={380} /></span>
            <div className={s.pvQrUrl}>milkywayphotographersguild.com/l/pzdimczip3bd</div>
            <button type="button" className={s.pvQrClose} onClick={() => setQr(false)} data-testid="qr-close">Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
