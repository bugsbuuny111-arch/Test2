-- Telegram-група магазину: сюди бот надсилає списки з генератора після «Скопіювати».
-- Прив'язка — командою /group у самій групі (від лідера, який увійшов у бота).
create table if not exists public.lw_groups (
  grp text primary key,
  chat_id bigint not null,
  title text not null default '',
  by_acc text,
  updated_at timestamptz not null default now()
);
alter table public.lw_groups enable row level security;
revoke all on public.lw_groups from anon, authenticated;
