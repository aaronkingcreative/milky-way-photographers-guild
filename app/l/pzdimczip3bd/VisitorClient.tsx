"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HEROES, LESSON_SLUG, PROMPTS, PROMPT_COUNT } from "@/lib/church-lesson";
import { Hex } from "./icons";
import s from "./lesson.module.css";

const MAX = 70;
const HERO_KEY = "cl-myhero-" + LESSON_SLUG;
const ANS_KEY = "cl-answers-" + LESSON_SLUG;
const FONTS = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Nunito:wght@600;700;800;900&display=swap";

const Chevron = ({ dir }: { dir: "l" | "r" }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={dir === "l" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
  </svg>
);

export function VisitorClient() {
  const [ready, setReady] = useState(false);
  const [myHero, setMyHero] = useState<string | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [active, setActive] = useState(1);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [reopen, setReopen] = useState(false);
  const [open, setOpen] = useState(true);
  const [pulse, setPulse] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [shelfH, setShelfH] = useState(300);
  const shelfRef = useRef<HTMLDivElement>(null);
  const prevActive = useRef<number | null>(null);
  const dragY = useRef<number | null>(null);

  useEffect(() => {
    try {
      const id = sessionStorage.getItem(HERO_KEY);
      if (id && HEROES.some((h) => h.id === id)) { setMyHero(id); setViewId(id); }
      const a = sessionStorage.getItem(ANS_KEY);
      if (a) setAnswers(JSON.parse(a));
    } catch {}
    setReady(true);
  }, []);

  // Poll the teacher's active prompt. Light GET every 2.5s, no websocket.
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch("/api/church-lesson/state?slug=" + LESSON_SLUG, { cache: "no-store" });
        if (!res.ok) return;
        const j = await res.json();
        if (!stop && typeof j.activePrompt === "number") setActive(j.activePrompt);
      } catch {}
    };
    tick();
    const t = setInterval(tick, 2500);
    const vis = () => { if (document.visibilityState === "visible") tick(); };
    document.addEventListener("visibilitychange", vis);
    return () => { stop = true; clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, []);

  useEffect(() => {
    if (prevActive.current !== null && prevActive.current !== active) {
      setReopen(false); setText(""); setErr(""); setOpen(true); setPulse(true);
      const t = setTimeout(() => setPulse(false), 2400);
      prevActive.current = active;
      return () => clearTimeout(t);
    }
    prevActive.current = active;
  }, [active]);

  useEffect(() => {
    const el = shelfRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setShelfH(Math.ceil(el.getBoundingClientRect().height)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ready, myHero]);

  const pickHero = useCallback((id: string) => {
    setMyHero(id); setViewId(id);
    try {
      if (!sessionStorage.getItem(HERO_KEY)) {
        sessionStorage.setItem(HERO_KEY, id);
        fetch("/api/church-lesson/pick", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: LESSON_SLUG, heroId: id }) }).catch(() => {});
      }
    } catch {
      fetch("/api/church-lesson/pick", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: LESSON_SLUG, heroId: id }) }).catch(() => {});
    }
    window.scrollTo({ top: 0 });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const fragment = text.replace(/\s+/g, " ").trim();
    if (!fragment) { setErr("Type a few words first."); return; }
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/church-lesson/fragment", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: LESSON_SLUG, heroId: myHero, promptIndex: active, fragment }) });
      if (!res.ok) throw new Error();
      const next = { ...answers, [active]: (answers[active] || 0) + 1 };
      setAnswers(next);
      try { sessionStorage.setItem(ANS_KEY, JSON.stringify(next)); } catch {}
      setText(""); setReopen(false);
    } catch {
      setErr("That didn’t send. Tap Send again.");
    } finally { setBusy(false); }
  }

  const prompt = PROMPTS[Math.min(PROMPT_COUNT, Math.max(1, active)) - 1];
  const answered = (answers[active] || 0) > 0;
  const showDone = answered && !reopen;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const dotCount = prompt.maxWords;

  const onGrabDown = (e: React.PointerEvent) => { dragY.current = e.clientY; };
  const onGrabUp = (e: React.PointerEvent) => {
    const y0 = dragY.current; dragY.current = null;
    if (y0 === null) return;
    const dy = e.clientY - y0;
    if (dy > 24) setOpen(false); else if (dy < -24) setOpen(true); else setOpen((v) => !v);
  };

  const FontLink = <link rel="stylesheet" href={FONTS} precedence="default" />;

  if (!ready) return <div className={s.shell}>{FontLink}</div>;

  if (!myHero || !viewId) {
    return (
      <div className={s.shell}>
        {FontLink}
        <div className={s.center}>
          <p className={s.eyebrow}>Christ-Centered Unity</p>
          <h1 className={s.big}>Pick your hero</h1>
          <p className={s.subtle}>Who’s representing you today?</p>
          <div className={s.pickGrid}>
            {HEROES.map((h) => (
              <button key={h.id} type="button" className={s.pickBtn} onClick={() => pickHero(h.id)}>
                <Hex color={h.color} icon={h.icon} size={92} />
                <span className={s.pickName}>{h.name}</span>
                <span className={s.pickRole}>{h.role}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const idx = Math.max(0, HEROES.findIndex((h) => h.id === viewId));
  const view = HEROES[idx];
  const go = (d: number) => setViewId(HEROES[(idx + d + HEROES.length) % HEROES.length].id);

  return (
    <div className={s.shell}>
      {FontLink}
      <div className={s.scroll} style={{ paddingBottom: shelfH + 28 }}>
        <div className={s.switcher} role="tablist" aria-label="Heroes">
          <button type="button" className={s.chev} onClick={() => go(-1)} aria-label="Previous hero"><Chevron dir="l" /></button>
          {HEROES.map((h) => (
            <button key={h.id} type="button" role="tab" aria-selected={h.id === viewId} aria-label={h.name + (h.id === myHero ? " (your hero)" : "")} className={s.sw} onClick={() => setViewId(h.id)}>
              <Hex color={h.color} icon={h.icon} size={h.id === viewId ? 38 : 32} ring={h.id === viewId} />
              {h.id === myHero && <i className={s.you} />}
            </button>
          ))}
          <button type="button" className={s.chev} onClick={() => go(1)} aria-label="Next hero"><Chevron dir="r" /></button>
        </div>
        <p className={s.swHint}>Tap any hero · <b>●</b> yours</p>

        <div key={view.id} className={s.lesson} data-testid="lesson">
          <div className={s.mark} aria-hidden="true">“</div>
          <Hex color={view.color} icon={view.icon} size={78} />
          <h1 className={s.hname}>{view.name}</h1>
          <p className={s.hrole}>{view.role}</p>
          {view.quotes.map((q, i) => (
            <p key={q.ref} className={s.quote + (i > 0 ? " " + s.quote2 : "")}>
              “{q.text}”
              <span className={s.ref}>{q.about ? "About " + view.name + " · " : ""}{q.ref}</span>
            </p>
          ))}
          <div className={s.tie}>
            <span className={s.pill} data-testid="pill">Uchtdorf · {view.uchtdorf.section}</span>
            <p className={s.line} data-testid="line">{view.uchtdorf.line}</p>
          </div>
        </div>
      </div>

      <div ref={shelfRef} className={s.shelf + (pulse ? " " + s.shelfPulse : "")} data-testid="shelf" data-open={open ? "1" : "0"}>
        <button type="button" className={s.grab} onPointerDown={onGrabDown} onPointerUp={onGrabUp} onPointerCancel={() => { dragY.current = null; }} aria-label={open ? "Push the answer shelf down" : "Pull the answer shelf up"} data-testid="handle">
          <span className={s.bar} />
          {!open && <span className={s.collapsedTxt}>Prompt {active} of {PROMPT_COUNT} · {answered ? "Answered ✓ · Tap to add more" : "Tap to answer"} ↑</span>}
        </button>
        {open && (
          <>
            <div className={s.sEyebrow}>Prompt {active} of {PROMPT_COUNT}</div>
            <div className={s.sPrompt} data-testid="prompt">{prompt.q}</div>
            {showDone ? (
              <>
                <span className={s.check}><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
                <p className={s.doneTxt}>Answered ✓ You’re in. Watch the screen up front.</p>
                <button type="button" className={s.send + " " + s.ghost} onClick={() => setReopen(true)}>Send another?</button>
              </>
            ) : (
              <form onSubmit={submit} style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}>
                <input className={s.oval} value={text} maxLength={MAX} onChange={(e) => setText(e.target.value)} placeholder="Tap to answer" aria-label={"Your answer, " + prompt.hint} enterKeyHint="send" autoComplete="off" />
                <div className={s.dots} aria-hidden="true">
                  {Array.from({ length: dotCount }, (_, i) => <i key={i} className={i < words ? "on " + s.on : ""} data-on={i < words ? "1" : "0"} />)}
                </div>
                {err && <p className={s.err}>{err}</p>}
                <button className={s.send} type="submit" disabled={busy || !text.trim()}>{busy ? "Sending…" : "Send →"}</button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
