-- Anonymous Image of the Week voting (Aaron, Dec 13, 2026).
-- An entered field report stays hidden from everyone but its owner and admins
-- until its ballot's voting closes (Sunday 12:00 PM MT), so members vote for the image, not the person.

create or replace function public.iotw_ballot_is_anonymous(p_ballot_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.iotw_ballots b
    where b.id = p_ballot_id and b.status in ('upcoming','voting_open') and now() < b.voting_closes_at);
$$;

create or replace function public.iotw_report_on_hold(p_report_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.iotw_ballot_entries e join public.iotw_ballots b on b.id = e.ballot_id
    where e.field_report_id = p_report_id and b.status in ('upcoming','voting_open') and now() < b.voting_closes_at);
$$;

create or replace function public.iotw_image_on_hold(p_image_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.field_reports fr
    join public.iotw_ballot_entries e on e.field_report_id = fr.id
    join public.iotw_ballots b on b.id = e.ballot_id
    where fr.guild_image_id = p_image_id and b.status in ('upcoming','voting_open') and now() < b.voting_closes_at);
$$;

grant execute on function public.iotw_ballot_is_anonymous(uuid), public.iotw_report_on_hold(uuid), public.iotw_image_on_hold(uuid) to anon, authenticated, service_role;

drop policy if exists "Members read published field reports or own" on public.field_reports;
create policy "Members read published field reports or own" on public.field_reports for select
  using (is_admin() or user_id = auth.uid() or (can_view_guild() and status = 'published' and not public.iotw_report_on_hold(id)));

drop policy if exists "Members read visible images or own" on public.guild_images;
create policy "Members read visible images or own" on public.guild_images for select
  using (is_admin() or user_id = auth.uid() or (can_view_guild() and hidden_at is null and deleted_at is null
    and moderation_status <> all (array['hidden','deleted']) and not public.iotw_image_on_hold(id)));

drop policy if exists "Members read IOTW entries" on public.iotw_ballot_entries;
create policy "Members read IOTW entries" on public.iotw_ballot_entries for select
  using (is_admin() or user_id = auth.uid() or (can_view_guild() and not public.iotw_ballot_is_anonymous(ballot_id)));

-- The vote check must see every entry on the ballot, not only the voter's own row.
alter function public.iotw_validate_vote() security definer;

-- Anonymous ballot: titles only, no artist, no storage path. is_mine lets the app skip the voter's own image.
create or replace function public.iotw_anonymous_entries(p_ballot_id uuid)
returns table (field_report_id uuid, title text, is_mine boolean, submitted_at timestamptz, image_width int, image_height int)
language sql stable security definer set search_path = '' as $$
  select e.field_report_id, coalesce(nullif(fr.title,''),'Untitled'), e.user_id = auth.uid(), e.submitted_at, fr.image_width, fr.image_height
  from public.iotw_ballot_entries e
  join public.field_reports fr on fr.id = e.field_report_id
  left join public.guild_images gi on gi.id = fr.guild_image_id
  where e.ballot_id = p_ballot_id and (public.can_view_guild() or public.is_admin())
    and fr.status = 'published' and (gi.id is null or (gi.deleted_at is null and gi.hidden_at is null))
  order by e.submitted_at;
$$;
revoke all on function public.iotw_anonymous_entries(uuid) from public;
grant execute on function public.iotw_anonymous_entries(uuid) to authenticated, service_role;

-- Server-only lookup for the anonymous photo route. Never granted to members.
create or replace function public.iotw_entry_photo_source(p_report_id uuid)
returns table (image_url text, bucket text, path text)
language sql stable security definer set search_path = '' as $$
  select gi.image_url, coalesce(fr.image_bucket, gi.image_bucket), coalesce(gi.display_image_path, fr.image_original_path)
  from public.field_reports fr left join public.guild_images gi on gi.id = fr.guild_image_id
  where fr.id = p_report_id and fr.status = 'published'
    and exists (select 1 from public.iotw_ballot_entries e where e.field_report_id = fr.id);
$$;
revoke all on function public.iotw_entry_photo_source(uuid) from public, anon, authenticated;
grant execute on function public.iotw_entry_photo_source(uuid) to service_role;

-- Signed-out showcase skips images on hold.
create or replace function public.public_showcase_photos()
 returns table(image_url text, avatar_url text, region text, country text)
 language plpgsql security definer set search_path to '' as $function$
declare available int; take int;
begin
  select count(*)::int into available from public.guild_images gi join public.profiles p on p.id = gi.user_id
  where not p.hide_from_public_showcase and gi.deleted_at is null and gi.hidden_at is null and gi.status = 'published'
    and gi.moderation_status = 'visible' and gi.moderation_blur_required = false and gi.image_url ~ '^https://'
    and p.avatar_url ~ '^https://' and not public.iotw_image_on_hold(gi.id)
    and not exists (select 1 from public.field_reports fr where fr.guild_image_id = gi.id and fr.status <> 'published');
  if available < 1 then return; end if;
  take := least(available, 9);
  return query
  select gi.image_url::text, p.avatar_url::text, fr.region::text, fr.country::text
  from public.guild_images gi join public.profiles p on p.id = gi.user_id
  left join lateral (select report.region, report.country from public.field_reports report
    where report.guild_image_id = gi.id and report.status = 'published' order by report.updated_at desc limit 1) fr on true
  where not p.hide_from_public_showcase and gi.deleted_at is null and gi.hidden_at is null and gi.status = 'published'
    and gi.moderation_status = 'visible' and gi.moderation_blur_required = false and gi.image_url ~ '^https://'
    and p.avatar_url ~ '^https://' and not public.iotw_image_on_hold(gi.id)
    and not exists (select 1 from public.field_reports hidden where hidden.guild_image_id = gi.id and hidden.status <> 'published')
  order by pg_catalog.random() limit take;
end; $function$;
