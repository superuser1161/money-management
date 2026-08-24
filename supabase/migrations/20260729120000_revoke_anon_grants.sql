-- Public-repo hygiene: table access is for authenticated users only.
-- RLS still enforces auth.uid() = user_id; anon grants are unnecessary.

revoke all on table public.user_budgets from anon;
grant select, insert, update, delete on table public.user_budgets to authenticated;
