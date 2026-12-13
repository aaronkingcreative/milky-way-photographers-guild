"use client";
import { useActionState, useMemo, useState } from "react";
import { submitImage } from "@/app/actions";
import { createClient } from "@/lib/supabase/client";
import { HEIC_HOWTO, HEIC_SELECTED_ERROR, isHeicFile } from "@/lib/heic";
import { convertHeicToJpeg } from "@/lib/heic-convert";
import { ALLOWED_IMAGE_TYPES, FIELD_REPORT_IMAGE_BUCKET, fieldReportOriginalPath, MAX_UPLOAD_BYTES, storagePublicUrl } from "@/lib/storage";
import { WEEKLY_SUBMISSION_LIMIT, weeklySubmissionsUnlimited } from "@/lib/images";
import { AchievementWidget, type AchievementOption } from "./AchievementWidget";
import { LocationSelects } from "./LocationSelects";
import { imageOfTheWeekName } from "@/lib/iotw";
import { Countdown } from "@/components/iotw/Countdown";

type SubmitState = { error?: string };

async function readImageSize(file: File) {
  const url = URL.createObjectURL(file);
  try { const img = new Image(); await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error("Unable to read image dimensions.")); img.src = url; }); return { width: img.naturalWidth, height: img.naturalHeight }; }
  finally { URL.revokeObjectURL(url); }
}

