"use client";

import { useEffect, useRef, useState } from "react";
import { HEROES, LESSON_SLUG, PROMPTS, PROMPT_COUNT } from "@/lib/church-lesson";
import { Hex } from "./icons";
import s from "./lesson.module.css";

const MAX = 70;
const HERO_KEY = "cl-myhero-" + LESSON_SLUG;
const PICK_KEY = "cl-pickid-" + LESSON_SLUG;
const ANS_KEY = "cl-answers-" + LESSON_SLUG;
const FONTS = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Nunito:wght@600;700;800;900&family=Fraunces:ital,opsz,wght@1,9..144,600&display=swap";

// Sash positions around the active hex: previous hero peeks up and to the right, next peeks down and to the left.
const POS_X = [86, 46, 0, -46, -86];
const POS_Y = [-118, -64, 0, 64, 118];
const POS_SCALE = [0.38, 0.58, 1, 0.58, 0.38];
const POS_OPACITY = [0.28, 0.62, 1, 0.62, 0.28];

// Keep the last words of a line together so no quote ends on a short orphan line.
const glue = (t: string) => {
  const w = t.split(" ");
  const n = w.length >= 12 ? 5 : w.length >= 7 ? 4 : 0;
  return n ? w.slice(0, -n).join(" ") + " " + w.slice(-n).join("\u00A0") : t;
};

