-- Lider Work у Telegram: акаунти лідерів, вхід через бота, дані кожного акаунта на сервері.
-- Усі таблиці закриті RLS без політик: читає й пише лише Edge Function `lider` (service role).

-- Акаунти. Пароль задає той, хто першим увійде в акаунт; зберігається лише хеш PBKDF2.
create table if not exists public.lw_accounts (
  id text primary key,
  role text not null,               -- m1 | m2 | pr
  label text not null,
  sort int not null default 0,
  pass_hash text not null default '',
  pass_salt text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.lw_accounts (id, role, label, sort) values
  ('m1-1', 'm1', 'Лідер магазину 1 · Акаунт 1', 11),
  ('m1-2', 'm1', 'Лідер магазину 1 · Акаунт 2', 12),
  ('m2-1', 'm2', 'Лідер магазину 2 · Акаунт 1', 21),
  ('m2-2', 'm2', 'Лідер магазину 2 · Акаунт 2', 22),
  ('pr-a', 'pr', 'Лідер продукції · Зміна A', 31),
  ('pr-b', 'pr', 'Лідер продукції · Зміна B', 32),
  ('pr-c', 'pr', 'Лідер продукції · Зміна C', 33)
on conflict (id) do update set role = excluded.role, label = excluded.label, sort = excluded.sort;

-- Який Telegram-користувач у який акаунт увійшов
create table if not exists public.lw_links (
  tg_id bigint primary key,
  acc text not null references public.lw_accounts(id) on delete cascade,
  username text not null default '',
  linked_at timestamptz not null default now()
);

-- Розмова з ботом: на якому кроці входу людина, спроби пароля, блокування
create table if not exists public.lw_bot (
  tg_id bigint primary key,
  step text not null default '',     -- '' | pass:<acc> | new:<acc> | new2:<acc>
  tmp_hash text not null default '',
  tmp_salt text not null default '',
  fails int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

-- Сесії застосунку (у базі лише SHA-256 токена)
create table if not exists public.lw_sessions (
  token_hash text primary key,
  acc text not null references public.lw_accounts(id) on delete cascade,
  tg_id bigint,
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create index if not exists lw_sessions_acc on public.lw_sessions(acc);

-- Дані застосунку: увесь стан акаунта одним JSON, rev росте з кожним збереженням
create table if not exists public.lw_state (
  acc text primary key references public.lw_accounts(id) on delete cascade,
  data jsonb not null,
  rev bigint not null default 1,
  updated_at timestamptz not null default now()
);

-- Невдалі спроби входу через сайт (за акаунтом)
create table if not exists public.lw_web_fails (
  acc text primary key references public.lw_accounts(id) on delete cascade,
  fails int not null default 0,
  locked_until timestamptz
);

alter table public.lw_accounts enable row level security;
alter table public.lw_links enable row level security;
alter table public.lw_bot enable row level security;
alter table public.lw_sessions enable row level security;
alter table public.lw_state enable row level security;
alter table public.lw_web_fails enable row level security;
revoke all on public.lw_accounts, public.lw_links, public.lw_bot, public.lw_sessions, public.lw_state, public.lw_web_fails from anon, authenticated;

-- Telegram-акаунти, які вже входили в акаунт паролем: далі вхід без пароля
create table if not exists public.lw_trusted (
  tg_id bigint not null,
  acc text not null references public.lw_accounts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (tg_id, acc)
);
alter table public.lw_trusted enable row level security;
revoke all on public.lw_trusted from anon, authenticated;

-- Додаткові розділи акаунта (slot 'mw' = Magazyn weekend, лише для ролей m1/m2)
create table if not exists public.lw_slots (
  acc text not null references public.lw_accounts(id) on delete cascade,
  slot text not null,
  data jsonb not null,
  rev bigint not null default 1,
  updated_at timestamptz not null default now(),
  primary key (acc, slot)
);
alter table public.lw_slots enable row level security;
revoke all on public.lw_slots from anon, authenticated;
