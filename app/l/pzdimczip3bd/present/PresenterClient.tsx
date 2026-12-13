"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HEROES, PROMPTS, PROMPT_COUNT } from "@/lib/church-lesson";
import { Hex, QrSvg } from "../icons";
import s from "../lesson.module.css";

type Frag = { id: string; hero_id: string | null; fragment: string; prompt_index: number; created_at: string };
type Stats = { counts: Record<string, number>; totalPicks: number; fragments: Frag[]; activePrompt: number };
type Stage = "heroes" | "cloud" | "both";

const VISITOR_URL = "milkywayphotographersguild.com/l/pzdimczip3bd";
const FONTS = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Nunito:wght@600;700;800;900&display=swap";
const STOP = new Set("a an the and or but of to in on at for with by from up down out over into as is was were be been am are it its i me my we our us you your he she they them their his her this that these those not no so too very just almost didn't didnt dont don't did do does had has have will would could should can got get when what who how why there here then than about after before because".split(" "));
const heroColor = (id: string | null) => HEROES.find((h) => h.id === id)?.color || "#fff8ec";
const WORD_COLORS = ["#ffd166", "#ff9a8a", "#7be0c3", "#8cc8ff", "#c9b0ff", "#ffb26b", "#c8e87a", "#ff8fb8"];

