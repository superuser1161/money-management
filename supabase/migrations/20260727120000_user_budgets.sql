-- Daniel budget sync: one JSON document per authenticated user

create table if not exists public.user_budgets (
  user_id uuid primary key references auth.users (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- API roles need table privileges (RLS still limits rows per user)
grant select, insert, update, delete on table public.user_budgets to authenticated;

alter table public.user_budgets enable row level security;

drop policy if exists "Users can read own budget" on public.user_budgets;
create policy "Users can read own budget"
  on public.user_budgets
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own budget" on public.user_budgets;
create policy "Users can insert own budget"
  on public.user_budgets
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own budget" on public.user_budgets;
create policy "Users can update own budget"
  on public.user_budgets
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own budget" on public.user_budgets;
create policy "Users can delete own budget"
  on public.user_budgets
  for delete
  using (auth.uid() = user_id);

-- Realtime so Mac / phone stay in sync while open
do $$
begin
  alter publication supabase_realtime add table public.user_budgets;
exception
  when duplicate_object then null;
end $$;
