-- Viber-канал магазину: токен Channel Post API (дає суперадмін каналу), бот публікує від імені суперадміна.
-- Підключення — командою /viber <токен> в особистому чаті з ботом.
create table if not exists public.lw_viber (
  grp text primary key,
  token text not null,
  from_id text not null,
  name text not null default '',
  by_acc text,
  updated_at timestamptz not null default now()
);
alter table public.lw_viber enable row level security;
revoke all on public.lw_viber from anon, authenticated;
