-- Fix: permission denied for table user_budgets
-- Run once in Supabase → SQL Editor

grant select, insert, update, delete on table public.user_budgets to authenticated;
