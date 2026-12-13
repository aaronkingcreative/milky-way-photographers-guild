import Link from "next/link";
import type { HallPlacement, HallWeek } from "@/lib/iotw-hall";
import { thinWeekNote } from "@/lib/iotw-hall";

const TZ = "America/Denver";
const day = (iso: string) => new Intl.DateTimeFormat("en-US", { timeZone: TZ, month: "short", day: "numeric" }).format(new Date(iso)).replace(" ", "\u00A0");
const MEDAL: Record<number, string> = { 1: "is-gold", 2: "is-silver", 3: "is-bronze" };
const PLACE_WORD: Record<number, string> = { 1: "1st", 2: "2nd", 3: "3rd" };

function points(p: HallPlacement) {
  const bits = [p.points ? `${p.points} points` : "", p.ballots ? `on ${p.ballots} ${p.ballots === 1 ? "ballot" : "ballots"}` : ""].filter(Boolean);
  return bits.join(", ");
}

function Victor({ p, week, extra }: { p: HallPlacement; week: HallWeek; extra?: string }) {
  const photo = <img src={p.photoUrl} alt={p.title} loading="lazy" decoding="async" width={640} height={427} />;
  return (
    <article className={`mw-hov-card mw-hov-place-${extra ? "x" : p.place}`}>
      {p.imageId ? <Link href={`/images/${p.imageId}`} className="mw-hov-photo" aria-label={`Open the field report for ${p.title}`}>{photo}</Link> : <div className="mw-hov-photo">{photo}</div>}
      <div className="mw-hov-copy">
        <span className={`mw-iotw-badge ${extra ? "is-contender" : MEDAL[p.place]}`}>{extra || `IOTW ${week.label} #${p.place}`}</span>
        <h3>{p.imageId ? <Link href={`/images/${p.imageId}`}>{p.title}</Link> : p.title}</h3>
        <p className="mw-hov-by">by {p.artistId ? <Link href={`/members/${p.artistId}`} className="mw-member-link">{p.artistName}</Link> : p.artistName}</p>
        {!extra && points(p) && <p className="mw-hov-points">{PLACE_WORD[p.place]} place · {points(p)}</p>}
      </div>
    </article>
  );
}

export function HallWeekSection({ week }: { week: HallWeek }) {
  const note = thinWeekNote(week.entryCount);
  return (
    <section className="mw-hov-week" aria-labelledby={`hov-${week.ballotId}`}>
      <header className="mw-hov-head">
        <h2 id={`hov-${week.ballotId}`}>Image of the Week {week.week}</h2>
        <p>Voting ran {day(week.opensAt)} to {day(week.closedAt)}{week.year ? `, ${week.year}` : ""}</p>
      </header>
      <div className={`mw-hov-grid mw-hov-count-${Math.min(3, week.placements.length)}`}>
        {week.placements.map((p) => <Victor key={p.fieldReportId} p={p} week={week} />)}
      </div>
      {week.phavorite && <div className="mw-hov-extra"><Victor p={week.phavorite} week={week} extra="Photog Phavorite" /></div>}
      {note && <p className="mw-hov-note"><span className="mw-hov-nowrap">{note[0].replace(/, so /, ",| so ").split("|")[0]}</span>{" "}<span className="mw-hov-nowrap">{note[0].replace(/, so /, ",| so ").split("|")[1]}</span><br /><span className="mw-hov-nowrap">Keep submitting, so every week</span>{" "}<span className="mw-hov-nowrap">has more contenders to choose from!</span></p>}
    </section>
  );
}

