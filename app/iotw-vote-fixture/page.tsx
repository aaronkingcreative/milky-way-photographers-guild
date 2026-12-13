import { notFound } from "next/navigation";
import { IotwVotingModal } from "@/components/iotw/IotwVotingModal";
import { IotwSchedule } from "@/components/iotw/IotwSchedule";
import { SubmitImageForm } from "@/components/images/SubmitImageForm";
import { readFileSync } from "node:fs";
import { HallWeekSection } from "@/components/winners/HallOfVictors";
import { formatMountainShort, getIotwPeriod, getIotwTargetPeriod } from "@/lib/iotw";

const photos = [
  ["Ode to the Fallen Throne", "/launch/mwpg/09_NaturalBridges.jpg"],
  ["Jumbo Rocks Selfie", "/launch/mwpg/AaronKing_IslandInTheSky_PhotogAdventures-6c65ba52.jpg"],
  ["Hoodoo Forest", "/launch/mwpg/AaronKing_SaltFlatsPano_PhotogAdventures.jpg"],
  ["White Sands Outhouse", "/launch/mwpg/NewZealand-Pano-MidEdit.jpg"],
  ["GCP Reflection", "/courses/beginner-lake.jpg"],
];

/** Development-only surface for the anonymous Image of the Week ballot, viewer, opt-in note and countdowns. */
export default async function IotwVoteFixture({ searchParams }: { searchParams: Promise<{ view?: string; picks?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view = "modal", picks = "0" } = await searchParams;
  const voting = getIotwPeriod();
  const entry = getIotwTargetPeriod();
  const entries = photos.map(([title, url], index) => ({ field_report_id: `fixture-${index}`, title, image_url: url, full_url: url }));
  const ids = entries.map((e) => e.field_report_id);
  const n = Number(picks) || 0;
  const vote = n ? { first_place_field_report_id: ids[4], second_place_field_report_id: n > 1 ? ids[0] : null, third_place_field_report_id: n > 2 ? ids[2] : null } : null;
  if (view === "hall") {
    const weeks = JSON.parse(readFileSync("/workspace/guild-iotw/hall.json", "utf8")).map((w: any) => ({ ...w, placements: w.placements.map((p: any) => ({ ...p, photoUrl: "https://milkywayphotographersguild.com" + p.photoUrl })) }));
    return <section className="mw-page-wide py-14"><p className="eyebrow">Image of the Week</p><h1 className="mw-winners-headline">Hall of Victors</h1><p className="mt-3 max-w-3xl text-white/68 mw-copy-natural">Every week the Guild picks its top three images, and this is where they live. Winners and runners up, newest week first. Open any photo to see the field report behind it.</p><div className="mw-hov-list">{weeks.map((w: any) => <HallWeekSection key={w.ballotId} week={w} />)}</div></section>;
  }
  if (view === "schedule") return <main className="mx-auto max-w-3xl p-6"><IotwSchedule entry={{ id: null, label: `Week ${entry.contest_week}`, contest_week: entry.contest_week, entries_close_at: entry.submission_cutoff, voting_opens_at: entry.voting_opens_at, voting_closes_at: entry.voting_closes_at, status: "upcoming" }} voting={{ id: "v", label: `Week ${voting.contest_week}`, contest_week: voting.contest_week, entries_close_at: voting.submission_cutoff, voting_opens_at: voting.voting_opens_at, voting_closes_at: voting.voting_closes_at, status: "voting_open" }} ballotThumbs={entries.slice(0, 4).map((e) => ({ id: e.field_report_id, image_url: e.image_url, title: e.title }))} /></main>;
  if (view === "submit") return <main className="mx-auto max-w-3xl p-6"><SubmitImageForm hasCandidate={false} iotwEntry={{ label: `Week ${entry.contest_week}`, closes: formatMountainShort(entry.submission_cutoff), votingCloses: formatMountainShort(entry.voting_closes_at), votingNow: `Image of the Week ${voting.contest_week}`, closesAt: entry.submission_cutoff }} /></main>;
  return <main className="min-h-screen p-6"><IotwVotingModal defaultOpen required={!vote} ballot={{ id: "fixture-ballot", contest_week: voting.contest_week, voting_closes_at: voting.voting_closes_at }} entries={entries} existingVote={vote} entryWeek={{ label: `Week ${entry.contest_week}`, closes: entry.submission_cutoff }} /></main>;
}
