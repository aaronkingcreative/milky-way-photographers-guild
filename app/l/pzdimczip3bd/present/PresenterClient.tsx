"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { HEROES } from "@/lib/church-lesson";
import { HeroIcon, QrSvg } from "../icons";
import s from "../lesson.module.css";

type Frag = { id: string; hero_id: string | null; fragment: string; created_at: string };
type Stats = { counts: Record<string, number>; totalPicks: number; fragments: Frag[] };
type Stage = "heroes" | "cloud" | "both";

const VISITOR_URL = "milkywayphotographersguild.com/l/pzdimczip3bd";
const STOP = new Set("a an the and or but of to in on at for with by from up down out over into as is was were be been am are it its i me my we our us you your he she they them their his her this that these those not no so too very just almost didn't didnt dont don't did do does had has have will would could should can got get when what who how why there here then than about after before because".split(" "));
const heroColor = (id: string | null) => HEROES.find((h) => h.id === id)?.color || "#13233a";

export function PresenterClient({ presenterKey }: { presenterKey: string }) {
  const [stats, setStats] = useState<Stats>({ counts: {}, totalPicks: 0, fragments: [] });
  const [stage, setStage] = useState<Stage>("heroes");
  const [mode, setMode] = useState<"fragments" | "words">("fragments");
  const [online, setOnline] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [showQr, setShowQr] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/church-lesson/stats?key=" + encodeURIComponent(presenterKey), { cache: "no-store" });
      if (!res.ok) throw new Error();
      setStats(await res.json()); setOnline(true);
    } catch { setOnline(false); }
  }, [presenterKey]);

  useEffect(() => {
    load();
    const t = setInterval(load, 2500);
    return () => clearInterval(t);
  }, [load]);

  async function reset() {
    if (!confirm) { setConfirm(true); setTimeout(() => setConfirm(false), 5000); return; }
    setConfirm(false);
    await fetch("/api/church-lesson/reset", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: presenterKey }) }).catch(() => {});
    setStage("heroes");
    load();
  }

  const ranked = useMemo(() => HEROES.map((h) => ({ ...h, n: stats.counts[h.id] || 0 })).sort((a, b) => b.n - a.n), [stats.counts]);
  const max = Math.max(1, ...ranked.map((h) => h.n));

  const grouped = useMemo(() => {
    const m = new Map<string, { text: string; n: number; hero: string | null }>();
    for (const f of stats.fragments) {
      const k = f.fragment.toLowerCase().replace(/[^a-z0-9' ]/g, "").replace(/\s+/g, " ").trim();
      const g = m.get(k);
      if (g) g.n++; else m.set(k, { text: f.fragment, n: 1, hero: f.hero_id });
    }
    return [...m.values()];
  }, [stats.fragments]);

  const words = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of stats.fragments) for (const w of f.fragment.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z' ]/g, " ").split(/\s+/)) {
      const t = w.replace(/^'+|'+$/g, "");
      if (t.length < 3 || STOP.has(t)) continue;
      m.set(t, (m.get(t) || 0) + 1);
    }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 60);
  }, [stats.fragments]);
  const wMax = Math.max(1, ...words.map((w) => w[1]));
  const many = grouped.length;
  const baseSize = many > 40 ? 17 : many > 24 ? 20 : many > 12 ? 24 : 28;

  const heroesCard = (
    <div className={s.card}>
      <h2 className={s.cardTitle}>Hero picks</h2>
      {ranked.map((h, i) => (
        <div key={h.id} className={s.barRow}>
          <span className={s.barName}><span className={s.iconBadge} style={{ background: h.color, width: 34, height: 34, borderRadius: 10 }}><HeroIcon name={h.icon} size={20} /></span>{h.name}</span>
          <span className={s.barTrack + (i === 0 && h.n > 0 ? " " + s.top : "")}><span className={s.barFill} style={{ display: "block", width: (h.n / max) * 100 + "%", background: h.color }} /></span>
          <span className={s.barCount}>{h.n}</span>
        </div>
      ))}
    </div>
  );

  const cloudCard = (
    <div className={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <h2 className={s.cardTitle} style={{ margin: 0 }}>What almost connected, but didn’t?</h2>
        <div className={s.tabs}>
          <button type="button" className={s.tab + (mode === "fragments" ? " " + s.tabOn : "")} onClick={() => setMode("fragments")}>Fragment cloud</button>
          <button type="button" className={s.tab + (mode === "words" ? " " + s.tabOn : "")} onClick={() => setMode("words")}>Key words</button>
        </div>
      </div>
      {stats.fragments.length === 0 ? <p className={s.empty}>Answers will appear here as they come in.</p> : mode === "fragments" ? (
        <div className={s.cloud} data-testid="fragment-cloud">
          {grouped.map((g, i) => (
            <span key={g.text + i} className={s.chip} style={{ fontSize: baseSize + Math.min(3, g.n - 1) * 6, borderColor: heroColor(g.hero), color: "#13233a", transform: "rotate(" + ((i % 3) - 1) * 0.6 + "deg)" }}>
              {g.text}{g.n > 1 && <span className={s.chipCount}>×{g.n}</span>}
            </span>
          ))}
        </div>
      ) : (
        <div className={s.cloud} style={{ gap: "8px 22px" }}>
          {words.map(([w, n], i) => (
            <span key={w} className={s.word} style={{ fontSize: 18 + (n / wMax) * 46, color: HEROES[i % HEROES.length].color }}>{w}</span>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className={s.pShell}>
      <div className={s.pWrap}>
        <div className={s.pTop}>
          <h1 className={s.pTitle}>Christ-Centered Unity</h1>
          <div className={s.pStats}>
            <span className={s.pill}>{stats.totalPicks} hero picks</span>
            <span className={s.pill}>{stats.fragments.length} answers</span>
            {!online && <span className={s.pill} style={{ color: "#a33b3b" }}>Reconnecting…</span>}
          </div>
          <div className={s.tabs}>
            <button type="button" className={s.tab + (stage === "heroes" ? " " + s.tabOn : "")} onClick={() => setStage("heroes")}>Hero picks</button>
            <button type="button" className={s.tab + " " + (stage === "cloud" ? s.tabOn : s.reveal)} onClick={() => setStage("cloud")}>Reveal word cloud</button>
            <button type="button" className={s.tab + (stage === "both" ? " " + s.tabOn : "")} onClick={() => setStage("both")}>Both</button>
          </div>
        </div>

        {stage === "heroes" && (
          <div className={s.pGrid + (showQr ? "" : " " + s.pGridSolo)}>
            {heroesCard}
            {showQr && (
              <div className={s.card + " " + s.qrBox}>
                <h2 className={s.cardTitle}>Join on your phone</h2>
                <div style={{ display: "flex", justifyContent: "center" }}><QrSvg size={260} /></div>
                <div className={s.qrUrl}>{VISITOR_URL}</div>
              </div>
            )}
          </div>
        )}
        {stage === "cloud" && cloudCard}
        {stage === "both" && <div style={{ display: "grid", gap: 22 }}>{cloudCard}{heroesCard}</div>}

        <div className={s.foot}>
          <span>Updates every few seconds.</span>
          <div className={s.tabs}>
            {stage === "heroes" && <button type="button" className={s.tab} onClick={() => setShowQr((v) => !v)}>{showQr ? "Hide QR" : "Show QR"}</button>}
            <button type="button" className={s.danger + (confirm ? " " + s.dangerOn : "")} onClick={reset}>{confirm ? "Tap again to erase everything" : "Reset session"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
