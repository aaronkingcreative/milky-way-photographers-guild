import type { IotwEntry } from "@/lib/iotw";

/**
 * Anonymous Image of the Week ballots (Aaron, Dec 13, 2026).
 * Entries are hidden from everyone but their owner and admins until voting closes Sunday 12:00 PM MT.
 * The ballot carries titles only. Photos load through /api/iotw/photo/<field report id>,
 * so no storage path (which holds the member id) reaches the browser.
 */
export function iotwPhotoUrl(fieldReportId: string, size: "thumb" | "card" | "full" = "card") {
  return `/api/iotw/photo/${encodeURIComponent(fieldReportId)}?w=${size === "full" ? 2000 : size === "thumb" ? 640 : 900}`;
}

export type AnonymousBallotRow = { field_report_id: string; title: string; is_mine: boolean; submitted_at: string | null; image_width?: number | null; image_height?: number | null };

/** Every entry on a ballot as titles and photo routes, never the artist. */
export async function loadAnonymousBallot(supabase: any, ballotId: string) {
  const { data, error } = await supabase.rpc("iotw_anonymous_entries", { p_ballot_id: ballotId });
  if (error) { console.error("Anonymous ballot failed", error.message); return { entries: [] as IotwEntry[], mine: [] as IotwEntry[] }; }
  const rows = (data || []) as AnonymousBallotRow[];
  const toEntry = (r: AnonymousBallotRow): IotwEntry => ({ field_report_id: r.field_report_id, title: r.title || "Untitled", image_url: iotwPhotoUrl(r.field_report_id), full_url: iotwPhotoUrl(r.field_report_id, "full"), width: r.image_width || null, height: r.image_height || null });
  return { entries: rows.filter((r) => !r.is_mine).map(toEntry), mine: rows.filter((r) => r.is_mine).map(toEntry) };
}

/** "On hold for Image of the Week voting until Sun, Dec 20, 12:00 PM MST" style copy, from the ballot's own close. */
export function onHoldUntilCopy(closesLabel: string) {
  return `On hold for Image of the Week voting until ${closesLabel}. Only you can see it until then.`;
}
