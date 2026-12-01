-- Visitor analytics for the Kakraba Global Research Collaborative website.
-- Run once in Supabase → SQL Editor.
--
-- Privacy by design:
--   * Only visitors who accept the cookie banner are counted.
--   * A visitor is a random ID stored in a first-party cookie. No names, emails,
--     IP addresses or browser details are stored.
--   * Only the website's server (secret key) can read or write this data.
--     Visitors and logged-in members have no access at all.

-- 1. One row per visit (a visit ends after 30 minutes without activity)
create table if not exists public.analytics_visits (
  id            bigint generated always as identity primary key,
  visitor_id    uuid        not null,
  started_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now(),
  page_views    int         not null default 1,
  landing_path  text        not null
);
create index if not exists analytics_visits_visitor_idx on public.analytics_visits (visitor_id, started_at);
create index if not exists analytics_visits_started_idx on public.analytics_visits (started_at);

-- 2. Lock it down: RLS on, no policies, no grants for public roles
alter table public.analytics_visits enable row level security;
revoke all on public.analytics_visits from anon, authenticated;
grant all on public.analytics_visits to service_role;
grant usage, select on all sequences in schema public to service_role;

-- 3. Record a page view: extends the current visit, or starts a new one
create or replace function public.record_visit(p_visitor uuid, p_path text)
returns void language plpgsql as $$
declare
  v_id bigint;
begin
  select id into v_id
  from public.analytics_visits
  where visitor_id = p_visitor
    and last_seen_at > now() - interval '30 minutes'
  order by last_seen_at desc
  limit 1;

  if v_id is null then
    insert into public.analytics_visits (visitor_id, landing_path)
    values (p_visitor, left(p_path, 200));
  else
    update public.analytics_visits
    set last_seen_at = now(), page_views = page_views + 1
    where id = v_id;
  end if;
end $$;

-- 4. Reports. Days are counted in the lab's time zone (New Orleans).
--    "First visit" means the visitor's first visit ever, so a visit in the
--    range that isn't anyone's first is a return visit.

-- Totals for a date range
create or replace function public.analytics_totals(p_from date, p_to date, p_tz text default 'America/Chicago')
returns table (
  unique_visitors bigint, visits bigint, new_visitors bigint,
  returning_visitors bigint, return_visits bigint, page_views bigint
) language sql stable as $$
  with v as (
    select a.*,
           (a.started_at at time zone p_tz)::date as day,
           a.started_at = min(a.started_at) over (partition by a.visitor_id) as is_first
    from public.analytics_visits a
  ), r as (
    select * from v where day between p_from and p_to
  )
  select count(distinct visitor_id),
         count(*),
         count(distinct visitor_id) filter (where is_first),
         count(distinct visitor_id) filter (where not is_first),
         count(*) filter (where not is_first),
         coalesce(sum(page_views), 0)
  from r;
$$;

-- One row per day
create or replace function public.analytics_daily(p_from date, p_to date, p_tz text default 'America/Chicago')
returns table (
  day date, unique_visitors bigint, visits bigint, new_visitors bigint,
  return_visits bigint, page_views bigint
) language sql stable as $$
  with v as (
    select a.*,
           (a.started_at at time zone p_tz)::date as day,
           a.started_at = min(a.started_at) over (partition by a.visitor_id) as is_first
    from public.analytics_visits a
  )
  select day,
         count(distinct visitor_id),
         count(*),
         count(*) filter (where is_first),
         count(*) filter (where not is_first),
         coalesce(sum(page_views), 0)
  from v
  where day between p_from and p_to
  group by day
  order by day;
$$;

-- One row per visitor (anonymous ID), most frequent visitors first
create or replace function public.analytics_visitors(p_from date, p_to date, p_tz text default 'America/Chicago')
returns table (
  visitor_id uuid, first_visit timestamptz, last_visit timestamptz,
  visits_in_range bigint, return_visits_in_range bigint,
  total_visits bigint, page_views bigint
) language sql stable as $$
  with v as (
    select a.*,
           (a.started_at at time zone p_tz)::date as day,
           min(a.started_at) over (partition by a.visitor_id) as first_ever,
           count(*)          over (partition by a.visitor_id) as total
    from public.analytics_visits a
  )
  select visitor_id,
         min(first_ever),
         max(last_seen_at),
         count(*),
         count(*) filter (where started_at <> first_ever),
         max(total),
         coalesce(sum(page_views), 0)
  from v
  where day between p_from and p_to
  group by visitor_id
  order by count(*) desc, max(last_seen_at) desc;
$$;

-- Most common first pages
create or replace function public.analytics_pages(p_from date, p_to date, p_tz text default 'America/Chicago')
returns table (landing_path text, visits bigint) language sql stable as $$
  select landing_path, count(*)
  from public.analytics_visits
  where (started_at at time zone p_tz)::date between p_from and p_to
  group by landing_path
  order by count(*) desc
  limit 10;
$$;

-- 5. Only the server may run these functions
revoke execute on function public.record_visit(uuid, text) from public, anon, authenticated;
revoke execute on function public.analytics_totals(date, date, text) from public, anon, authenticated;
revoke execute on function public.analytics_daily(date, date, text) from public, anon, authenticated;
revoke execute on function public.analytics_visitors(date, date, text) from public, anon, authenticated;
revoke execute on function public.analytics_pages(date, date, text) from public, anon, authenticated;
grant execute on function public.record_visit(uuid, text) to service_role;
grant execute on function public.analytics_totals(date, date, text) to service_role;
grant execute on function public.analytics_daily(date, date, text) to service_role;
grant execute on function public.analytics_visitors(date, date, text) to service_role;
grant execute on function public.analytics_pages(date, date, text) to service_role;
