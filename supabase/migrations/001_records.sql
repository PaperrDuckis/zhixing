-- One generic table: every local row is stored as JSON under its owner.
create table if not exists public.records (
  user_id   uuid        not null default auth.uid() references auth.users on delete cascade,
  tbl       text        not null,
  id        text        not null,
  data      jsonb       not null,
  updated   bigint      not null,
  synced_at timestamptz not null default clock_timestamp(),
  primary key (user_id, tbl, id)
);
create index if not exists records_pull on public.records (user_id, synced_at);
alter table public.records enable row level security;
create policy "own rows: read"   on public.records for select using (auth.uid() = user_id);
create policy "own rows: insert" on public.records for insert with check (auth.uid() = user_id);
create policy "own rows: update" on public.records for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows: delete" on public.records for delete using (auth.uid() = user_id);
-- Keep the newer copy when two devices race, and stamp every accepted write for the next pull.
create or replace function public.records_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.updated < old.updated then return null; end if;
  new.synced_at := clock_timestamp();
  return new;
end $$;
drop trigger if exists records_guard on public.records;
create trigger records_guard before insert or update on public.records for each row execute function public.records_guard();
