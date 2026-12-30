create table public.transactions (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  date date not null,
  type text not null check (type in ('income','expense')),
  cents bigint not null,
  category text not null,
  tags text[] not null default '{}',
  recurring boolean not null default false,
  inst boolean not null default false,
  note text not null default '',
  primary key (user_id, id)
);
create table public.goals (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  name text not null,
  target bigint not null,
  saved bigint not null default 0,
  deadline date not null,
  primary key (user_id, id)
);
create table public.settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  doc jsonb not null
);
alter table public.transactions enable row level security;
alter table public.goals enable row level security;
alter table public.settings enable row level security;
create policy own_rows on public.transactions for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_rows on public.goals for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy own_rows on public.settings for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.transactions, public.goals, public.settings to authenticated;
