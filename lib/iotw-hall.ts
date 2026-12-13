import { publicMemberName } from "@/lib/avatar";
import { iotwPhotoUrl } from "@/lib/iotw-anonymous";
import { iotwWeekLabel, iotwWeekNumber } from "@/lib/iotw";

/** One placed image in the Hall of Victors. Only the top three of each closed week are ever loaded. */
export type HallPlacement = { place: 1 | 2 | 3; fieldReportId: string; title: string; imageId: string | null; photoUrl: string; artistId: string | null; artistName: string; points: number; ballots: number; firstPlaceVotes: number };
export type HallWeek = { ballotId: string; label: string; week: string; year: number | null; opensAt: string; closedAt: string; entryCount: number; placements: HallPlacement[]; phavorite: HallPlacement | null };

const PROFILE = "display_name,full_name";
const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] || null : v || null);

/** Entries beat the whole ballot down to a sentence in Aaron's voice when a week had fewer than three. */
export function thinWeekNote(entryCount: number): [string, string] | "" {
  if (entryCount >= 3 || entryCount < 1) return "";
  const lead = entryCount === 1 ? "We only had one entry this week, so it takes the top spot." : "We only had two entries this week, so these two take the top spots.";
  return [lead, "Keep submitting, so every week has more contenders to choose from!"];
}

/**
 * Closed Image of the Week ballots, newest first, with only their top three images.
 * Order is the stored scoring: points with #1 counting most, ties to the image on more ballots (iotw_ballot_results rank).
 * An admin-finalized winner, second or third keeps its place first. Other contenders are never loaded.
 */
export async function fetchHallOfVictors(supabase: any, now = new Date()): Promise<HallWeek[]> {
  const { data: ballots } = await supabase.from("iotw_ballots").select("id,contest_week,contest_year,period_start,submission_cutoff,voting_opens_at,voting_closes_at,status,winner_field_report_id,second_place_field_report_id,third_place_field_report_id,photog_phavorite_field_report_id").in("status", ["voting_closed", "finalized"]).lte("voting_closes_at", now.toISOString()).order("voting_closes_at", { ascending: false });
  if (!ballots?.length) return [];
  const ids = ballots.map((b: any) => b.id);
  const { data: results } = await supabase.from("iotw_ballot_results").select("ballot_id,field_report_id,rank,total_points,first_place_count,total_ballots").in("ballot_id", ids).order("rank", { ascending: true });
  const byBallot = new Map<string, any[]>();
  for (const r of results || []) byBallot.set(r.ballot_id, [...(byBallot.get(r.ballot_id) || []), r]);
  const picked = new Map<string, { place: 1 | 2 | 3; fieldReportId: string; row: any }[]>();
  const wanted = new Set<string>();
  for (const b of ballots) {
    const rows = byBallot.get(b.id) || [];
    const used = new Set<string>();
    const out: { place: 1 | 2 | 3; fieldReportId: string; row: any }[] = [];
    const fixed = [b.winner_field_report_id, b.second_place_field_report_id, b.third_place_field_report_id] as (string | null)[];
    const order: string[] = [];
    fixed.forEach((id) => { if (id && !used.has(id)) { used.add(id); order.push(id); } });
    rows.forEach((r) => { if (!used.has(r.field_report_id)) { used.add(r.field_report_id); order.push(r.field_report_id); } });
    order.slice(0, 3).forEach((id, index) => { out.push({ place: (index + 1) as 1 | 2 | 3, fieldReportId: id, row: rows.find((r) => r.field_report_id === id) || null }); wanted.add(id); });
    picked.set(b.id, out);
    if (b.photog_phavorite_field_report_id) wanted.add(b.photog_phavorite_field_report_id);
  }
  if (!wanted.size) return [];
  const { data: reports } = await supabase.from("field_reports").select("id,title,user_id,guild_image_id").in("id", [...wanted]);
  const reportMap = new Map<string, any>((reports || []).map((r: any) => [r.id, r]));
  const imageIds = (reports || []).map((r: any) => r.guild_image_id).filter(Boolean);
  const { data: images } = imageIds.length ? await supabase.from("guild_images").select("id,title,user_id,hidden_at,deleted_at").in("id", imageIds) : { data: [] };
  const imageMap = new Map<string, any>((images || []).map((i: any) => [i.id, i]));
  const userIds = [...new Set((reports || []).map((r: any) => r.user_id).filter(Boolean))];
  const { data: people } = userIds.length ? await supabase.from("member_profiles").select(`id,${PROFILE}`).in("id", userIds) : { data: [] };
  const personMap = new Map<string, any>((people || []).map((p: any) => [p.id, p]));
  const build = (id: string, place: 1 | 2 | 3, row: any): HallPlacement | null => {
    const report = reportMap.get(id);
    if (!report) return null;
    const image = report.guild_image_id ? imageMap.get(report.guild_image_id) : null;
    const visible = image && !image.hidden_at && !image.deleted_at;
    const person = personMap.get(report.user_id);
    return { place, fieldReportId: id, title: report.title || image?.title || "Untitled", imageId: visible ? image.id : null, photoUrl: iotwPhotoUrl(id, "thumb"), artistId: report.user_id || null, artistName: publicMemberName(person?.display_name, person?.full_name), points: row?.total_points || 0, ballots: row?.total_ballots || 0, firstPlaceVotes: row?.first_place_count || 0 };
  };
  return ballots.map((b: any) => {
    const placements = (picked.get(b.id) || []).map((p) => build(p.fieldReportId, p.place, p.row)).filter(Boolean) as HallPlacement[];
    const phId = b.photog_phavorite_field_report_id as string | null;
    const phPlaced = placements.some((p) => p.fieldReportId === phId);
    const phavorite = phId && !phPlaced ? build(phId, 1, null) : null;
    const entryCount = (byBallot.get(b.id) || []).length;
    const label = iotwWeekLabel(b);
    return { ballotId: b.id, label, week: iotwWeekNumber(label), year: b.contest_year ?? null, opensAt: b.voting_opens_at || b.period_start, closedAt: b.voting_closes_at, entryCount, placements, phavorite };
  }).filter((w: HallWeek) => w.placements.length > 0);
}
