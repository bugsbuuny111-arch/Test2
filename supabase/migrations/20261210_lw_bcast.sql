-- Розсилки координатора: текст, куди надіслано і результат (для історії у вкладці «Чати»).
create table if not exists public.lw_bcast (
  id bigserial primary key,
  text text not null,
  places jsonb not null default '[]',
  res jsonb not null default '{}',
  bot int not null default 0,
  at timestamptz not null default now()
);
alter table public.lw_bcast enable row level security;
revoke all on public.lw_bcast from anon, authenticated;
