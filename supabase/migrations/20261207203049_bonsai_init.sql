create table if not exists public.downloads (
  id bigint generated always as identity primary key,
  version text not null,
  source text not null default 'direct',
  created_at timestamptz not null default now()
);

create index if not exists downloads_created_at_idx on public.downloads (created_at desc);

create table if not exists public.bug_reports (
  id bigint generated always as identity primary key,
  version text not null,
  browser text not null,
  message text not null default '',
  logs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists bug_reports_created_at_idx on public.bug_reports (created_at desc);

alter table public.downloads enable row level security;
alter table public.bug_reports enable row level security;

revoke all on public.downloads from anon, authenticated;
revoke all on public.bug_reports from anon, authenticated;

grant all on public.downloads to service_role;
grant all on public.bug_reports to service_role;
grant usage, select on sequence public.downloads_id_seq to service_role;
grant usage, select on sequence public.bug_reports_id_seq to service_role;
