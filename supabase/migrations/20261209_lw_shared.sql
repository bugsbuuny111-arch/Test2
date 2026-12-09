-- Спільні дані магазину: «Впущання» і «Працівники» однакові для обох акаунтів магазину 1 (і магазину 2).
-- «Мої години» лишаються в lw_state кожного акаунта.
alter table public.lw_accounts add column if not exists grp text;
update public.lw_accounts set grp = role where role in ('m1', 'm2');

create table if not exists public.lw_shared (
  grp text primary key,
  data jsonb not null default '{}'::jsonb,
  rev bigint not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.lw_shared enable row level security;
revoke all on public.lw_shared from anon, authenticated;

-- Атомарно застосовує зміни одного телефона: set — ключі цілком, del — видалені ключі,
-- nu/nd — змінені й видалені нотатки впущання (за id), щоб два лідери не затирали одне одного.
create or replace function public.lw_shared_patch(p_grp text, p_patch jsonb)
returns table (sprev bigint, srev bigint)
language plpgsql security definer set search_path = public as $$
declare
  d jsonb; r bigint; n jsonb;
  ups jsonb := coalesce(p_patch->'nu', '[]'::jsonb);
  dels jsonb := coalesce(p_patch->'nd', '[]'::jsonb);
begin
  insert into lw_shared (grp) values (p_grp) on conflict do nothing;
  select s.data, s.rev into d, r from lw_shared s where s.grp = p_grp for update;
  d := d || coalesce(p_patch->'set', '{}'::jsonb);
  if jsonb_typeof(p_patch->'del') = 'array' then
    d := d - array(select jsonb_array_elements_text(p_patch->'del'));
  end if;
  if jsonb_array_length(ups) > 0 or jsonb_array_length(dels) > 0 then
    select coalesce(jsonb_agg(coalesce(u.v, e.v) order by e.i), '[]'::jsonb) into n
    from jsonb_array_elements(coalesce(d->'n', '[]'::jsonb)) with ordinality e(v, i)
    left join lateral (select x as v from jsonb_array_elements(ups) x where x->'id' = e.v->'id' limit 1) u on true
    where not exists (select 1 from jsonb_array_elements(dels) y where y = e.v->'id');
    n := n || coalesce((select jsonb_agg(x) from jsonb_array_elements(ups) x
      where not exists (select 1 from jsonb_array_elements(coalesce(d->'n', '[]'::jsonb)) e where e->'id' = x->'id')), '[]'::jsonb);
    d := jsonb_set(d, '{n}', n);
  end if;
  update lw_shared s set data = d, rev = r + 1, updated_at = now() where s.grp = p_grp;
  return query select r, r + 1;
end $$;
revoke all on function public.lw_shared_patch(text, jsonb) from public, anon, authenticated;
