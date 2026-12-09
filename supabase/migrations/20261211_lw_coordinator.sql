-- Координатор: окремий акаунт (вхід через бота, як у лідерів). Вписує вихідні людей, свята для всіх
-- і склад людей магазинів 1, 2 та змін продукції A, B, C. Записи координатора — у data.co кожного місця.
insert into public.lw_accounts (id, role, label, sort) values ('co-1', 'co', 'Координатор', 90)
on conflict (id) do update set role = excluded.role, label = excluded.label, sort = excluded.sort;
