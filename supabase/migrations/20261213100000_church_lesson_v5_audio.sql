-- Church lesson v5: presenter audio sync flag (service-role only).
alter table public.church_lesson_state add column if not exists audio_playing boolean not null default false;
