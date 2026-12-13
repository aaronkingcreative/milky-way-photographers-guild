"use client";

import { useEffect, useRef, useState } from "react";
import { CLOSING_QUOTE, CLOSING_STAGE, HEROES, LESSON_SLUG, PROMPTS, PROMPT_COUNT, clampStage } from "@/lib/church-lesson";
import { Hex } from "./icons";
import { ShareButton } from "./share";
import s from "./lesson.module.css";

const MAX = 70;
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
// "\n" in a line forces a break: each part is its own balanced block, and a final short sentence stays whole.
const renderLine = (line: string) => {
  const parts = line.split("\n");
  if (parts.length === 1) return glue(line);
  return parts.map((p, i) => <span key={i} className={s.lineBlock}>{i === parts.length - 1 && p.split(" ").length <= 6 ? p.split(" ").join("\u00A0") : i < parts.length - 1 ? p : glue(p)}</span>);
};

export function VisitorClient() {
  const [ready, setReady] = useState(false);
  const [viewId, setViewId] = useState<string>(HEROES[0].id);
  const [active, setActive] = useState(1);
  const [audioPlaying, setAudioPlaying] = useState(false);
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
  // v5.5: after Closing, participants can revisit the 6 sections while the presenter stays on Closing.
  const [revisit, setRevisit] = useState(false);
  const prevAudioFlag = useRef(false);
  const shelfRef = useRef<HTMLDivElement>(null);
  const prevActive = useRef<number | null>(null);
  const prevAudio = useRef(false);
  const dragY = useRef<number | null>(null);
  const sashStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  useEffect(() => {
    try {
      const a = sessionStorage.getItem(ANS_KEY);
      if (a) setAnswers(JSON.parse(a));
    } catch {}
    setReady(true);
  }, []);

  // Poll the teacher's live section and audio flag: a tiny GET every 1.8s, no websocket.
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const res = await fetch("/api/church-lesson/state?slug=" + LESSON_SLUG, { cache: "no-store" });
        if (!res.ok) return;
        const j = await res.json();
        if (stop) return;
        if (typeof j.activePrompt === "number") setActive(clampStage(j.activePrompt));
        setAudioPlaying(j.audioPlaying === true);
        if (j.audioPlaying === true && !prevAudioFlag.current) setRevisit(false);
        prevAudioFlag.current = j.audioPlaying === true;
      } catch {}
    };
    tick();
    const t = setInterval(tick, 1800);
    const vis = () => { if (document.visibilityState === "visible") tick(); };
    document.addEventListener("visibilitychange", vis);
    return () => { stop = true; clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, []);

  const liveId = HEROES[Math.min(active, PROMPT_COUNT) - 1].id;

  // New section from the teacher: every phone snaps to that hero; the shelf stays down but pulses with a "New" tag.
  useEffect(() => {
    if (prevActive.current !== active) {
      setRevisit(false);
      if (active <= PROMPT_COUNT) setViewId(HEROES[active - 1].id);
      else setViewId(HEROES[PROMPT_COUNT - 1].id);
      if (prevActive.current !== null) {
        setReopen(false); setText(""); setErr(""); setFresh(true); setPulse(true); setOpen(false);
        const t = setTimeout(() => setPulse(false), 3500);
        prevActive.current = active;
        return () => clearTimeout(t);
      }
    }
    prevActive.current = active;
  }, [active]);

  // Audio from the presenter: jump to the live hero while it plays; when it stops, invite answers.
  useEffect(() => {
    if (audioPlaying) { if (active <= PROMPT_COUNT) setViewId(HEROES[active - 1].id); setOpen(false); window.scrollTo({ top: 0 }); }
    else if (prevAudio.current) {
      setPulse(true);
      const t = setTimeout(() => setPulse(false), 3500);
      prevAudio.current = false;
      return () => clearTimeout(t);
    }
    prevAudio.current = audioPlaying;
  }, [audioPlaying, active]);

  useEffect(() => {
    const el = shelfRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setShelfH(Math.ceil(el.getBoundingClientRect().height)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ready]);

  // One-time swipe hint when the lesson screen appears: the sash rolls once, an arrow pulses, then it settles.
  useEffect(() => {
    if (!ready) return;
    setHint(true);
    const t = setTimeout(() => setHint(false), 2700);
    return () => clearTimeout(t);
  }, [ready]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const fragment = text.replace(/\s+/g, " ").trim();
    if (!fragment) { setErr("Type a few words first."); return; }
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/church-lesson/fragment", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: LESSON_SLUG, heroId: liveId, promptIndex: active, fragment }) });
      if (!res.ok) throw new Error();
      const next = { ...answers, [active]: (answers[active] || 0) + 1 };
      setAnswers(next);
      try { sessionStorage.setItem(ANS_KEY, JSON.stringify(next)); } catch {}
      setText(""); setReopen(false); setFresh(false);
    } catch {
      setErr("That didn’t send. Tap Send again.");
    } finally { setBusy(false); }
  }

  const prompt = PROMPTS[active - 1];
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

  // v5.4: Closing stage. No sash, no answer shelf; the closing passage lights up while the presenter plays it.
  if (active === CLOSING_STAGE && !revisit) {
    return (
      <div className={s.shell}>
        {FontLink}
        <div className={s.clPhone} data-testid="closing-phone">
          <p className={s.clEye}>Closing · Christ-Centered Unity</p>
          <h1 className={s.clHead}>President Uchtdorf’s Testimony</h1>
          <div className={s.tie + " " + s.clBox + (audioPlaying ? " " + s.listen : "")} data-testid="tie" data-listening={audioPlaying ? "1" : "0"}>
            {audioPlaying && <span className={s.listenTag} data-testid="listening"><span className={s.wave} aria-hidden="true"><i /><i /><i /><i /></span>Listening to President Uchtdorf</span>}
            <span className={s.pill} data-testid="pill">Uchtdorf · Closing testimony</span>
            <div className={s.line + " " + s.clQuote} data-testid="closing-quote">
              {CLOSING_QUOTE.split("\n").map((para, i) => <p key={i} className={s.clPara}>{(() => { const w = para.split(" "); const k = Math.min(5, Math.floor(w.length / 2)); return k >= 3 ? w.slice(0, -k).join(" ") + " " + w.slice(-k).join("\u00A0") : para; })()}</p>)}
            </div>
          </div>
          <div className={s.clActions}>
            <button type="button" className={s.clRevisit} onClick={() => { setRevisit(true); setViewId(HEROES[PROMPT_COUNT - 1].id); window.scrollTo({ top: 0 }); }} data-testid="revisit">Revisit the lesson</button>
            <ShareButton />
          </div>
        </div>
      </div>
    );
  }

  const n = HEROES.length;
  const idx = Math.max(0, HEROES.findIndex((h) => h.id === viewId));
  const view = HEROES[idx];
  const step = (d: number) => setViewId(HEROES[(idx + d + n) % n].id);
  const listening = audioPlaying && view.id === liveId;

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
      <div className={s.topBar}>
        {active === CLOSING_STAGE && revisit && <button type="button" className={s.shareBtn} onClick={() => { setRevisit(false); window.scrollTo({ top: 0 }); }} data-testid="back-closing">← Back to closing</button>}
        <ShareButton />
      </div>
      <div className={s.scroll} style={{ paddingBottom: (active === CLOSING_STAGE ? 24 : shelfH + 28) }}>
        <div className={s.top}>
          <div className={s.sash} data-testid="sash" role="group" aria-label="Heroes" onPointerDown={onSashDown} onPointerUp={onSashUp} onPointerCancel={() => { sashStart.current = null; }}>
            <div className={s.sashInner + (hint ? " " + s.nudge : "")}>
            {HEROES.map((h, i) => {
              let rel = ((i - idx) % n + n) % n; if (rel > n / 2) rel -= n;
              const r = Math.max(-3, Math.min(3, rel));
              const visible = Math.abs(r) <= 1;
              const k = Math.max(0, Math.min(4, r + 2));
              return (
                <button key={h.id} type="button" className={s.sashItem} data-testid={"sash-" + h.id} data-rel={r} aria-label={h.name + (h.id === liveId ? " (live section)" : "")} tabIndex={r === 0 ? -1 : 0}
                  style={{ transform: "translate(" + POS_X[k] + "px," + POS_Y[k] + "px) scale(" + POS_SCALE[k] + ")", opacity: visible ? POS_OPACITY[k] : 0, zIndex: 10 - Math.abs(r), pointerEvents: visible ? "auto" : "none" }}
                  onClick={() => { if (swiped.current) { swiped.current = false; return; } if (r !== 0) setViewId(h.id); }}>
                  <Hex color={h.color} icon={h.icon} size={96} chosen={h.id === liveId} />
                </button>
              );
            })}
            </div>
            {hint && (
              <svg className={s.hintArrow} width="26" height="40" viewBox="0 0 26 40" fill="none" stroke="#fff8ec" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 4L5 36" /><path d="M21 4v9M21 4h-9" /><path d="M5 36v-9M5 36h9" />
              </svg>
            )}
          </div>
          <div key={view.id} className={s.who}>
            <h1 className={s.wName} data-testid="who-name">{view.name}</h1>
            <p className={s.wEye}>Exemplifies{"\u00A0"}Uchtdorf’s message{"\u00A0"}by</p>
            <p className={s.wTake} data-testid="who-take" style={{ borderColor: view.color }}>{view.takeaway}</p>
          </div>
        </div>

        <div key={view.id} className={s.lesson} data-testid="lesson">
          <div className={s.mark} aria-hidden="true">“</div>
          {view.quotes.map((q, i) => (
            <p key={q.ref} className={s.quote + (i > 0 ? " " + s.quote2 : "")}>
              {renderLine("“" + q.text + "”")}
              <span className={s.ref}>{q.about ? "About " + view.name + " · " : ""}{q.ref}</span>
            </p>
          ))}
          <div className={s.divider} />
          <div className={s.tie + (listening ? " " + s.listen : "")} data-testid="tie" data-listening={listening ? "1" : "0"}>
            {listening && <span className={s.listenTag} data-testid="listening"><span className={s.wave} aria-hidden="true"><i /><i /><i /><i /></span>Listening to President Uchtdorf</span>}
            <span className={s.pill} data-testid="pill">Uchtdorf · {view.uchtdorf.section}</span>
            <p className={s.line} data-testid="line">{renderLine(view.uchtdorf.line)}</p>
          </div>
        </div>
      </div>

      {active !== CLOSING_STAGE && (      <div ref={shelfRef} className={s.shelf + (open ? "" : " " + s.shelfSlim) + (pulse ? " " + s.shelfPulse : "")} data-testid="shelf" data-open={open ? "1" : "0"}>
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
      )}
    </div>
  );
}
