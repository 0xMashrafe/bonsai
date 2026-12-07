-- Fails loudly if row level security is ever switched off on the two public tables.
do $$
declare
  missing text;
begin
  select string_agg(c.relname, ', ')
    into missing
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relname in ('downloads', 'bug_reports')
     and c.relrowsecurity = false;

  if missing is not null then
    raise exception 'row level security is disabled on public.%', missing;
  end if;

  if (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relname in ('downloads', 'bug_reports')) <> 2 then
    raise exception 'downloads and bug_reports must both exist';
  end if;
end
$$;
