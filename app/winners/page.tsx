import { requireAccess } from "@/lib/guards";
import { momentOfEnvyCopy } from "@/lib/public-copy";
import { getIotwSchedule } from "@/lib/iotw";
import { IotwSchedule } from "@/components/iotw/IotwSchedule";
import { WinnersEmpty } from "@/components/winners/WinnersEmpty";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { fetchHallOfVictors } from "@/lib/iotw-hall";
import { HallWeekSection } from "@/components/winners/HallOfVictors";

export const metadata = { title: "Image of the Week Hall of Victors | Milky Way Photographers Guild" };

export default async function Page() {
  await requireAccess();
  const supabase = await createServerSupabaseClient();
  const [weeks, schedule] = await Promise.all([fetchHallOfVictors(supabase), getIotwSchedule(supabase)]);
  const next = schedule.voting || schedule.entry;
  return (
    <section className="mw-page-wide py-14">
      <p className="eyebrow">Image of the Week</p>
      <h1 className="mw-winners-headline">Hall of Victors</h1>
      <p className="mt-3 max-w-3xl text-white/68 mw-copy-natural">Every week the Guild picks its top three images, and this is where they live. Winners and runners up, newest week first. Open any photo to see the field report behind it.</p>
      <p className="mt-3 max-w-3xl text-white/68 mw-copy-natural">{momentOfEnvyCopy}</p>
      <div className="mw-winners-schedule"><IotwSchedule entry={schedule.entry} voting={schedule.voting} /></div>
      {weeks.length ? <div className="mw-hov-list">{weeks.map((w) => <HallWeekSection key={w.ballotId} week={w} />)}</div> : <WinnersEmpty next={next} />}
    </section>
  );
}
