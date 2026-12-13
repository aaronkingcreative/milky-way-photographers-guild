-- Church lesson v2: teacher-paced prompts. Service-role only (RLS on, no policies).
create table if not exists public.church_lesson_state (session_slug text primary key, active_prompt integer not null default 1, updated_at timestamptz default now());
alter table public.church_lesson_state enable row level security;
revoke all on public.church_lesson_state from anon, authenticated;
alter table public.church_lesson_fragments add column if not exists prompt_index integer not null default 1;
