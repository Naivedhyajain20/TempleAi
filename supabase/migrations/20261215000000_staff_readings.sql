-- Assign staff through trusted app_metadata only.
drop policy if exists "Authenticated users can view submissions" on public.contact_submissions;
create policy "Staff read submissions" on public.contact_submissions for select to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create table public.zone_readings (
  zone text not null check (zone in ('main-gate','garbhagriha','prasad-hall','water-plaza','south-exit')),
  captured_at timestamptz not null check (captured_at <= now()),
  people integer not null check (people >= 0),
  reviewer uuid not null default auth.uid(),
  primary key (zone,captured_at)
);
alter table public.zone_readings enable row level security;
revoke all on public.zone_readings from public, anon, authenticated;
grant select,insert on public.zone_readings to authenticated;
create policy "Staff review counts" on public.zone_readings for select to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
create policy "Staff publish counts" on public.zone_readings for insert to authenticated
with check (reviewer = auth.uid() and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