export function SubmitImageForm({ hasCandidate, achievements = [], earnedAchievementIds = [], currentHonorCount = 0, iotwEntry }: { iotwEntry?: { label: string; closes: string; votingCloses: string; votingNow?: string | null; closesAt?: string }; hasCandidate: boolean; achievements?: AchievementOption[]; earnedAchievementIds?: string[]; currentHonorCount?: number }) {
  const [state, formAction] = useActionState<SubmitState, FormData>(async (_: SubmitState, fd: FormData) => submitImage(fd), {});
  const [upload, setUpload] = useState<{ path?: string; type?: string; size?: number; width?: number; height?: number; id?: string; error?: string; name?: string; busy?: boolean; converting?: boolean }>({});
  const [selectedId, setSelectedId] = useState("");
  const [iotwChecked, setIotwChecked] = useState(false);
  const [captureDate, setCaptureDate] = useState("");
  const supabase = useMemo(() => createClient(), []);
  const previewUrl = upload.path ? storagePublicUrl(FIELD_REPORT_IMAGE_BUCKET, upload.path) : null;

  async function onFile(picked?: File) {
    if (!picked) return;
    let file: File = picked;
    if (isHeicFile(picked)) {
      if (picked.size > MAX_UPLOAD_BYTES) { setUpload({ error: "Upload an image up to 30 MB." }); return; }
      setUpload({ busy: true, converting: true, name: picked.name });
      const converted = await convertHeicToJpeg(picked);
      if (!converted) { setUpload({ error: HEIC_SELECTED_ERROR, name: picked.name }); return; }
      file = converted;
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type) || file.size > MAX_UPLOAD_BYTES) {
      setUpload({ error: "Upload a JPG, PNG, or WebP image up to 30 MB." });
      return;
    }
    setUpload({ busy: true, name: file.name });
    const { data: auth } = await supabase.auth.getUser();
    const userId = auth.user?.id;
    if (!userId) { setUpload({ error: "Sign in again before uploading." }); return; }
    const id = crypto.randomUUID();
    const path = fieldReportOriginalPath(userId, id, file.type);
    if (!path) { setUpload({ error: "Unsupported image type." }); return; }
    const dimensions = await readImageSize(file).catch(() => ({ width: 0, height: 0 }));
    const { error } = await supabase.storage.from(FIELD_REPORT_IMAGE_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    if (error) { setUpload({ error: error.message }); return; }
    setUpload({ path, type: file.type, size: file.size, width: dimensions.width, height: dimensions.height, id, name: file.name });
  }

  return <form action={formAction} className="mw-submit-column">
    <div className="space-y-6">
      <div className="mw-submit-card p-5"><p className="mw-submit-field-label">The Image <span>*</span></p><label className="mt-3 block cursor-pointer rounded-[5px] border border-dashed border-[#e79f2b]/45 bg-[#06101c]/55 p-8 text-center"><span className="block text-3xl text-[#e79f2b]">↑</span><span className="mt-2 block font-display text-[18.5px] font-semibold text-white">Choose the image for this field report</span><span className="mt-2 block mw-help">JPG, PNG, WebP, or iPhone HEIC. Max 30 MB.</span><span className="mt-3 block text-sm leading-6 text-white/70">{HEIC_HOWTO}</span><input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" onChange={(event) => onFile(event.target.files?.[0])} /><span className="mw-btn-ghost mt-5 inline-block rounded-sm">Select Image</span></label>{previewUrl && <img src={previewUrl} alt="Uploaded field report preview" className="mt-4 max-h-72 w-full rounded object-cover" />}{upload.busy && <p className="mt-3 text-sm text-white/70" role="status">{upload.converting ? `Turning ${upload.name} into a JPEG...` : `Uploading ${upload.name}...`}</p>}{upload.path && <p className="mt-3 text-sm text-[#f0bd66]">Uploaded {upload.name}. Original kept for Guild review.</p>}{upload.error && <p className="mw-error mt-3">{upload.error}</p>}<p className="mt-3 text-sm text-[#f0bd66]">{weeklySubmissionsUnlimited() ? "Regular submissions are unlimited this week." : `Up to ${WEEKLY_SUBMISSION_LIMIT} field reports this week.`} {hasCandidate ? "You already have a weekly contender." : "You may nominate one Image of the Week contender."}</p></div>
      <input type="hidden" name="submission_id" value={upload.id || ""} /><input type="hidden" name="image_original_path" value={upload.path || ""} /><input type="hidden" name="image_mime_type" value={upload.type || ""} /><input type="hidden" name="image_size_bytes" value={upload.size || ""} /><input type="hidden" name="image_width" value={upload.width || ""} /><input type="hidden" name="image_height" value={upload.height || ""} />
      {state?.error && <p className="mw-error">{state.error}</p>}
      <label className="mw-submit-field-label">Image Title <span>*</span><input className="mw-input mt-2" name="title" required placeholder="Give your image a name worth remembering" /></label>
      <div className="grid gap-4 md:grid-cols-2"><label className="mw-submit-field-label">Capture Date <span>*</span><input className="mw-input mt-2" name="capture_date" type="date" required onChange={(event) => setCaptureDate(event.target.value)} /></label><label className="mw-submit-field-label">Gear and Settings <span>*</span><input className="mw-input mt-2" name="gear_settings" required placeholder="Camera, lens, focal length, aperture, ISO, and shutter speed (say if it was tracked)" /></label></div>
      <LocationSelects required />
      <div className="h-px bg-white/[.08]" />
      <div><div className="mw-submit-section-label">Tell Us About This Night <span>optional, but it is how we all learn</span></div><label className="mt-5 block text-[15.5px] font-bold text-white/85">The story, in 3 to 5 sentences<textarea className="mw-input mt-2 min-h-24" name="short_story" rows={5} placeholder="What was the adventure? How did you find this spot, and what was the night like?" /></label><div className="mt-5 grid gap-4 md:grid-cols-2"><label className="block text-[15.5px] font-bold text-[#5fcf94]">What went well?<textarea className="mw-input mt-2 min-h-20" name="what_went_well" rows={3} placeholder="What are you proud of in this shot?" /></label><label className="block text-[15.5px] font-bold text-[#e79f2b]">What could have gone better?<textarea className="mw-input mt-2 min-h-20" name="what_could_have_gone_better" rows={3} placeholder="What would you do differently next time?" /></label></div></div>
      <div><div className="mw-submit-section-label">Claim a Field Honor <span>optional</span></div><div className="mt-4"><AchievementWidget achievements={achievements} earnedIds={earnedAchievementIds} selectedId={selectedId} setSelectedId={setSelectedId} captureDate={captureDate} currentHonorCount={currentHonorCount} /></div></div>
      <div className="mw-submit-dock">
        <label className="mw-iotw-submit-card"><input className="mw-iotw-checkbox" name="is_weekly_candidate" type="checkbox" disabled={hasCandidate} checked={iotwChecked} onChange={(event) => setIotwChecked(event.target.checked)} aria-describedby="iotw-anon-explain" /><span><span className="block font-display text-[17.5px] font-semibold text-white">{iotwEntry ? `Enter this image for ${imageOfTheWeekName(iotwEntry.label)} consideration?` : "Enter this image for Image of the Week consideration?"}</span><span className="mw-help">{hasCandidate ? `You already have a ${iotwEntry?.label ? imageOfTheWeekName(iotwEntry.label) : "this week"} contender. One per member each week. ` : "One contender per member each week. "}{iotwEntry ? `${imageOfTheWeekName(iotwEntry.label)} entries close ${iotwEntry.closes}, then members vote on them all next week until ${iotwEntry.votingCloses}.` : ""}{iotwEntry?.votingNow ? ` ${iotwEntry.votingNow} is being voted on right now.` : ""}</span>{iotwEntry?.closesAt && !hasCandidate && <span className="mw-entry-countdown">Entries close in <Countdown variant="inline" to={iotwEntry.closesAt} label="Time left to enter" /></span>}{iotwChecked && <span id="iotw-anon-explain" className="mw-iotw-optin-explain block" role="note"><span className="block"><b className="text-[#f0bd66]">One catch, and here&apos;s why.</b> I keep Image of the Week voting anonymous, so everyone votes for the image and not the person. It also means you can win more than once without anyone thinking &ldquo;he won last week.&rdquo;</span><span className="mt-1.5 block">So this field report stays off the Field Hall, your profile and everywhere else until voting closes{iotwEntry ? ` ${iotwEntry.votingCloses}` : " on Sunday at noon MT"}. Only you can see it until then. When it goes live it&apos;s marked as an entry, and by then you&apos;ll already know whether it won the&nbsp;week.</span></span>}</span></label>
        <button className="mw-btn-primary w-full rounded-sm sm:w-auto" type="submit" disabled={!upload.path || upload.busy}>File a Field Report</button>
      </div>
    </div>
  </form>;
}
