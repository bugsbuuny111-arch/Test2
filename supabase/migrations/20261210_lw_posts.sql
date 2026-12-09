-- Надіслані в групу/канал списки (за днем і зміною генератора): щоб повторне «Скопіювати»
-- зі зміненим списком редагувало повідомлення в Telegram і надсилало «Зміни ‼️».
create table if not exists public.lw_posts (
  grp text not null,
  key text not null,
  text text not null,
  tg_chat bigint,
  tg_msg bigint,
  updated_at timestamptz not null default now(),
  primary key (grp, key)
);
alter table public.lw_posts enable row level security;
revoke all on public.lw_posts from anon, authenticated;