export function PresenterClient({ presenterKey }: { presenterKey: string }) {
  const [stats, setStats] = useState<Stats>({ counts: {}, totalPicks: 0, fragments: [], activePrompt: 1 });
  const [active, setActive] = useState(1);
  const [stage, setStage] = useState<Stage>("heroes");
  const [mode, setMode] = useState<"fragments" | "words">("fragments");
  const [online, setOnline] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [showQr, setShowQr] = useState(true);
  const holdUntil = useRef(0);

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

  async function setPrompt(n: number) {
    const v = Math.min(PROMPT_COUNT, Math.max(1, n));
    setActive(v); holdUntil.current = Date.now() + 4000;
    try {
      await fetch("/api/church-lesson/state", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: presenterKey, activePrompt: v }) });
    } catch { setOnline(false); }
  }

  async function reset() {
    if (!confirm) { setConfirm(true); setTimeout(() => setConfirm(false), 5000); return; }
    setConfirm(false);
    await fetch("/api/church-lesson/reset", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: presenterKey }) }).catch(() => {});
    setActive(1); holdUntil.current = Date.now() + 4000; setStage("heroes");
    load();
  }

  const ranked = useMemo(() => HEROES.map((h) => ({ ...h, n: stats.counts[h.id] || 0 })).sort((a, b) => b.n - a.n), [stats.counts]);
  const max = Math.max(1, ...ranked.map((h) => h.n));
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
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 60);
  }, [promptFrags]);
  const wMax = Math.max(1, ...words.map((w) => w[1]));
  const many = grouped.length;
  const baseSize = many > 40 ? 17 : many > 24 ? 20 : many > 12 ? 24 : 28;
  const prompt = PROMPTS[active - 1] || PROMPTS[0];

  const heroesCard = (
    <div className={s.glass}>
      <h2 className={s.cardTitle}>Hero picks</h2>
      {ranked.map((h, i) => (
        <div key={h.id} className={s.barRow}>
          <span className={s.barName}><Hex color={h.color} icon={h.icon} size={38} />{h.name}</span>
          <span className={s.barTrack + (i === 0 && h.n > 0 ? " " + s.barTop : "")}><span className={s.barFill} style={{ width: (h.n / max) * 100 + "%", background: h.color }} /></span>
          <span className={s.barCount}>{h.n}</span>
        </div>
      ))}
    </div>
  );

  const cloudCard = (
    <div className={s.glass}>
      <div className={s.row} style={{ justifyContent: "space-between", margin: 0 }}>
        <h2 className={s.cardTitle} style={{ margin: 0 }}>Prompt {active} answers</h2>
        <div className={s.row} style={{ margin: 0 }}>
          <button type="button" className={s.pillBtn + (mode === "fragments" ? " " + s.pillOn : "")} onClick={() => setMode("fragments")}>Fragment cloud</button>
          <button type="button" className={s.pillBtn + (mode === "words" ? " " + s.pillOn : "")} onClick={() => setMode("words")}>Key words</button>
        </div>
      </div>
      {promptFrags.length === 0 ? <p className={s.empty}>Answers will appear here as they come in.</p> : mode === "fragments" ? (
        <div className={s.cloud} data-testid="fragment-cloud">
          {grouped.map((g, i) => (
            <span key={g.text + i} className={s.chip} style={{ fontSize: baseSize + Math.min(3, g.n - 1) * 6, borderColor: heroColor(g.hero), transform: "rotate(" + ((i % 3) - 1) * 0.6 + "deg)" }}>
              {g.text}{g.n > 1 && <span className={s.chipCount}>×{g.n}</span>}
            </span>
          ))}
        </div>
      ) : (
        <div className={s.cloud} style={{ gap: "8px 24px" }}>
          {words.map(([w, n], i) => (
            <span key={w} className={s.word} style={{ fontSize: 20 + (n / wMax) * 50, color: WORD_COLORS[i % WORD_COLORS.length] }}>{w}</span>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className={s.pShell}>
      <link rel="stylesheet" href={FONTS} precedence="default" />
      <div className={s.pWrap}>
        <p className={s.pTitle}>Christ-Centered Unity</p>
        <h1 className={s.pQuestion} data-testid="p-question">{prompt.q}</h1>

        <div className={s.numRow} data-testid="p-numbers">
          {PROMPTS.map((q) => (
            <button key={q.n} type="button" className={s.pillBtn + (q.n === active ? " " + s.pillOn : "")} onClick={() => setPrompt(q.n)} aria-label={"Prompt " + q.n}>{q.n}</button>
          ))}
        </div>
        <div className={s.row} data-testid="p-prevnext" style={{ marginTop: 4 }}>
          <button type="button" className={s.pillBtn} onClick={() => setPrompt(active - 1)} disabled={active <= 1} aria-label="Previous prompt">← Prev</button>
          <button type="button" className={s.pillBtn} onClick={() => setPrompt(active + 1)} disabled={active >= PROMPT_COUNT} aria-label="Next prompt">Next →</button>
        </div>

        <div className={s.row}>
          <span className={s.stat}>{stats.totalPicks} hero picks</span>
          <span className={s.stat}>{promptFrags.length} answers · prompt {active}</span>
          {!online && <span className={s.stat} style={{ color: "#ffb3a8" }}>Reconnecting…</span>}
          <button type="button" className={s.pillBtn + (stage === "heroes" ? " " + s.pillOn : "")} onClick={() => setStage("heroes")}>Hero picks</button>
          <button type="button" className={s.pillBtn + " " + (stage === "cloud" ? s.pillOn : s.pillGo)} onClick={() => setStage("cloud")}>Reveal word cloud</button>
          <button type="button" className={s.pillBtn + (stage === "both" ? " " + s.pillOn : "")} onClick={() => setStage("both")}>Both</button>
        </div>

        {stage === "heroes" && (
          <div className={s.pGrid + (showQr ? "" : " " + s.pGridSolo)}>
            {heroesCard}
            {showQr && (
              <div className={s.glass}>
                <h2 className={s.cardTitle}>Join on your phone</h2>
                <span className={s.qrTile}><QrSvg size={250} /></span>
                <div className={s.qrUrl}>{VISITOR_URL}</div>
              </div>
            )}
          </div>
        )}
        {stage === "cloud" && <div style={{ marginTop: 18 }}>{cloudCard}</div>}
        {stage === "both" && <div style={{ display: "grid", gap: 22, marginTop: 18 }}>{cloudCard}{heroesCard}</div>}

        <div className={s.foot}>
          <span>Phones follow the prompt you pick. Updates every few seconds.</span>
          <div className={s.row} style={{ margin: 0 }}>
            {stage === "heroes" && <button type="button" className={s.pillBtn} onClick={() => setShowQr((v) => !v)}>{showQr ? "Hide QR" : "Show QR"}</button>}
            <button type="button" className={s.pillBtn + " " + (confirm ? s.pillDangerOn : s.pillDanger)} onClick={reset}>{confirm ? "Tap again to erase everything" : "Reset session"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
