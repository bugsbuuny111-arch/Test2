-- Налаштування сервера (напр. master — сіль:хеш пароля розробника). Лише для edge-функції.
create table if not exists public.lw_conf (
  k text primary key,
  v text not null default ''
);
alter table public.lw_conf enable row level security;
revoke all on public.lw_conf from anon, authenticated;
