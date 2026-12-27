"use client";
import Link from "next/link";
import { useActionState, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { submitIotwVote } from "@/app/actions";
import { formatMountainShort, iotwWeekNumber, iotwWeekLabel, voteLockConfirmation, type IotwEntry } from "@/lib/iotw";
import { Countdown } from "@/components/iotw/Countdown";

const PLACE_NAMES = ["Your favorite", "Your second pick", "Your third pick"];

/** Keep Tab inside a dialog. */
function trapTab(event: React.KeyboardEvent<HTMLElement>, root: HTMLElement | null) {
  if (event.key !== "Tab" || !root) return;
  const items = [...root.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
}

/**
 * Image of the Week ballot. Entries are anonymous: titles and photos only.
 * Tapping a photo opens the full screen viewer. Only the Vote buttons cast a pick.
 * When the ballot is required there is no way out but locking in.
 */
export function IotwVotingModal({ ballot, entries, existingVote, required = false, entryWeek, defaultOpen }: { ballot: any; entries: IotwEntry[]; existingVote: any; required?: boolean; entryWeek?: { label: string; closes: string } | null; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(Boolean(defaultOpen ?? (ballot && entries.length && required)));
  const [voted, setVoted] = useState(Boolean(existingVote));
  const blocking = required && !voted;
  const [viewer, setViewer] = useState<number | null>(null);
  const [picks, setPicks] = useState<(string | null)[]>([existingVote?.first_place_field_report_id || null, existingVote?.second_place_field_report_id || null, existingVote?.third_place_field_report_id || null]);
  const [flash, setFlash] = useState<string | null>(null);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [state, action, pending] = useActionState<any, FormData>(submitIotwVote, {});
  const [doneSeen, setDoneSeen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (state?.ok) { setVoted(true); window.dispatchEvent(new Event("mw:iotw-voted")); } }, [state]);
  useEffect(() => { if (blocking) setOpen(true); }, [blocking]);
  useEffect(() => { const openVote = () => { setDoneSeen(false); setOpen(true); }; window.addEventListener("mw:open-iotw", openVote); return () => window.removeEventListener("mw:open-iotw", openVote); }, []);
  // Rendered into <body>: the sticky header uses backdrop-filter, which turns any position:fixed child into a box the size of the header.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => { if (!open) return; const prev = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = prev; }; }, [open]);
  useEffect(() => { if (open) dialogRef.current?.focus(); }, [open]);
  useEffect(() => { if (!flash) return; const id = setTimeout(() => setFlash(null), 700); return () => clearTimeout(id); }, [flash]);
  const needed = Math.min(3, entries.length);
  const byId = useMemo(() => new Map(entries.map((entry) => [entry.field_report_id, entry])), [entries]);
  const filled = picks.slice(0, needed).filter(Boolean).length;
  const canSubmit = filled === needed;
  const week = iotwWeekNumber(iotwWeekLabel(ballot));

  const vote = useCallback((id: string) => {
    setPicks((current) => {
      if (current.includes(id)) return current;
      const next = [...current];
      const empty = next.findIndex((value, index) => !value && index < needed);
      next[empty >= 0 ? empty : needed - 1] = id;
      return next;
    });
    setFlash(id);
  }, [needed]);
  const unpick = useCallback((id: string) => setPicks((current) => {
    const kept = current.filter((value) => value && value !== id) as string[];
    return [0, 1, 2].map((index) => kept[index] || null);
  }), []);
  function move(index: number, delta: number) {
    setPicks((current) => { const target = index + delta; if (target < 0 || target >= needed) return current; const next = [...current]; [next[index], next[target]] = [next[target], next[index]]; return next; });
  }
  function swap(from: number, to: number) { if (from === to) return; setPicks((current) => { const next = [...current]; [next[from], next[to]] = [next[to], next[from]]; return next; }); }

  if (!ballot || !entries.length) return null;
  const confirmation = state?.ok ? voteLockConfirmation(needed, ballot.voting_closes_at) : "";
  const closeLabel = formatMountainShort(ballot.voting_closes_at);
  const showDone = state?.ok && !doneSeen;
  function closeModal() { if (blocking) return; setOpen(false); setViewer(null); }

  const slot = (index: number) => {
    const id = picks[index];
    const entry = id ? byId.get(id) : null;
    return (
      <div key={index} className={`mw-vote-slot mw-vote-slot-${index + 1} ${entry ? "is-filled" : "is-empty"} ${dragFrom === index ? "is-dragging" : ""}`}
        draggable={Boolean(entry)} onDragStart={() => setDragFrom(index)} onDragEnd={() => setDragFrom(null)}
        onDragOver={(event) => { if (dragFrom != null) event.preventDefault(); }} onDrop={(event) => { event.preventDefault(); if (dragFrom != null) swap(dragFrom, index); setDragFrom(null); }}>
        <span className="mw-vote-rank" aria-hidden="true">#{index + 1}</span>
        {entry ? <>
          <button type="button" className="mw-vote-slot-photo" onClick={() => setViewer(entries.indexOf(entry))} aria-label={`View ${entry.title} full screen`}><img src={entry.image_url || ""} alt="" draggable={false} /></button>
          <div className="mw-vote-slot-bar">
            <div className="mw-vote-slot-text"><small>{PLACE_NAMES[index]}</small><strong>{entry.title}</strong></div>
            <div className="mw-vote-slot-tools">
              <button type="button" className="mw-vote-arrow" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${entry.title} up to #${index}`}>▲</button>
              <button type="button" className="mw-vote-arrow" onClick={() => move(index, 1)} disabled={index >= needed - 1} aria-label={`Move ${entry.title} down to #${index + 2}`}>▼</button>
              <button type="button" className="mw-vote-remove" onClick={() => unpick(entry.field_report_id)} aria-label={`Remove ${entry.title} from #${index + 1}`}>Remove</button>
            </div>
          </div>
        </> : <div className="mw-vote-slot-empty"><span className="mw-vote-slot-ghost" aria-hidden="true">{index + 1}</span><strong>Your #{index + 1} pick</strong><small>Tap Vote on an entry to fill this spot.</small></div>}
      </div>
    );
  };

  const current = viewer != null ? entries[viewer] : null;
  const currentRank = current ? picks.indexOf(current.field_report_id) + 1 : 0;
  const voteLabel = (id: string) => { const rank = picks.indexOf(id) + 1; if (rank) return `✓ Your #${rank}`; return filled >= needed ? `Vote (swap for #${needed})` : "Vote"; };

  return <>
    {open && mounted && createPortal(<div className="mw-iotw-overlay" onKeyDown={(event) => { if (event.key === "Escape" && viewer == null) closeModal(); }}>
      <div className="mw-vote-modal" role="dialog" aria-modal="true" aria-labelledby="mw-vote-title" ref={dialogRef} tabIndex={-1} onKeyDown={(event) => { if (viewer == null) trapTab(event, dialogRef.current); }}>
        {!blocking && <button type="button" className="mw-vote-close" onClick={closeModal} aria-label="Close the ballot">✕</button>}
        {showDone ? <div className="mw-vote-done" role="status" aria-live="polite">
          <span className="mw-vote-done-check" aria-hidden="true">✓</span>
          <h2 id="mw-vote-title">Thank you. Your Top {needed} is locked&nbsp;in.</h2>
          <p>{confirmation}</p>
          <div className="mw-vote-done-picks">{picks.slice(0, needed).map((id, index) => { const entry = id ? byId.get(id) : null; return entry ? <figure key={id}><img src={entry.image_url || ""} alt="" /><figcaption>#{index + 1} {entry.title}</figcaption></figure> : null; })}</div>
          <div className="mw-vote-done-actions"><button type="button" className="mw-btn-primary mw-vote-done-go" onClick={() => { setDoneSeen(true); setOpen(false); }} autoFocus>On to the Guild</button><Link href="/winners" className="mw-btn-secondary mw-vote-done-go" onClick={() => { setDoneSeen(true); setOpen(false); }}>See past winners</Link></div>
        </div> : <>
        <form action={action} className="mw-vote-body">
          <input type="hidden" name="ballot_id" value={ballot.id} />{["first", "second", "third"].map((name, index) => <input key={name} type="hidden" name={name} value={index < needed ? picks[index] || "" : ""} />)}
          <section className="mw-vote-picks" aria-label={`Your Top ${needed}`}>
        <header className="mw-vote-head">
          <div className="mw-vote-head-copy">
            <p className="mw-vote-eyebrow">Image of the Week {week} · Voting is open</p>
            <h2 id="mw-vote-title" className="mw-vote-title">Lock in your Top {needed}</h2>
            <p className="mw-vote-lede">{blocking ? "Lock in your vote to keep exploring the Guild. " : ""}Every entry is anonymous, so you&apos;re judging the photo and not the photographer.</p>
          </div>
          <Countdown to={ballot.voting_closes_at} label="Voting closes in" sub={closeLabel} className="mw-vote-clock" />
        </header>
            <p className="mw-vote-side-label"><span>Your Top {needed}</span></p>
            <div className={`mw-vote-podium mw-vote-podium-${needed}`}>{[0, 1, 2].slice(0, needed).map(slot)}</div>
            <div className={`mw-vote-confirm-panel ${canSubmit ? "is-ready" : ""}`} aria-live="polite">
              {canSubmit ? <>
                <h3>Is this your Top {needed}?</h3>
                <p>{needed > 1 ? "Is this the order you want? Anyone more deserving of #1? Use the arrows or drag to swap, then lock it in." : "Happy with your pick? Lock it in."}</p>
              </> : <>
                <h3>{filled === 0 ? `Pick your Top ${needed}` : `${needed - filled} more to go`}</h3>
                <p>Tap Vote on the entries to fill each spot. You can change the order before you lock&nbsp;in.</p>
              </>}
              <button className="mw-btn-primary mw-vote-lock" disabled={!canSubmit || pending}>{pending ? "Locking it in..." : `Lock it in`}</button>
              {state?.error && <p className="mw-error">{state.error}</p>}
              <p className="mw-vote-revise">You can change your vote any time before {closeLabel}.</p>
            </div>
            {entryWeek && <p className="mw-vote-reminder">
              <span><b>Reminder:</b> Image of the Week {iotwWeekNumber(entryWeek.label)} is open for entries until {formatMountainShort(entryWeek.closes)}, so you still have <Countdown variant="inline" to={entryWeek.closes} label="Time left to enter" /> to get yours&nbsp;in.</span>
              <Link href="/submit" className="mw-vote-reminder-link" onClick={(event) => { if (blocking) event.preventDefault(); }} aria-disabled={blocking}>{blocking ? "Submit after you vote" : "Submit yours →"}</Link>
            </p>}
          </section>
          <section className="mw-vote-entries" aria-label="The entries">
            <div className="mw-vote-entries-head"><h3>In the running this week</h3><span>{entries.length} {entries.length === 1 ? "entry" : "entries"} · tap a photo to view</span></div>
            <div className="mw-vote-entry-list">{entries.map((entry, index) => { const rank = picks.indexOf(entry.field_report_id) + 1; return (
              <article key={entry.field_report_id} className={`mw-vote-entry ${rank ? "is-picked" : ""} ${flash === entry.field_report_id ? "is-flash" : ""}`}>
                <button type="button" className="mw-vote-entry-photo" onClick={() => setViewer(index)} aria-label={`View ${entry.title} full screen`}>
                  <img src={entry.image_url || ""} alt="" loading="lazy" />{rank > 0 && <b className="mw-vote-entry-rank">#{rank}</b>}<span className="mw-vote-entry-zoom" aria-hidden="true">⤢</span>
                </button>
                <button type="button" className="mw-vote-entry-title" onClick={() => setViewer(index)}>{entry.title}</button>
                <button type="button" className={`mw-vote-btn ${rank ? "is-picked" : ""}`} onClick={() => rank ? unpick(entry.field_report_id) : vote(entry.field_report_id)} aria-label={rank ? `Unpick ${entry.title}, now your #${rank}` : `Vote for ${entry.title}`}>{voteLabel(entry.field_report_id)}{rank > 0 && <small>Tap to unpick</small>}</button>
              </article>); })}</div>
          </section>
        </form>
        </>}
      </div>
      {current && viewer != null && <IotwViewer entries={entries} index={viewer} setIndex={setViewer} rank={currentRank} voteLabel={voteLabel(current.field_report_id)} onVote={() => currentRank ? unpick(current.field_report_id) : vote(current.field_report_id)} />}
    </div>, document.body)}
    <button type="button" className="mw-vote-chip" onClick={() => { setDoneSeen(false); setOpen(true); }}>{voted ? "✪ Edit Vote" : "✪ Vote"}</button>
  </>;
}

/** Full screen photo viewer. Arrows, arrow keys and swipes move through every entry. Esc closes. */
function IotwViewer({ entries, index, setIndex, rank, voteLabel, onVote }: { entries: IotwEntry[]; index: number; setIndex: (value: number | null) => void; rank: number; voteLabel: string; onVote: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);
  const entry = entries[index];
  const go = useCallback((delta: number) => setIndex((index + delta + entries.length) % entries.length), [index, entries.length, setIndex]);
  useEffect(() => { ref.current?.focus(); }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") { event.preventDefault(); go(1); }
      else if (event.key === "ArrowLeft") { event.preventDefault(); go(-1); }
      else if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setIndex(null); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [go, setIndex]);
  return (
    <div className="mw-iotw-lb" role="dialog" aria-modal="true" aria-label={`${entry.title}, photo ${index + 1} of ${entries.length}`} ref={ref} tabIndex={-1}
      onKeyDown={(event) => trapTab(event, ref.current)}
      onTouchStart={(event) => { touch.current = event.touches[0]?.clientX ?? null; }}
      onTouchEnd={(event) => { const start = touch.current; touch.current = null; if (start == null) return; const dx = (event.changedTouches[0]?.clientX ?? start) - start; if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1); }}>
      <div className="mw-iotw-lb-top"><span>{index + 1} of {entries.length}</span><button type="button" className="mw-iotw-lb-close" onClick={() => setIndex(null)} aria-label="Close the full screen view">✕</button></div>
      <div className="mw-iotw-lb-stage">
        <button type="button" className="mw-iotw-lb-arrow is-prev" onClick={() => go(-1)} aria-label="Previous photo">‹</button>
        <img key={entry.field_report_id} src={entry.full_url || entry.image_url || ""} alt={entry.title} />
        <button type="button" className="mw-iotw-lb-arrow is-next" onClick={() => go(1)} aria-label="Next photo">›</button>
      </div>
      <div className="mw-iotw-lb-bar">
        <strong>{entry.title}</strong>
        <button type="button" className={`mw-vote-btn mw-iotw-lb-vote ${rank ? "is-picked" : ""}`} onClick={onVote} aria-label={rank ? `Unpick ${entry.title}, now your #${rank}` : `Vote for ${entry.title}`}>{voteLabel}{rank > 0 && <small>Tap to unpick</small>}</button>
      </div>
    </div>
  );
}
