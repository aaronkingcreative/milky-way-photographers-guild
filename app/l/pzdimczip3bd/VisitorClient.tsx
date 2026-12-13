"use client";

import { useEffect, useState } from "react";
import { HEROES, LESSON_SLUG, type Hero } from "@/lib/church-lesson";
import { HeroIcon } from "./icons";
import s from "./lesson.module.css";

const MAX = 70;
const STORE = "cl-hero-" + LESSON_SLUG;

export function VisitorClient() {
  const [hero, setHero] = useState<Hero | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    try {
      const id = sessionStorage.getItem(STORE);
      const h = HEROES.find((x) => x.id === id);
      if (h) setHero(h);
    } catch {}
  }, []);

  async function pick(h: Hero) {
    setHero(h); setDone(false); setErr("");
    try { sessionStorage.setItem(STORE, h.id); } catch {}
    window.scrollTo({ top: 0 });
    fetch("/api/church-lesson/pick", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: LESSON_SLUG, heroId: h.id }) }).catch(() => {});
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const fragment = text.replace(/\s+/g, " ").trim();
    if (!fragment) { setErr("Type a few words first."); return; }
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/church-lesson/fragment", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug: LESSON_SLUG, heroId: hero?.id, fragment }) });
      if (!res.ok) throw new Error();
      setText(""); setDone(true);
    } catch {
      setErr("That didn’t send. Check your connection and tap again.");
    } finally { setBusy(false); }
  }

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <div className={s.shell}>
      <div className={s.wrap}>
        <p className={s.kicker}>Christ-Centered Unity</p>
        {!hero && (
          <>
            <h1 className={s.title}>Pick a Book of Mormon hero</h1>
            <p className={s.sub}>No name needed. Tap whoever you’d want beside you today.</p>
            <div className={s.grid}>
              {HEROES.map((h) => (
                <button key={h.id} type="button" className={s.heroCard} onClick={() => pick(h)}>
                  <span className={s.iconBadge} style={{ background: h.color }}><HeroIcon name={h.icon} /></span>
                  <span className={s.heroName}>{h.name}</span>
                  <span className={s.heroRole}>{h.role}</span>
                </button>
              ))}
            </div>
          </>
        )}
        {hero && done && (
          <div className={s.panel + " " + s.done}>
            <span className={s.check}><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
            <h1 className={s.title}>You’re in</h1>
            <p className={s.sub} style={{ marginBottom: 6 }}>Watch the screen up front. Keep this page open.</p>
            <button type="button" className={s.link} onClick={() => setDone(false)}>Add another answer</button>
          </div>
        )}
        {hero && !done && (
          <>
            <div className={s.panel}>
              <div className={s.heroHead}>
                <span className={s.iconBadge} style={{ background: hero.color }}><HeroIcon name={hero.icon} /></span>
                <div>
                  <div className={s.heroName} style={{ fontSize: 22 }}>{hero.name}</div>
                  <div className={s.heroRole}>{hero.role}</div>
                </div>
              </div>
              {hero.quotes.map((q) => (
                <blockquote key={q.ref} className={s.quote} style={{ borderColor: hero.color }}>
                  “{q.text}”
                  <span className={s.ref}>{q.about ? "About " + hero.name + " · " : ""}{q.ref}</span>
                </blockquote>
              ))}
              <p className={s.tie}>{hero.tieIn}</p>
            </div>
            <form onSubmit={submit}>
              <h2 className={s.prompt}>What almost connected, but didn’t?</h2>
              <p className={s.helper}>3–6 words. Anonymous.</p>
              <input className={s.input} value={text} maxLength={MAX} onChange={(e) => setText(e.target.value)} placeholder="e.g. almost waved at church" aria-label="Your answer" enterKeyHint="send" autoComplete="off" />
              <div className={s.meta}><span>{words > 6 ? "Shorter is great, but it’s fine" : words ? words + (words === 1 ? " word" : " words") : ""}</span><span>{text.length}/{MAX}</span></div>
              {err && <p className={s.error}>{err}</p>}
              <button className={s.btn} type="submit" disabled={busy || !text.trim()}>{busy ? "Sending…" : "Send"}</button>
            </form>
            <button type="button" className={s.link} onClick={() => { setHero(null); try { sessionStorage.removeItem(STORE); } catch {} }}>Pick a different hero</button>
          </>
        )}
      </div>
    </div>
  );
}
