-- Hidden church lesson page (/l/...). All access goes through Next.js API routes with the service role.
create table if not exists public.church_lesson_picks (id uuid primary key default gen_random_uuid(), session_slug text not null, hero_id text not null, created_at timestamptz default now());
create table if not exists public.church_lesson_fragments (id uuid primary key default gen_random_uuid(), session_slug text not null, hero_id text, fragment text not null, created_at timestamptz default now());
create index if not exists church_lesson_picks_slug_idx on public.church_lesson_picks(session_slug);
create index if not exists church_lesson_fragments_slug_idx on public.church_lesson_fragments(session_slug, created_at);
alter table public.church_lesson_picks enable row level security;
alter table public.church_lesson_fragments enable row level security;
revoke all on public.church_lesson_picks, public.church_lesson_fragments from anon, authenticated;