export function VisitorClient() {
  const [ready, setReady] = useState(false);
  const [myHero, setMyHero] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const [viewId, setViewId] = useState<string>(HEROES[0].id);
  const [active, setActive] = useState(1);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [reopen, setReopen] = useState(false);
  const [open, setOpen] = useState(false);
  const [fresh, setFresh] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [shelfH, setShelfH] = useState(52);
  const [hint, setHint] = useState(false);
  const shelfRef = useRef<HTMLDivElement>(null);
  const prevActive = useRef<number | null>(null);
  const dragY = useRef<number | null>(null);
  const sashStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const pickId = useRef<string | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    try {
      const id = sessionStorage.getItem(HERO_KEY);
      if (id && HEROES.some((h) => h.id === id)) { setMyHero(id); setViewId(id); }
      pickId.current = sessionStorage.getItem(PICK_KEY);
      const a = sessionStorage.getItem(ANS_KEY);
      if (a) setAnswers(JSON.parse(a));
    } catch {}
    setReady(true);
  }, []);

  // Poll the teacher's active prompt: a tiny GET every 2.5s, no websocket.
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

  // New prompt from the teacher: the shelf stays down (never covers reading) but pulses with a "New" tag.
  useEffect(() => {
    if (prevActive.current !== null && prevActive.current !== active) {
      setReopen(false); setText(""); setErr(""); setFresh(true); setPulse(true);
      const t = setTimeout(() => setPulse(false), 3500);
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
  }, [ready, myHero, switching]);

  // One-time swipe hint when the lesson screen appears: the sash rolls once, an arrow pulses, then it settles.
  const lessonShown = ready && !!myHero && !switching;
  useEffect(() => {
    if (!lessonShown) return;
    setHint(true);
    const t = setTimeout(() => setHint(false), 2700);
    return () => clearTimeout(t);
  }, [lessonShown]);

  function savePick(heroId: string) {
    queue.current = queue.current.then(async () => {
      try {
        const res = await fetch("/api/church-lesson/pick", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: LESSON_SLUG, heroId, pickId: pickId.current }) });
        const j = await res.json();
        if (j?.id) { pickId.current = j.id; try { sessionStorage.setItem(PICK_KEY, j.id); } catch {} }
      } catch {}
    });
  }

  function chooseHero(id: string) {
    if (id !== myHero) {
      setMyHero(id);
      try { sessionStorage.setItem(HERO_KEY, id); } catch {}
      savePick(id); // first pick inserts, a later switch updates the same row
    }
    setViewId(id); setSwitching(false); setOpen(false);
    window.scrollTo({ top: 0 });
  }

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
      setText(""); setReopen(false); setFresh(false);
    } catch {
      setErr("That didn’t send. Tap Send again.");
    } finally { setBusy(false); }
  }

  const prompt = PROMPTS[Math.min(PROMPT_COUNT, Math.max(1, active)) - 1];
  const answered = (answers[active] || 0) > 0;
  const showDone = answered && !reopen;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  const onGrabDown = (e: React.PointerEvent) => { dragY.current = e.clientY; };
  const onGrabUp = (e: React.PointerEvent) => {
    const y0 = dragY.current; dragY.current = null;
    if (y0 === null) return;
    const dy = e.clientY - y0;
    const next = dy > 24 ? false : dy < -24 ? true : !open;
    setOpen(next);
    if (next) setFresh(false);
  };

  const FontLink = <link rel="stylesheet" href={FONTS} precedence="default" />;
  if (!ready) return <div className={s.shell}>{FontLink}</div>;

  if (!myHero || switching) {
    return (
      <div className={s.shell}>
        {FontLink}
        <div className={s.center} data-testid="picker">
          <p className={s.eyebrow}>Christ-Centered Unity</p>
          <h1 className={s.big}>Pick your hero</h1>
          <p className={s.subtle}>Who’s representing you today?</p>
          <div className={s.pickGrid}>
            {HEROES.map((h) => (
              <button key={h.id} type="button" className={s.pickBtn} onClick={() => chooseHero(h.id)} aria-label={h.name + (h.id === myHero ? " (selected)" : "")}>
                <Hex color={h.color} icon={h.icon} size={88} chosen={h.id === myHero} />
                <span className={s.pickName}>{h.name}</span>
                <span className={s.pickRole}>{h.role}</span>
              </button>
            ))}
          </div>
          {myHero && <button type="button" className={s.back} onClick={() => setSwitching(false)}>Keep {HEROES.find((h) => h.id === myHero)?.name}</button>}
        </div>
      </div>
    );
  }

  const n = HEROES.length;
  const idx = Math.max(0, HEROES.findIndex((h) => h.id === viewId));
  const view = HEROES[idx];
  const step = (d: number) => setViewId(HEROES[(idx + d + n) % n].id);

  const onSashDown = (e: React.PointerEvent) => { sashStart.current = { x: e.clientX, y: e.clientY }; swiped.current = false; };
  const onSashUp = (e: React.PointerEvent) => {
    const st = sashStart.current; sashStart.current = null;
    if (!st) return;
    // Project the drag onto the sash diagonal (down-left). A deliberate ~35px drag steps exactly one hero.
    const p = (e.clientY - st.y) * 0.87 - (e.clientX - st.x) * 0.5;
    if (Math.abs(p) >= 35) { swiped.current = true; step(p > 0 ? -1 : 1); }
  };

  return (
    <div className={s.shell}>
      {FontLink}
      <div className={s.scroll} style={{ paddingBottom: shelfH + 28 }}>
        <div className={s.top}>
          <div className={s.sash} data-testid="sash" role="group" aria-label="Heroes" onPointerDown={onSashDown} onPointerUp={onSashUp} onPointerCancel={() => { sashStart.current = null; }}>
            <div className={s.sashInner + (hint ? " " + s.nudge : "")}>
            {HEROES.map((h, i) => {
              let rel = ((i - idx) % n + n) % n; if (rel > n / 2) rel -= n;
              const r = Math.max(-3, Math.min(3, rel));
              const visible = Math.abs(r) <= 1;
              const k = Math.max(0, Math.min(4, r + 2));
              return (
                <button key={h.id} type="button" className={s.sashItem} data-testid={"sash-" + h.id} data-rel={r} aria-label={h.name + (h.id === myHero ? " (your hero)" : "")} tabIndex={r === 0 ? -1 : 0}
                  style={{ transform: "translate(" + POS_X[k] + "px," + POS_Y[k] + "px) scale(" + POS_SCALE[k] + ")", opacity: visible ? POS_OPACITY[k] : 0, zIndex: 10 - Math.abs(r), pointerEvents: visible ? "auto" : "none" }}
                  onClick={() => { if (swiped.current) { swiped.current = false; return; } if (r !== 0) setViewId(h.id); }}>
                  <Hex color={h.color} icon={h.icon} size={96} chosen={h.id === myHero && r === 0} />
                </button>
              );
            })}
            </div>
            {hint && (
              <svg className={s.hintArrow} width="26" height="40" viewBox="0 0 26 40" fill="none" stroke="#fff8ec" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 4L5 36" /><path d="M21 4v9M21 4h-9" /><path d="M5 36v-9M5 36h9" />
              </svg>
            )}
            {view.id !== myHero && <button type="button" className={s.makeMine} data-testid="make-mine" onClick={() => chooseHero(view.id)}>Make my hero</button>}
          </div>
          <div key={view.id} className={s.who}>
            <h1 className={s.wName} data-testid="who-name">{view.name}</h1>
            <p className={s.wEye}>Exemplifies Uchtdorf’s<br />message by</p>
            <p className={s.wTake} data-testid="who-take" style={{ borderColor: view.color }}>{view.takeaway}</p>
          </div>
        </div>

        <div key={view.id} className={s.lesson} data-testid="lesson">
          <div className={s.mark} aria-hidden="true">“</div>
          {view.quotes.map((q, i) => (
            <p key={q.ref} className={s.quote + (i > 0 ? " " + s.quote2 : "")}>
              “{glue(q.text)}”
              <span className={s.ref}>{q.about ? "About " + view.name + " · " : ""}{q.ref}</span>
            </p>
          ))}
          <div className={s.divider} />
          <div className={s.tie}>
            <span className={s.pill} data-testid="pill">Uchtdorf · {view.uchtdorf.section}</span>
            <p className={s.line} data-testid="line">{glue(view.uchtdorf.line)}</p>
          </div>
        </div>
      </div>

      <div ref={shelfRef} className={s.shelf + (open ? "" : " " + s.shelfSlim) + (pulse ? " " + s.shelfPulse : "")} data-testid="shelf" data-open={open ? "1" : "0"}>
        <button type="button" className={s.grab + " " + (open ? s.grabOpen : s.grabSlim)} onPointerDown={onGrabDown} onPointerUp={onGrabUp} onPointerCancel={() => { dragY.current = null; }} aria-label={open ? "Tap to lower the answer shelf" : "Tap to open the answer shelf"} data-testid="handle">
          <span className={s.bar} />
          {open
            ? <span className={s.lowerTxt} data-testid="lower">Tap to lower ↓</span>
            : <span className={s.collapsedTxt} data-testid="collapsed">{fresh && !answered ? <span className={s.newTag}>New · </span> : null}Prompt {active} of {PROMPT_COUNT} · {answered ? "Answered ✓ · Tap to add more" : "Tap to answer"} ↑</span>}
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
                  {Array.from({ length: prompt.maxWords }, (_, i) => <i key={i} className={i < words ? "on " + s.on : ""} data-on={i < words ? "1" : "0"} />)}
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
