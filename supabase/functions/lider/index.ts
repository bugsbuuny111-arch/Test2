import { createClient } from "npm:@supabase/supabase-js@2.45.4";

// Telegram-бот «Lider Work».
//  POST від Telegram (вебхук, заголовок X-Telegram-Bot-Api-Secret-Token) — вхід в акаунт, меню
//  ?setup=1                                — зареєструвати вебхук, команди, кнопку мінізастосунку
//  {kind:'accounts'}                       — список акаунтів (для екрана входу)
//  {kind:'tg_login', initData}             — вхід у мінізастосунок без пароля, якщо цей Telegram уже увійшов у боті
//  {kind:'tg_pick', initData, acc}        — вхід без пароля в акаунт, у який цей Telegram уже входив
//  {kind:'login', acc, pass, initData?}    — вхід паролем (і привʼязка Telegram, якщо є initData)
//  {kind:'load'|'save'|'logout', token}    — дані акаунта; зі slot:'mw' — Magazyn weekend (лише магазин 1/2)
//  Магазин 1 і магазин 2: «Впущання» і «Працівники» спільні для обох акаунтів магазину (lw_shared),
//  у lw_state акаунта — лише «Мої години» (ключі PERS). save: data — особисте, sp — зміни спільного.
//  {kind:'group'|'gsend', token, text}    — Telegram-група магазину (/group у групі): назва / надіслати список
//  {kind:'pdf', token, name, b64}          — надіслати PDF-звіт у чат з ботом
//  {kind:'fxh'|'fx_add', token}          — люди з фіксованими годинами «(14-22)»: перехід з 14-18 одного магазину в 18-22 іншого
//  {kind:'prl', token}                    — магазин: люди всіх змін продукції (для групи «Запас»); buf віддає продукції ще й zap — дні її людей на магазині
//  Координатор (роль co, koordynator.html): co_load — люди (з впущанням для статистики) і вихідні всіх магазинів і змін;
//  co_off / co_w / co_p — вихідний людини, склад людей місця, дані людини (камізелька, шафка, EJE, BHP). Записує прямо в дані
//  лідерів (o, w) і тримає свої записи в data.co, щоб старий телефон лідера їх не затер.
// Токен бота — секрет LIDER_BOT_TOKEN у Supabase → Edge Functions → Secrets.

const TOKEN = (Deno.env.get("LIDER_BOT_TOKEN") || "").trim().replace(/^["']|["']$/g, "").replace(/^bot/i, "").trim();
const SB_URL = Deno.env.get("SUPABASE_URL")!;
const APP = "https://bugsbuuny111-arch.github.io/Test2/";
// «Мої години» та особисті налаштування — у кожного свої; решта даних магазину спільна
const PERS = new Set(["rate", "e", "me", "me2", "nt", "ntS", "ntP", "nts", "nst", "ntd", "nfs", "cpo", "rpo", "wco", "s7m", "s7d"]);
// deno-lint-ignore no-explicit-any
type Rec = Record<string, any>;
const SESSION_DAYS = 60, MAX_FAILS = 5, LOCK_MIN = 15;

const sb = createClient(SB_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

// ───────── Telegram API ─────────
// deno-lint-ignore no-explicit-any
async function tg(method: string, body: Record<string, any>) {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({ ok: false, description: "bad json" }));
  if (!j.ok && !/message is not modified/.test(j.description || "")) console.error(method, j.description);
  return j;
}
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const rnd = (n: number) => hex(crypto.getRandomValues(new Uint8Array(n)).buffer);
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
async function hmac(key: ArrayBuffer | Uint8Array, msg: string) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(msg));
}
async function hookSecret() { return (await sha("lider-webhook:" + TOKEN)).slice(0, 48); }
async function pbkdf2(pass: string, salt: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(pass), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 }, k, 256));
}
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
// Пароль розробника (lw_conf.master = "сіль:хеш" PBKDF2, лише в базі): входить у будь-який акаунт, не змінює пароль лідера
// і не запам'ятовує Telegram (наступного разу знову спитає пароль).
async function isMaster(pass: string) {
  if (!pass) return false;
  const { data } = await sb.from("lw_conf").select("v").eq("k", "master").maybeSingle();
  const [salt, hash] = String(data?.v || "").split(":");
  if (!salt || !hash || !pass) return false;
  const ok = same(await pbkdf2(pass, salt), hash);
  if (ok) console.log("master login");
  return ok;
}
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ───────── Акаунти ─────────
type Acc = { id: string; role: string; grp?: string | null; label: string; sort: number; pass_hash: string; pass_salt: string };
const ROLES: [string, string][] = [["m1", "🏬 Лідер магазину 1"], ["m2", "🏬 Лідер магазину 2"], ["pr", "🏭 Лідер продукції"], ["co", "🗂 Координатор"]];
const appFor = (role: string) => APP + (role === "pr" ? "produkcja.html" : role === "co" ? "koordynator.html" : "");
async function accounts(): Promise<Acc[]> {
  const { data, error } = await sb.from("lw_accounts").select("*").order("sort");
  if (error) throw error;
  return data as Acc[];
}
async function account(id: string): Promise<Acc | null> {
  const { data } = await sb.from("lw_accounts").select("*").eq("id", id).maybeSingle();
  return data as Acc | null;
}
const short = (a: Acc) => a.label.replace(/^.*·\s*/, "");

async function newSession(acc: string, tgId: number | null) {
  const token = rnd(32);
  const ins = await sb.from("lw_sessions").insert({ token_hash: await sha(token), acc, tg_id: tgId });
  if (ins.error) throw ins.error;
  return token;
}
async function sessionOf(token: string) {
  if (!token || token.length < 32) return null;
  const h = await sha(token);
  const { data } = await sb.from("lw_sessions").select("acc, tg_id, last_seen").eq("token_hash", h).maybeSingle();
  if (!data) return null;
  if (Date.now() - new Date(data.last_seen).getTime() > SESSION_DAYS * 864e5) { await sb.from("lw_sessions").delete().eq("token_hash", h); return null; }
  if (Date.now() - new Date(data.last_seen).getTime() > 3600e3) await sb.from("lw_sessions").update({ last_seen: new Date().toISOString() }).eq("token_hash", h);
  return data as { acc: string; tg_id: number | null };
}
async function loginResult(a: Acc, tgId: number | null) {
  return { token: await newSession(a.id, tgId), acc: a.id, role: a.role, label: a.label };
}

// ───────── Бот: кроки входу ─────────
type Btn = { text: string; callback_data?: string; web_app?: { url: string } };
const kb = (rows: Btn[][]) => ({ inline_keyboard: rows });
// deno-lint-ignore no-explicit-any
async function show(chat: number, text: string, markup?: any, editId?: number) {
  const base = { chat_id: chat, text, parse_mode: "HTML", reply_markup: markup, link_preview_options: { is_disabled: true } };
  if (editId) { const r = await tg("editMessageText", { ...base, message_id: editId }); if (r.ok || /not modified/.test(r.description || "")) return; }
  await tg("sendMessage", base);
}
async function botRow(id: number) {
  const { data } = await sb.from("lw_bot").select("*").eq("tg_id", id).maybeSingle();
  return data || { tg_id: id, step: "", tmp_hash: "", tmp_salt: "", fails: 0, locked_until: null };
}
// deno-lint-ignore no-explicit-any
const setBot = (id: number, v: Record<string, any>) => sb.from("lw_bot").upsert({ tg_id: id, ...v, updated_at: new Date().toISOString() });
async function linkOf(id: number) {
  const { data } = await sb.from("lw_links").select("acc").eq("tg_id", id).maybeSingle();
  return data ? await account(data.acc) : null;
}

// Telegram, який хоч раз увійшов паролем, далі входить у цей акаунт без пароля
async function trusted(id: number, acc: string) {
  const { data } = await sb.from("lw_trusted").select("acc").eq("tg_id", id).eq("acc", acc).maybeSingle();
  return !!data;
}
async function trustedList(id: number) {
  const { data } = await sb.from("lw_trusted").select("acc").eq("tg_id", id);
  return (data || []).map((x) => x.acc as string);
}
const trust = (id: number, acc: string) => sb.from("lw_trusted").upsert({ tg_id: id, acc });

async function roles(chat: number, editId?: number) {
  await setBot(chat, { step: "", tmp_hash: "", tmp_salt: "" });
  await show(chat, "<b>Lider Work</b> ⏱️\n\nЩоб почати, увійди в свій акаунт.\nХто ти?",
    kb([...ROLES.map(([r, t]) => [{ text: t, callback_data: "r:" + r }])]), editId);
}
async function pickAcc(chat: number, role: string, editId?: number) {
  const L = (await accounts()).filter((a) => a.role === role), T = await trustedList(chat);
  const nm = (a: Acc) => (a.pass_hash && T.includes(a.id) ? "🔓 " : "") + short(a);
  const title = ROLES.find((r) => r[0] === role)?.[1] || "";
  const q = role === "pr" ? "Обери свою зміну:" : "Обери акаунт:";
  const rows: Btn[][] = role === "pr" ? [L.map((a) => ({ text: nm(a), callback_data: "a:" + a.id }))] : L.map((a) => [{ text: nm(a), callback_data: "a:" + a.id }]);
  rows.push([{ text: "← Назад", callback_data: "back" }]);
  await show(chat, `<b>${esc(title)}</b>\n${q}`, kb(rows), editId);
}
async function askPass(chat: number, a: Acc, editId?: number) {
  const first = !a.pass_hash;
  await setBot(chat, { step: (first ? "new:" : "pass:") + a.id, tmp_hash: "", tmp_salt: "" });
  await show(chat, first
    ? `<b>${esc(a.label)}</b>\n\nЦе перший вхід в акаунт. Придумай пароль (щонайменше 4 символи) і надішли його повідомленням.\n\n<i>Повідомлення з паролем я одразу видалю з чату.</i>`
    : `<b>${esc(a.label)}</b>\n\n🔒 Введи пароль і надішли його повідомленням.`,
    kb([[{ text: "← Назад", callback_data: "r:" + a.role }]]), editId);
}
async function askChange(chat: number, editId?: number) {
  const a = await linkOf(chat);
  if (!a) return show(chat, "Спершу увійди в акаунт: /start", undefined, editId);
  await setBot(chat, { step: "cur:" + a.id, tmp_hash: "", tmp_salt: "" });
  await show(chat, `🔑 <b>Зміна пароля</b> · ${esc(a.label)}\n\nНадішли <b>поточний пароль</b>.\n<i>Повідомлення з паролями я одразу видаляю з чату. Після зміни всі інші телефони вийдуть з акаунта.</i>`,
    kb([[{ text: "✖️ Скасувати", callback_data: "pwx" }]]), editId);
}
async function menu(chat: number, a: Acc, editId?: number, hello = "") {
  await show(chat, `${hello}Ти увійшов як <b>${esc(a.label)}</b>.\n\n` + (a.role === "co"
    ? "Натисни «Відкрити панель координатора»: тут вписуються вихідні людей і склад магазинів та змін, є повна інформація про працівників і експорт в Excel. Лідери отримають повідомлення в боті."
    : "Натисни «Відкрити Lider Work» — застосунок відкриється прямо в Telegram, з твоїми даними."),
    kb([
      [{ text: a.role === "co" ? "🗂 Відкрити панель координатора" : "⏱️ Відкрити Lider Work", web_app: { url: appFor(a.role) } }],
      [{ text: "🔄 Змінити акаунт", callback_data: "switch" }, { text: "🚪 Вийти", callback_data: "logout" }],
      [{ text: "🔑 Змінити пароль", callback_data: "pw" }],
    ]), editId);
}
async function logout(id: number) {
  await sb.from("lw_links").delete().eq("tg_id", id);
  await sb.from("lw_sessions").delete().eq("tg_id", id);
}

// ───────── Група магазину: сюди йдуть списки з генератора ─────────
const GRP_NAME: Record<string, string> = { m1: "Магазин 1", m2: "Магазин 2" };
// Куди йдуть списки: магазин — його група (grp), зміна продукції — свій акаунт (Viber-канал зміни)
const CH_NAME: Record<string, string> = { ...GRP_NAME, "pr-a": "Продукція · A", "pr-b": "Продукція · B", "pr-c": "Продукція · C", info: "Informacja (вихідні, відпустки)", inv: "Inwentaryzacja (інвентар)" };
// Канали координатора: підключає координатор командою /viber info|inv ТОКЕН
const CO_CH = ["info", "inv"];
const chanOf = (a: Acc | null) => a?.grp && GRP_NAME[a.grp] ? a.grp : a?.role === "pr" && CH_NAME[a.id] ? a.id : null;
// deno-lint-ignore no-explicit-any
async function onGroup(m: any) {
  const chat = m.chat.id as number;
  if (m.migrate_to_chat_id) { await sb.from("lw_groups").update({ chat_id: m.migrate_to_chat_id }).eq("chat_id", chat); return; }
  const cmd = String(m.text || "").trim().match(/^\/(group|ungroup)(@\w+)?$/i)?.[1]?.toLowerCase();
  if (!cmd || !m.from) return;
  if (cmd === "ungroup") {
    const { data } = await sb.from("lw_groups").delete().eq("chat_id", chat).select("grp");
    return tg("sendMessage", { chat_id: chat, text: data?.length ? "Групу відвʼязано. Списки сюди більше не надходитимуть." : "Ця група ні до чого не привʼязана." });
  }
  const a = await linkOf(m.from.id);
  if (!a) return tg("sendMessage", { chat_id: chat, text: "Спершу увійди в свій акаунт у особистому чаті з ботом, а тоді напиши /group тут ще раз." });
  if (!a.grp || !GRP_NAME[a.grp]) return tg("sendMessage", { chat_id: chat, text: "Групу можна привʼязати лише лідерам магазину 1 і магазину 2." });
  const up = await sb.from("lw_groups").upsert({ grp: a.grp, chat_id: chat, title: String(m.chat.title || ""), by_acc: a.id, updated_at: new Date().toISOString() });
  if (up.error) throw up.error;
  await tg("sendMessage", { chat_id: chat, text: `✅ Групу привʼязано: ${GRP_NAME[a.grp]}.\nПісля «Скопіювати» в генераторі змін список надходитиме сюди.` });
}
// Бота додали в групу/канал: якщо додав лідер магазину, що увійшов у бота, — привʼязуємо одразу
// deno-lint-ignore no-explicit-any
async function onMember(u: any) {
  const chat = u.chat, st = u.new_chat_member?.status, old = u.old_chat_member?.status;
  console.log("my_chat_member", chat?.type, old, "->", st);
  if (!chat || chat.type === "private") return;
  if (st === "left" || st === "kicked") { await sb.from("lw_groups").delete().eq("chat_id", chat.id); return; }
  if (st !== "member" && st !== "administrator") return;
  const a = u.from ? await linkOf(u.from.id) : null;
  if (a?.grp && GRP_NAME[a.grp]) {
    const { data: g } = await sb.from("lw_groups").select("chat_id").eq("grp", a.grp).maybeSingle();
    if (g?.chat_id === chat.id) return;
    const up = await sb.from("lw_groups").upsert({ grp: a.grp, chat_id: chat.id, title: String(chat.title || ""), by_acc: a.id, updated_at: new Date().toISOString() });
    if (up.error) throw up.error;
    await tg("sendMessage", { chat_id: chat.id, text: `✅ Групу привʼязано: ${GRP_NAME[a.grp]}.\nПісля «Скопіювати» в генераторі змін список надходитиме сюди.` });
  } else if (old === "left" || old === "kicked") {
    await tg("sendMessage", { chat_id: chat.id, text: "Привіт! Щоб сюди надходили списки, лідер магазину (який увійшов у бота) має написати тут /group@FinansManeger_bot." });
  }
}
// ───────── Viber-канал (Channel Post API) ─────────
// deno-lint-ignore no-explicit-any
async function vb(token: string, method: string, body: Record<string, any>) {
  const r = await fetch(`https://chatapi.viber.com/pa/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json", "X-Viber-Auth-Token": token }, body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({ status: -1, status_message: "bad json" }));
  if (j.status !== 0) console.error("viber", method, j.status, j.status_message);
  return j;
}
async function viberConnect(chat: number, a: Acc, g: string, token: string) {
  const hook = await vb(token, "set_webhook", { url: `${SB_URL}/functions/v1/lider?viber=1` });
  if (hook.status !== 0) return show(chat, `❌ Viber не прийняв токен (${esc(hook.status_message || hook.status)}). Перевір, що токен скопійовано повністю з «Інструменти розробника» каналу.`);
  const info = await vb(token, "get_account_info", {});
  if (info.status !== 0) return show(chat, `❌ Не вдалося прочитати канал (${esc(info.status_message || info.status)}).`);
  // deno-lint-ignore no-explicit-any
  const sa = (info.members || []).find((m: any) => m.role === "superadmin") || (info.members || [])[0];
  if (!sa?.id) return show(chat, "❌ Не знайшов суперадміна каналу. Токен має взяти саме суперадмін (творець) каналу.");
  const t = await vb(token, "post", { from: sa.id, type: "text", text: `✅ Канал підключено до Lider Work (${CH_NAME[g] || info.name || g}).` + (CO_CH.includes(g) || XCH.test(g) ? "" : " Сюди надходитимуть списки з генератора змін.") });
  if (t.status !== 0) return show(chat, `❌ Тестове повідомлення не надіслалось (${esc(t.status_message || t.status)}).`);
  const up = await sb.from("lw_viber").upsert({ grp: g, token, from_id: sa.id, name: String(info.name || ""), by_acc: a.id, updated_at: new Date().toISOString() });
  if (up.error) throw up.error;
  await show(chat, `✅ Viber-канал <b>${esc(info.name || "")}</b> підключено до ${CH_NAME[g] || "Lider Work"}.\n` + (CO_CH.includes(g) || XCH.test(g) ? `\nВідключити: /unviber ${g}` : `Після «📤 Опублікувати у Вайбер» в генераторі змін список піде у цей канал.\n\nВідключити: /unviber`));
}
const CHG = "Зміни ‼️";
type Prev = { text: string; tg_chat: number | null; tg_msg: number | null } | null;
// Адміни Viber-каналу: від імені будь-кого з них можна публікувати (ім'я й фото в пості — його)
// deno-lint-ignore no-explicit-any
async function vAdmins(grp: string): Promise<{ id: string; name: string; role: string }[]> {
  const { data: v } = await sb.from("lw_viber").select("token").eq("grp", grp).maybeSingle();
  if (!v) return [];
  const info = await vb(v.token, "get_account_info", {});
  // deno-lint-ignore no-explicit-any
  return info.status === 0 ? (info.members || []).filter((m: any) => m?.id && (m.role === "superadmin" || m.role === "admin")).map((m: any) => ({ id: String(m.id), name: String(m.name || ""), role: String(m.role) })) : [];
}
async function sendViber(grp: string, text: string, prev: Prev, from = "") {
  const { data: v } = await sb.from("lw_viber").select("token, from_id, name").eq("grp", grp).maybeSingle();
  if (!v) return null;
  // Viber не дає боту каналу редагувати чи видаляти пости (API вміє лише публікувати) — новий список з позначкою в кінці
  const r = await vb(v.token, "post", { from: from || v.from_id, type: "text", text: prev ? text.slice(0, 6980) + "\n\n" + CHG : text.slice(0, 7000) });
  return r.status === 0 ? { ok: true } : { error: "Viber: " + (r.status_message || r.status) };
}
// key — день і зміна генератора: повторне надсилання того самого списку зі змінами
// редагує повідомлення в Telegram і відповідає на нього «Зміни ‼️», у Viber — новий пост
async function sendGroup(grp: string, text: string, key = "", from = "") {
  let prev: Prev = null;
  if (key) {
    const { data } = await sb.from("lw_posts").select("text, tg_chat, tg_msg").eq("grp", grp).eq("key", key).maybeSingle();
    prev = data as Prev;
    if (prev && prev.text === text) return { ok: true, same: true };
  }
  const [t, v] = await Promise.all([sendTg(grp, text, prev), sendViber(grp, text, prev, from)]);
  if (!t && !v) return { none: true };
  const sent = [t?.ok && "Telegram", v?.ok && "Viber"].filter(Boolean);
  const errs = [t?.error, v?.error].filter(Boolean);
  if (!sent.length) return { error: errs.join("; ") };
  if (key) {
    await sb.from("lw_posts").upsert({ grp, key, text, tg_chat: t?.chat ?? prev?.tg_chat ?? null, tg_msg: t?.msg ?? prev?.tg_msg ?? null, updated_at: new Date().toISOString() });
    await sb.from("lw_posts").delete().lt("updated_at", new Date(Date.now() - 21 * 864e5).toISOString());
  }
  return { ok: true, sent, changed: !!prev, warn: errs.length ? errs.join("; ") : undefined };
}
async function sendTg(grp: string, text: string, prev: Prev): Promise<{ ok?: boolean; error?: string; chat?: number; msg?: number } | null> {
  const { data: g } = await sb.from("lw_groups").select("chat_id, title").eq("grp", grp).maybeSingle();
  if (!g) return null;
  if (prev?.tg_msg && prev.tg_chat === g.chat_id && text.length <= 4000) {
    const e = await tg("editMessageText", { chat_id: g.chat_id, message_id: prev.tg_msg, text, link_preview_options: { is_disabled: true } });
    if (e.ok) {
      await tg("sendMessage", { chat_id: g.chat_id, text: CHG, reply_parameters: { message_id: prev.tg_msg, allow_sending_without_reply: true } });
      return { ok: true, chat: g.chat_id, msg: prev.tg_msg };
    }
  }
  if (prev) text = CHG + "\n\n" + text;
  // Telegram приймає до 4096 символів — довгий текст ділимо по рядках
  const parts: string[] = [];
  let cur = "";
  for (const line of text.split("\n")) {
    if (cur && (cur + "\n" + line).length > 4000) { parts.push(cur); cur = ""; }
    cur = cur ? cur + "\n" + line : line.slice(0, 4000);
  }
  if (cur) parts.push(cur);
  let first = 0;
  for (const t of parts) {
    const r = await tg("sendMessage", { chat_id: g.chat_id, text: t, link_preview_options: { is_disabled: true } });
    if (!r.ok) {
      if (/kicked|not found|not a member|deactivated/i.test(r.description || "")) await sb.from("lw_groups").delete().eq("grp", grp);
      return { error: "Telegram: " + (r.description || "помилка") };
    }
    if (!first) first = r.result?.message_id || 0;
  }
  return { ok: true, chat: g.chat_id, msg: parts.length === 1 ? first : undefined };
}

// ───────── Координатор: вихідні, свята і склад людей для всіх магазинів і змін ─────────
const PLACES: { id: string; name: string; shared: boolean }[] = [
  { id: "m1", name: "Магазин 1", shared: true }, { id: "m2", name: "Магазин 2", shared: true },
  { id: "pr-a", name: "Продукція · A", shared: false }, { id: "pr-b", name: "Продукція · B", shared: false }, { id: "pr-c", name: "Продукція · C", shared: false },
  { id: "dur", name: "DUR", shared: true },   // лише координатор (лідера немає)
];
const placeOf = (id: string) => PLACES.find((p) => p.id === id);
const CHATS = ["m1", "m2", "pr-a", "pr-b", "pr-c"];   // місця, у яких є чати (DUR — без лідера й каналу)
const isoDay = (d: Date) => d.toISOString().slice(0, 10);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const fdm = (d: string) => +d.slice(8, 10) + "." + d.slice(5, 7);
const fRange = (a: string, b: string) => a === b ? fdm(a) : fdm(a) + "–" + fdm(b);
async function placeGet(p: { id: string; shared: boolean }) {
  const { data } = await sb.from(p.shared ? "lw_shared" : "lw_state").select("data, rev").eq(p.shared ? "grp" : "acc", p.id).maybeSingle();
  return { data: (data?.data ?? null) as Rec | null, rev: Number(data?.rev ?? 0) };
}
// Змінити дані місця (оптимістично: оновлюємо, лише якщо rev не змінився, інакше пробуємо ще раз)
async function placeMod(p: { id: string; shared: boolean }, fn: (d: Rec, co: Rec, next: number) => void | false) {
  const t = p.shared ? "lw_shared" : "lw_state", k = p.shared ? "grp" : "acc";
  for (let i = 0; i < 6; i++) {
    const cur = await placeGet(p), next = cur.rev + 1;
    const d: Rec = structuredClone(cur.data ?? (p.shared ? { w: "" } : {}));
    const co: Rec = d.co && typeof d.co === "object" ? d.co : {};
    for (const x of ["o", "hol", "rm", "hrm"]) if (!co[x] || typeof co[x] !== "object") co[x] = {};
    const old = isoDay(new Date(Date.now() - 40 * 864e5));   // старі «скасовано» більше не потрібні
    for (const kk of Object.keys(co.rm)) { for (const dd of Object.keys(co.rm[kk])) if (dd < old) delete co.rm[kk][dd]; if (!Object.keys(co.rm[kk]).length) delete co.rm[kk]; }
    for (const dd of Object.keys(co.hrm)) if (dd < old) delete co.hrm[dd];
    if (fn(d, co, next) === false) return null;
    d.co = co;
    const now = new Date().toISOString();
    if (!cur.data) {
      const ins = await sb.from(t).insert({ [k]: p.id, data: d, rev: next, updated_at: now });
      if (!ins.error) return d;
      continue;
    }
    const { data: up, error } = await sb.from(t).update({ data: d, rev: next, updated_at: now }).eq(k, p.id).eq("rev", cur.rev).select("rev");
    if (error) throw error;
    if (up && up.length) return d;
  }
  throw new Error("Дані саме змінюються — спробуй ще раз");
}
// Повідомлення лідерам місць у чат з ботом
const fRangeY = (a: string, b: string) => { const f = (d: string) => d.slice(8, 10) + "." + d.slice(5, 7); return a === b ? f(a) : f(a) + "–" + f(b); };
const plNames = (ids: string[]) => ids.map((id) => placeOf(id)?.name || id).join(", ");
// Пост у Viber-канал координатора «Informacja» (вихідні, відпустки); не підключено — нічого
async function infoPost(text: string) { try { await sendViber("info", text, null); } catch (e) { console.error("infoPost", e); } }
// Telegram усім координаторам
async function coTg(text: string) {
  if (!TOKEN) return 0;
  const cos = (await accounts()).filter((a) => a.role === "co").map((a) => a.id);
  if (!cos.length) return 0;
  const { data: ln } = await sb.from("lw_links").select("tg_id").in("acc", cos);
  let n = 0;
  for (const id of [...new Set((ln || []).map((l) => l.tg_id))]) { const r = await tg("sendMessage", { chat_id: id, text, parse_mode: "HTML", reply_markup: kb([[{ text: "🗂 Відкрити панель координатора", web_app: { url: appFor("co") } }]]) }); if (r.ok) n++; }
  return n;
}
// ───────── Склад (бета): позиції координатора, видачі лідерів, пост у канал «Inwentaryzacja», сповіщення «закінчується» ─────────
type InvIt = { id: string; n: string; q: number; min: number; u: string; sz?: Record<string, number>; t?: string; dp?: string };   // dp: для кого — "m" магазин, "p" продукція, "mp"/порожньо — всім   // t: "key" — ключ (без залишку, лише номер), "vest" — камізелька (номер при видачі в магазині)   // sz — залишок по розмірах (тоді q = сума)
type InvLog = { at: string; kind: string; it: string; n: string; q: number; size?: string; num?: string; to?: string; by?: string; pl?: string; note?: string; left?: number };
async function invGet(): Promise<{ items: InvIt[]; log: InvLog[] }> {
  const { data } = await sb.from("lw_conf").select("v").eq("k", "inv").maybeSingle();
  try { const j = JSON.parse(data?.v || "{}"); return { items: Array.isArray(j.items) ? j.items : [], log: Array.isArray(j.log) ? j.log : [] }; } catch { return { items: [], log: [] }; }
}
async function invPut(x: { items: InvIt[]; log: InvLog[] }) {
  const r = await sb.from("lw_conf").upsert({ k: "inv", v: JSON.stringify({ items: x.items, log: x.log.slice(0, 1500) }) });
  if (r.error) throw r.error;
}
const invNum = (v: unknown) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(100000, n)) : 0; };
const invSz = (v: unknown) => { const o: Record<string, number> = {}; if (v && typeof v === "object") for (const [k, n] of Object.entries(v as Rec).slice(0, 30)) { const key = String(k).trim().slice(0, 12); if (key) o[key] = invNum(n); } return o; };
const invSum = (it: InvIt) => { if (it.sz && Object.keys(it.sz).length) it.q = Object.values(it.sz).reduce((a, b) => a + b, 0); else delete it.sz; };
const invDp = (v: unknown) => { const t = String(v || ""); return (t.includes("m") ? "m" : "") + (t.includes("p") ? "p" : ""); };
const invVest = (v: string) => /^lider$/i.test(v) ? "Lider" : /^\d{1,6}$/.test(v) ? v : "";
const titleN = (k: string) => k.replace(/(^|[\s-])(\p{L})/gu, (_m, a, b) => a + b.toUpperCase());
// Хто зараз має камізельку / ключ — з карток людей у магазинах і на продукції (лише ті, хто є в списку)
async function invHeld() {
  const [sh, st] = await Promise.all([sb.from("lw_shared").select("grp, data"), sb.from("lw_state").select("acc, data").like("acc", "pr-%")]);
  const rows = [...(sh.data || []).map((r) => ({ id: r.grp as string, d: r.data as Rec })), ...(st.data || []).map((r) => ({ id: r.acc as string, d: r.data as Rec }))];
  const vest: Rec[] = [], key: Rec[] = [];
  for (const { id, d } of rows) {
    if (!d) continue;
    const w = String(d.w || "").toLowerCase();
    for (const [f, arr] of [["vest", vest], ["ky", key]] as [string, Rec[]][]) {
      for (const [k, v] of Object.entries((d[f] && typeof d[f] === "object" ? d[f] : {}) as Rec)) {
        let num = String(v ?? "").trim();
        if (f === "vest") num = invVest(num);
        if (!num || !k || !w.includes(k)) continue;
        arr.push({ num, n: titleN(k), pl: id });
      }
    }
  }
  return { vest, key };
}
// Журнал для пошуку «чиє це»: номер ключа / камізельки / печатки вписали в картку або прибрали з неї (без поста у Viber)
async function cardLog(pid: string, oldD: Rec | null | undefined, newD: Rec | null | undefined, by: string) {
  try {
    if (!oldD || !newD) return;
    const F: [string, string, (d: Rec) => Rec][] = [["vest", "Камізельки", (d) => d.vest || {}], ["ky", "Ключ від шафки", (d) => d.ky || {}],
      ["pc", "Печатка", (d) => Object.fromEntries(Object.entries((d.bhp || {}) as Rec).map(([k, v]) => [k, (v as Rec)?.pc]))]];
    const num = (v: unknown) => { const t = String(v ?? "").trim(); return /\d/.test(t) ? t.slice(0, 20) : ""; };
    const add: Rec[] = [], at = new Date().toISOString(), pl = CH_NAME[pid] || placeOf(pid)?.name || pid;
    for (const [f, n, get] of F) {
      const a = get(oldD), b = get(newD);
      for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
        const was = num(a[k]), now = num(b[k]);
        if (!k || was === now) continue;
        // перейменували людину: той самий номер просто перейшов на новий ключ
        if (now && !was && Object.keys(a).some((o) => num(a[o]) === now && !num(b[o]) && !(o in b))) continue;
        if (was && !now && !(k in b) && Object.keys(b).some((o) => num(b[o]) === was && !(o in a))) continue;
        add.push({ at, kind: now ? (f === "pc" ? "give" : "card") : "clr", it: "", n, q: 1, num: now || was, to: titleN(k), by, pl, note: now && was ? "було №" + was : undefined });
      }
    }
    if (!add.length) return;
    const X = await invGet(), wk = new Date(Date.now() - 7 * 864e5).toISOString();
    // щойно видане через «Видати з інвентаря» або здане — вже записане, вдруге не пишемо
    const dup = (e: Rec) => X.log.some((g) => g.at > wk && String(g.num || "") === e.num && String(g.to || "").toLowerCase() === String(e.to).toLowerCase() && g.kind === (e.kind === "clr" ? "ret" : "give"));
    const L = add.filter((e) => !dup(e)) as InvLog[];
    if (L.length) { X.log.unshift(...L); await invPut(X); }
  } catch (e) { console.error("cardLog", e); }
}
// 🔖 Печатка на продукції: нова/змінена — у канал «Inwentaryzacja» і координаторам у бот
async function stampNotify(pid: string, oldB: unknown, newB: unknown, by: string, tgCo = true) {
  try {
    if (!newB || typeof newB !== "object") return;
    const ob = (oldB && typeof oldB === "object" ? oldB : {}) as Rec, L: string[] = [];
    for (const [k, v] of Object.entries(newB as Rec)) {
      const pc = String((v as Rec)?.pc || "").trim(), was = String((ob[k] as Rec)?.pc || "").trim();
      if (pc && pc !== was) L.push(titleN(k) + " — №" + pc + (was ? " (було №" + was + ")" : ""));
    }
    if (!L.length) return;
    const pl = CH_NAME[pid] || pid;
    await sendViber("inv", `🔖 Печатка видана · ${pl}\n${L.map((t) => "• " + t).join("\n")}\nХто видав: ${by}`, null, tgCo ? await invFrom(pid) : "").catch(() => null);
    if (tgCo) await coTg(`🔖 <b>Печатка видана</b> · ${esc(pl)}\n${L.map((t) => "• " + esc(t)).join("\n")}\nХто видав: ${esc(by)}`);
  } catch (e) { console.error("stampNotify", e); }
}
// ───────── Здача речей: після zakaz / звільнення людина здає каску, камізельку, ключ ─────────
type Ret = { id: string; pl: string; key: string; n: string; why: string; at: string; due: string; v?: string; k?: string; done?: string; by?: string; skip?: boolean; got?: string[]; pls?: string[]; s?: string; all?: boolean };
// pls — усі місця людини (вікендові є в кількох змінах); s — № печатки (продукція)
const retPls = (x: Ret) => x.pls?.length ? x.pls : [x.pl];
async function retGet(): Promise<Ret[]> {
  const { data } = await sb.from("lw_conf").select("v").eq("k", "ret").maybeSingle();
  try { const j = JSON.parse(data?.v || "[]"); return Array.isArray(j) ? j : []; } catch { return []; }
}
async function retPut(L: Ret[]) {
  const open = L.filter((x) => !x.done), done = L.filter((x) => x.done).slice(0, 150);
  const r = await sb.from("lw_conf").upsert({ k: "ret", v: JSON.stringify([...open, ...done]) });
  if (r.error) throw r.error;
}
async function retAdd(pls: string[], key: string, n: string, why: string, d: Rec | null, due = "") {
  const L = await retGet(), ends = (w: string) => w === "last" || w === "fired";
  const ex = L.find((x) => !x.done && x.key === key && retPls(x).some((p) => pls.includes(p)));
  if (ex) {   // та сама людина: оновлюємо дату останньої зміни, другу картку не робимо
    if (!ends(why) || !ends(ex.why) || !due) return false;
    ex.due = due; ex.why = why; ex.pls = [...new Set([...retPls(ex), ...pls])];
    await retPut(L); return true;
  }
  const v = String(d?.vest?.[key] || "").trim(), k = String(d?.ky?.[key] || "").trim(), st = String(d?.bhp?.[key]?.pc || "").trim(), at = new Date().toISOString();
  // продукція без жодної записаної речі: здавати нічого; для майбутньої останньої зміни картку тримаємо сховану — раптом ще щось видадуть
  if (!pls.some((p) => GRP_NAME[p]) && ![v, k, st].some(retHas) && !due) return false;
  L.unshift({ id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), pl: pls[0], pls, key, n, why, at, due: due || isoDay(new Date(Date.now() + 2 * 864e5)), v: v && v !== "‼️" ? v : undefined, k: k || undefined, s: st || undefined });
  await retPut(L); return true;
}
// Що людина має здати: магазин — каска, камізелька, ключ; продукція — ключ і те, що записано в картці
// Здавати лише те, що в людини записано (порожнє, «‼️», «N/D» — речі немає); каска магазину номера не має, тож вона завжди
const retHas = (v: unknown) => { const t = String(v ?? "").trim(); return /\d/.test(t) || /^(lider|лідер)$/i.test(t) ? t : ""; };
const retWant = (x: Ret) => [retPls(x).some((p) => GRP_NAME[p]) ? "h" : "", retHas(x.v) ? "v" : "", retHas(x.k) ? "k" : "", retHas(x.s) ? "s" : ""].filter(Boolean);
// Поки людина ще в списках, номери беремо з її теперішньої картки: ключ могли видати чи забрати вже після створення картки здачі
async function retFresh(L: Ret[]) {
  if (!L.length) return;
  const ids = [...new Set(L.flatMap(retPls))], M = new Map<string, Rec>();
  const [a, b] = await Promise.all([sb.from("lw_shared").select("grp, data").in("grp", ids.filter((x) => GRP_NAME[x])), sb.from("lw_state").select("acc, data").in("acc", ids.filter((x) => PRS.includes(x)))]);
  for (const r of a.data || []) M.set(r.grp, r.data || {});
  for (const r of b.data || []) M.set(r.acc, r.data || {});
  const inW = (d: Rec, key: string) => String(d.w || "").split("\n").some((l) => { const m = l.match(/^\s*\d+\s*[.)]\s*(.+)$/); return !!m && prName(m[1]).toLowerCase() === key; });
  for (const x of L) {
    const D = retPls(x).map((p) => M.get(p)).filter((d): d is Rec => !!d && inW(d, x.key));
    if (!D.length) {   // зі списку вже зник: те, що було записано, плюс видане пізніше, якщо номер ще в картці
      const g = (f: (d: Rec) => unknown) => retPls(x).map((p) => retHas(f(M.get(p) || {}))).find(Boolean);
      x.v = g((d) => d.vest?.[x.key]) || x.v; x.k = g((d) => d.ky?.[x.key]) || x.k; x.s = g((d) => d.bhp?.[x.key]?.pc) || x.s; continue;
    }
    const g = (f: (d: Rec) => unknown) => D.map((d) => retHas(f(d))).find(Boolean) || undefined;
    x.v = g((d) => d.vest?.[x.key]); x.k = g((d) => d.ky?.[x.key]); x.s = g((d) => d.bhp?.[x.key]?.pc);
  }
}
// Час, коли координатор додав запис (для сортування «спочатку нові»): co.at["o|ключ|день"] = ms
function coStamp(co: Rec, k: string, on: boolean) {
  co.at = co.at && typeof co.at === "object" ? co.at : {};
  if (on) co.at[k] = Date.now(); else delete co.at[k];
  const lim = Date.now() - 120 * 864e5;
  for (const [x, t] of Object.entries(co.at)) if (typeof t !== "number" || t < lim) delete co.at[x];
}
// ───────── Kara / zakaz: людина з магазину працює на продукції (червона сторона, позначка -mag) ─────────
type Kara = { id: string; key: string; n: string; shop: string; pr: string; from: string; to: string; zk?: boolean };
async function karaGet(): Promise<Kara[]> {
  const { data } = await sb.from("lw_conf").select("v").eq("k", "kara").maybeSingle();
  try { const j = JSON.parse(data?.v || "[]"); return Array.isArray(j) ? j : []; } catch { return []; }
}
async function karaPut(L: Kara[]) {
  const old = isoDay(new Date(Date.now() - 7 * 864e5));
  const r = await sb.from("lw_conf").upsert({ k: "kara", v: JSON.stringify(L.filter((x) => !x.to || x.to >= old)) });
  if (r.error) throw r.error;
}
// Zakaz з переведенням: людина стає своєю у зміні продукції — додаємо в «Червона сторона 🟥» (не буфер -mag)
async function prAdd(pid: string, name: string, from: string) {
  const p = placeOf(pid), nm = prName(name), k = nm.toLowerCase();
  if (!p || !nm) return false;
  let added = false;
  await placeMod(p, (d, co, next) => {
    const L = String(d.w || "").split("\n");
    if (L.some((l) => { const m = l.match(/^\s*(\d+)\s*[.)]\s*(.+)$/); return !!m && prName(m[2]).toLowerCase() === k; })) return false;
    let h = L.findIndex((l) => l.trim() && !/^\s*\d+\s*[.)]/.test(l) && /червон/i.test(l)), ins = -1;
    if (h < 0) { while (L.length && !L[L.length - 1].trim()) L.pop(); L.push("", "Червона сторона 🟥"); h = L.length - 1; }
    ins = h + 1;
    for (let j = h + 1; j < L.length; j++) { const l = L[j].trim(); if (!l) continue; if (/^\s*\d+\s*[.)]/.test(l)) ins = j + 1; else break; }
    L.splice(ins, 0, "0. " + nm);
    let c = 0; for (let j = 0; j < L.length; j++) { const m = L[j].match(/^\s*(\d+)\s*[.)]\s*(.+)$/); if (m) L[j] = (++c) + ". " + m[2]; }
    if (!d.ad || typeof d.ad !== "object") d.ad = {};
    d.ad[k] = from; d.w = L.join("\n"); co.wrev = next; added = true;
  });
  return added;
}
// Чати, у які може писати лідер: свій + дозволені координатором (lw_conf lchats = {акаунт: [чати]})
async function lchatsGet(): Promise<Record<string, string[]>> { const { data } = await sb.from("lw_conf").select("v").eq("k", "lchats").maybeSingle(); try { const j = JSON.parse(data?.v || "{}"); return j && typeof j === "object" ? j : {}; } catch { return {}; } }
// Інвентаризація: довільний текст лідери не пишуть — лише автоматичні пости «видав / прийняв» від свого імені
const XCH = /^x[1-9]$/, isCh = (g: string) => !!CH_NAME[g] || XCH.test(g);
const chatsOf = (a: Acc | null, LC: Record<string, string[]>) => { const own = chanOf(a); return own ? [...new Set([own, ...(LC[a!.id] || [])])].filter((g) => isCh(g) && g !== "inv") : []; };
async function invFrom(acc: string) { const { data } = await sb.from("lw_vfrom").select("from_id").eq("acc", acc).eq("grp", "inv").maybeSingle(); return data?.from_id || ""; }
// Ядро вихідних / відпусток / скорочених днів координатора (без повідомлень)
async function offCore(key: string, ids: string[], days: string[], del: boolean, u: boolean) {
  for (const id of ids) await placeMod(placeOf(id)!, (d, co, next) => {
    co.u = co.u && typeof co.u === "object" ? co.u : {};
    const U = new Set<string>(Array.isArray(co.u[key]) ? co.u[key] : []);
    days.forEach((x) => { if (del || !u) U.delete(x); else U.add(x); });
    if (U.size) co.u[key] = [...U].sort(); else delete co.u[key];
    d.o = d.o && typeof d.o === "object" ? d.o : {};
    const O = new Set<string>(Array.isArray(d.o[key]) ? d.o[key] : []), C = new Set<string>(co.o[key] || []);
    co.rm[key] = co.rm[key] || {};
    days.forEach((x) => { if (del) { O.delete(x); C.delete(x); co.rm[key][x] = next; } else { O.add(x); C.add(x); delete co.rm[key][x]; } coStamp(co, "o|" + key + "|" + x, !del); });
    if (O.size) d.o[key] = [...O].sort(); else delete d.o[key];
    if (C.size) co.o[key] = [...C].sort(); else delete co.o[key];
    if (!Object.keys(co.rm[key]).length) delete co.rm[key];
  });
}
async function offhCore(key: string, ids: string[], days: string[], del: boolean, h: number) {
  let had = false;
  for (const id of ids) await placeMod(placeOf(id)!, (d, co, next) => {
    d.oh = d.oh && typeof d.oh === "object" ? d.oh : {};
    const M: Rec = { ...(d.oh[key] || {}) };
    days.forEach((x) => { if (M[x]) had = true; if (del) delete M[x]; else M[x] = h; coStamp(co, "h|" + key + "|" + x, !del); });
    if (Object.keys(M).length) d.oh[key] = M; else delete d.oh[key];
    co.pv = co.pv && typeof co.pv === "object" ? co.pv : {}; co.pv.oh = co.pv.oh || {}; co.pv.oh[key] = next;
  });
  return had;
}
const offLbl = (t: string, a: string, b: string) => fRangeY(a, b) + " · " + (t === "u" ? "🏖 відпустка" : t === "4" ? "⏱ −4 год" : t === "8" ? "⏱ −8 год" : "📅 вихідний");
// Черга координатора «надіслати пачкою»
type OffQ = { id: string; at: string; key: string; name: string; from: string; to: string; t: string; del: boolean; ids: string[]; was?: string };
async function offQGet(): Promise<OffQ[]> { const { data } = await sb.from("lw_conf").select("v").eq("k", "offq").maybeSingle(); try { const j = JSON.parse(data?.v || "[]"); return Array.isArray(j) ? j : []; } catch { return []; } }
async function offQPut(L: OffQ[]) { const r = await sb.from("lw_conf").upsert({ k: "offq", v: JSON.stringify(L.slice(-300)) }); if (r.error) throw r.error; }
async function offQAdd(x: Omit<OffQ, "id" | "at">) { const L = await offQGet(); L.push({ id: "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), at: new Date().toISOString(), ...x }); await offQPut(L); }
// Ключ людини в списку магазину — як у застосунку (без номера, дат, станції, -Lider)
const skey = (x: string) => x.replace(/\b(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?\b/g, " ").replace(/\b(zwr|skaner|pal|fg)\b/ig, " ").replace(/[-–—]\s*lider\b/i, " ").replace(/[,;]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
const plToday = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
// Прибрати людину зі списку магазину одразу (як «Видалити працівника»), з перенумерацією
function shopDrop(d: Rec, co: Rec, next: number, key: string) {
  if (typeof d.w !== "string") return false;
  const L = d.w.split("\n"), out = L.filter((l: string) => { const m = l.match(NUMR); return !(m && skey(m[2]) === key); });
  if (out.length === L.length) return false;
  let c = 0; d.w = out.map((l: string) => { const m = l.match(NUMR); return m ? (++c) + ". " + m[2] : l; }).join("\n");
  co.wrev = next;
  for (const f of ["o", "ad", "ls"]) if (d[f] && typeof d[f] === "object") delete d[f][key];
  setPerson(d, co, next, { key, vest: "", ky: "" });
  return true;
}
const PR_NAME: Record<string, string> = { "pr-a": "Зміна A", "pr-b": "Зміна B", "pr-c": "Зміна C" };
const RET_WHY: Record<string, string> = { zakaz: "🚫 Zakaz від координатора", last: "🚶 Остання зміна", fired: "👋 Звільнення", del: "🗑 Видалено зі списку" };
// Мінімум — для кожного розміру окремо (або для позиції без розмірів)
async function invLowCheck(it: InvIt, before: number, size = "") {
  const nm = esc(it.n) + (size ? " · розмір " + esc(size) : ""), now = size && it.sz ? it.sz[size] ?? 0 : it.q;
  if (now === 0 && before > 0) await coTg(`🚫 <b>Інвентар: закінчилось</b>\n${nm} — 0 ${esc(it.u)}`);
  else if (it.min > 0 && now <= it.min && before > it.min) await coTg(`⚠️ <b>Інвентар: закінчується</b>\n${nm} — залишилось <b>${now}</b> ${esc(it.u)} (мінімум ${it.min})`);
}
async function notifyPlaces(ids: string[], text: string) {
  if (!TOKEN || !ids.length) return 0;
  const accs = (await accounts()).filter((a) => ids.includes(a.grp || a.id));
  if (!accs.length) return 0;
  const { data } = await sb.from("lw_links").select("tg_id, acc").in("acc", accs.map((a) => a.id));
  let n = 0;
  for (const l of data || []) {
    const a = accs.find((x) => x.id === l.acc)!;
    const r = await tg("sendMessage", { chat_id: l.tg_id, text, parse_mode: "HTML", reply_markup: kb([[{ text: "⏱️ Відкрити Lider Work", web_app: { url: appFor(a.role) } }]]) });
    if (r.ok) n++;
  }
  return n;
}
// ★ Не вийшли: координаторам у бот одне повідомлення на впущання, далі воно лише оновлюється
// «🏠 Пішов раніше»: координаторам — окреме повідомлення про кожну людину, яка пішла зі зміни раніше
async function leftNotify(pid: string, oldN: Rec[] | undefined, newN: Rec[] | undefined) {
  try {
    if (!TOKEN || !Array.isArray(newN) || !newN.length) return;
    const from = isoDay(new Date(Date.now() - 864e5)), old = new Map((oldN || []).map((n) => [n?.id, n]));
    const ev: { n: Rec; k: string; v: Rec }[] = [];
    for (const n of newN) {
      if (!n || typeof n.d !== "string" || n.d < from || !n.l || typeof n.l !== "object") continue;
      const ol = (old.get(n.id) || {}).l || {};
      for (const k of Object.keys(n.l)) { const v = n.l[k]; if (v && typeof v.t === "string" && (ol[k]?.t !== v.t || (ol[k]?.w || "") !== (v.w || ""))) ev.push({ n, k, v }); }
    }
    if (!ev.length) return;
    const cos = (await accounts()).filter((a) => a.role === "co").map((a) => a.id);
    if (!cos.length) return;
    const { data: ln } = await sb.from("lw_links").select("tg_id").in("acc", cos);
    const ids = [...new Set((ln || []).map((l) => l.tg_id))];
    if (!ids.length) return;
    const pn = ({ "pr-a": "Зміна А", "pr-b": "Зміна Б", "pr-c": "Зміна С", m1: "Магазин 1", m2: "Магазин 2", dur: "DUR" } as Rec)[pid] || pid;
    const mk = kb([[{ text: "🗂 Відкрити панель координатора", web_app: { url: appFor("co") } }]]);
    for (const { n, k, v } of ev.slice(0, 20)) {
      const lines = String(n.t || "").split("\n"), q = k.split("|").pop() || k, hd = k.split("|")[0] || "";
      const l = lines.find((x) => x.replace(/^\s*\d+[.)]\s*/, "").trim().toLowerCase().startsWith(q));
      const name = l ? l.replace(/^\s*\d+[.)]\s*/, "").replace(/\s*-\s*lider\s*$/i, "").trim() : q.replace(/(^|\s)\S/g, (c) => c.toUpperCase());
      const was = (old.get(n.id) || {}).l?.[k];
      const text = `<b>🏠 Вихід раніше · ${esc(pn)} · ${fdm(n.d)}</b>\n${esc(hd)}\n\n${esc(name)} — додому о <b>${esc(v.t)}</b>${v.w ? "\nПричина: " + esc(String(v.w).slice(0, 200)) : ""}${was ? "\n<i>(виправлено, було " + esc(was.t) + ")</i>" : ""}`;
      for (const id of ids) await tg("sendMessage", { chat_id: id, text, parse_mode: "HTML", reply_markup: mk });
    }
  } catch (e) { console.error("leftNotify", e); }
}
async function abNotify(pid: string, oldN: Rec[] | undefined, newN: Rec[] | undefined) {
  try {
    if (!TOKEN || !Array.isArray(newN) || !newN.length) return;
    const from = isoDay(new Date(Date.now() - 864e5)), old = new Map((oldN || []).map((n) => [n?.id, n]));
    const keys = (n: Rec) => Object.keys((n && n.a) || {}).filter((k) => n.a[k]).sort();
    const ch = newN.filter((n) => n && typeof n.d === "string" && n.d >= from && JSON.stringify(keys(n)) !== JSON.stringify(keys(old.get(n.id) || {})));
    if (!ch.length) return;
    const cos = (await accounts()).filter((a) => a.role === "co").map((a) => a.id);
    if (!cos.length) return;
    const { data: ln } = await sb.from("lw_links").select("tg_id").in("acc", cos);
    const ids = [...new Set((ln || []).map((l) => l.tg_id))];
    if (!ids.length) return;
    const pn = ({ "pr-a": "Зміна А", "pr-b": "Зміна Б", "pr-c": "Зміна С", m1: "Магазин 1", m2: "Магазин 2", dur: "DUR" } as Rec)[pid] || pid;
    for (const n of ch) {
      const K = keys(n), lines = String(n.t || "").split("\n");
      const nm = (k: string) => { const q = k.split("|").pop() || k; const l = lines.find((x) => x.replace(/^\s*\d+[.)]\s*/, "").trim().toLowerCase().startsWith(q)); return l ? l.replace(/^\s*\d+[.)]\s*/, "").replace(/\s*-\s*lider\s*$/i, "").trim() : q.replace(/(^|\s)\S/g, (c) => c.toUpperCase()); };
      const mt = n.mt && typeof n.mt === "object" ? Object.values(n.mt).map((m: any) => m && m.s ? m.s + "–" + m.e : "").filter(Boolean).join(", ") : "";
      const head = `<b>★ Не вийшли · ${esc(pn)} · ${fdm(n.d)}</b>\n${esc(lines[0] || "")}${mt ? " · " + esc(mt) : ""}`;
      const text = K.length ? head + `\n\n` + K.map((k, i) => `${i + 1}. ${esc(nm(k))}`).join("\n") : head + `\n\n✓ Відмітки знято — усі вийшли`;
      const ck = `abmsg|${pid}|${n.id}`;
      const { data: c0 } = await sb.from("lw_conf").select("v").eq("k", ck).maybeSingle();
      let M: Rec = {};
      try { M = JSON.parse(c0?.v || "{}") || {}; } catch { M = {}; }
      if (!K.length && !Object.keys(M).length) continue;
      const mk = kb([[{ text: "🗂 Відкрити панель координатора", web_app: { url: appFor("co") } }]]);
      for (const id of ids) {
        if (M[id]) { const r = await tg("editMessageText", { chat_id: id, message_id: M[id], text, parse_mode: "HTML", reply_markup: mk }); if (r.ok || /not modified/i.test(r.description || "")) continue; }
        if (!K.length) continue;
        const r = await tg("sendMessage", { chat_id: id, text, parse_mode: "HTML", reply_markup: mk });
        if (r.ok) M[id] = r.result.message_id;
      }
      await sb.from("lw_conf").upsert({ k: ck, v: JSON.stringify(M) });
    }
  } catch (e) { console.error("abNotify", e); }
}
// Запас магазину з продукції: data.zp = {ключ: {g: 'pr-a', n, s}}, data.zd = {ключ: {D: годин}} (рахує магазин)
const FXR = /\(\s*(\d{1,2}(?::\d{2})?)\s*[-–]\s*(\d{1,2}(?::\d{2})?)\s*\)/;
const prName = (x: string) => String(x || "").replace(FXR, " ").replace(/\b\d{1,2}\.\d{1,2}(?:\.\d{2,4})?\b/g, " ").replace(/[-–—]\s*(lider|mag)\b/ig, " ").replace(/[-–—]\s*ранков\S*/i, " ").replace(/[-–—]\s*(?:приписан|приписк)\S*\s+\S+/i, " ").replace(/\b(zwr|skaner|pal|fg)\b/ig, " ").replace(/[,;]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
// Для продукції: у які дні її люди на магазині (із впущання — з годинами, з генератора магазину — ще без годин)
function zapOf(acc: string, rows: Rec[], own?: Set<string>) {
  const out: Rec = {}, now = new Date(), from = isoDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1))), y = isoDay(new Date(Date.now() - 864e5));
  for (const r of rows) {
    const d = r.data || {}, zp = (d.zp && typeof d.zp === "object" ? d.zp : {}) as Rec, zd = (d.zd && typeof d.zd === "object" ? d.zd : {}) as Rec;
    const ks = Object.keys(zp).filter((k) => own ? own.has(k) : zp[k]?.g === acc), lab = GRP_NAME[r.grp] || r.grp;
    // zakaz: людина перейшла з магазину в цю зміну — її години на магазині до переведення (data.zh, рахує магазин)
    const zh = (d.zh && typeof d.zh === "object" ? d.zh : {}) as Rec, zks = own ? Object.keys(zh).filter((k) => own.has(k)) : [];
    if (!ks.length && !zks.length) continue;
    const add = (D: string, k: string, h: number, n = "") => {
      const L = out[D] = out[D] || [], ex = L.find((x: Rec) => x.k === k);
      if (ex) ex.h = Math.max(ex.h, h); else L.push({ k, n: String(n || zp[k]?.n || k), g: lab, h });
    };
    for (const k of zks) for (const [D, h] of Object.entries((zh[k] || {}) as Rec)) if (DAY.test(D) && D >= from && Number(h) > 0) add(D, k, Math.max(0, Math.min(24, Number(h) || 0)), k.replace(/\b\p{L}/gu, (c) => c.toUpperCase()));
    for (const k of ks) for (const [D, h] of Object.entries((zd[k] || {}) as Rec)) if (DAY.test(D) && D >= from) add(D, k, Math.max(0, Math.min(24, Number(h) || 0)));
    for (const g of [d.gen, ...Object.values(d.gh || {})] as Rec[]) {
      if (!g || typeof g !== "object" || !DAY.test(String(g.d || "")) || g.d < y || !Array.isArray(g.sh)) continue;
      for (const h of g.sh) for (const nm of Array.isArray(h?.names) ? h.names : []) { const k = prName(String(nm || "")).toLowerCase(); if (ks.includes(k)) add(g.d, k, 0); }
    }
  }
  return out;
}
// Люди з фіксованими годинами, напр. «Ivanov Petro (14-22)»: магазин ставить на 14-18 — далі 18-22 в іншому магазині
const fxMin = (t: string) => { const [h, m] = t.split(":").map(Number); return ((h || 0) % 24) * 60 + (m || 0); };
const fxT = (t: string) => { const m = fxMin(t); return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
const OTHER: Rec = { m1: "m2", m2: "m1" };
function fxHand(d: Rec | null | undefined, grp: string) {
  const out: Rec[] = [], y = isoDay(new Date(Date.now() - 864e5));
  if (!d) return out;
  for (const g of [d.gen, ...Object.values(d.gh || {})] as Rec[]) {
    if (!g || typeof g !== "object" || !DAY.test(String(g.d || "")) || g.d < y || !Array.isArray(g.sh)) continue;
    for (const h of g.sh) {
      if (!h || typeof h.s !== "string" || typeof h.e !== "string") continue;
      for (const nm of Array.isArray(h.names) ? h.names : []) {
        const m = String(nm || "").match(FXR);
        if (!m) continue;
        const a = fxMin(m[1]), b0 = fxMin(m[2]), b = b0 <= a ? b0 + 1440 : b0;
        let s0 = fxMin(h.s), e0 = fxMin(h.e);
        if (s0 < a) s0 += 1440;
        if (e0 <= s0) e0 += 1440;
        if (s0 < a || s0 >= b || e0 >= b) continue;
        const e = fxT(h.e);
        if (g.sh.some((x: Rec) => x !== h && fxT(String(x?.s || "0")) === e && (x.names || []).some((q: string) => prName(q).toLowerCase() === prName(nm).toLowerCase()))) continue;
        const k = prName(nm).toLowerCase(), n = String(nm).replace(/\s*[-–—]\s*lider\s*$/i, "").trim().slice(0, 140);
        if (!out.some((x) => x.d === g.d && x.k === k)) out.push({ d: g.d, k, n, from: fxT(h.s), s: e, e: fxT(m[2]), g: GRP_NAME[grp] || grp });
      }
    }
  }
  return out;
}
const gensOf = (d: Rec | null | undefined) => (d ? [d.gen, ...Object.values(d.gh || {})] : []).filter((g: Rec) => g && typeof g === "object" && DAY.test(String(g.d || "")) && Array.isArray(g.sh)) as Rec[];
// Магазин ставить людину з продукції (група «Запас») на зміну — лідеру тієї зміни продукції сповіщення
function zpShifts(d: Rec | null | undefined) {
  const out: Rec[] = [], zp = (d?.zp && typeof d.zp === "object" ? d.zp : {}) as Rec, T = isoDay(new Date());
  if (!Object.keys(zp).length) return out;
  for (const g of gensOf(d)) {
    if (g.d < T) continue;
    for (const h of g.sh) for (const nm of Array.isArray(h?.names) ? h.names : []) {
      const k = prName(String(nm || "")).toLowerCase();
      if (zp[k]?.g && !out.some((x) => x.d === g.d && x.k === k)) out.push({ d: g.d, k, n: String(zp[k].n || k), s: String(h.s || ""), e: String(h.e || ""), pr: zp[k].g });
    }
  }
  return out;
}
async function zpNotify(grp: string, before: Rec | null | undefined, after: Rec | null | undefined) {
  try {
    const id = (x: Rec) => x.d + "|" + x.k, A = zpShifts(before), B = zpShifts(after), days = new Set(gensOf(after).map((g) => g.d));
    const wa = new Set(A.map(id)), no = new Set(B.map(id));
    const hm = (t: string) => t.replace(/^0/, "").replace(/:00$/, "");
    for (const pr of new Set([...A, ...B].map((x) => x.pr as string))) {
      const nw = B.filter((x) => x.pr === pr && !wa.has(id(x))), gone = A.filter((x) => x.pr === pr && !no.has(id(x)) && days.has(x.d));
      if (!nw.length && !gone.length) continue;
      const t = (nw.length ? `🏪 <b>${esc(GRP_NAME[grp] || grp)}</b> бере з продукції на запас:\n${nw.map((x) => `• ${esc(x.n)} — ${fdm(x.d)}, ${hm(x.s)}–${hm(x.e)}`).join("\n")}\nУ генераторі продукції на цей день людина позначена 🏪; якщо вже стоїть у твоєму списку — прибери.` : "")
        + (gone.length ? (nw.length ? "\n\n" : "") + `↩ <b>${esc(GRP_NAME[grp] || grp)}</b> вже не бере:\n${gone.map((x) => `• ${esc(x.n)} — ${fdm(x.d)}`).join("\n")}` : "");
      await notifyPlaces([pr], t);
    }
  } catch (e) { console.error("zpNotify", e); }
}
async function fxNotify(grp: string, before: Rec | null | undefined, after: Rec | null | undefined) {
  try {
    const to = OTHER[grp];
    if (!to) return;
    const id = (x: Rec) => x.d + "|" + x.k + "|" + x.s, A = fxHand(before, grp), B = fxHand(after, grp);
    const was = new Set(A.map(id)), now = new Set(B.map(id)), days = new Set(gensOf(after).map((g) => g.d));
    const nw = B.filter((x) => !was.has(id(x))), gone = A.filter((x) => !now.has(id(x)) && days.has(x.d) && x.d >= isoDay(new Date()));
    const hm = (t: string) => t.replace(/^0/, "").replace(/:00$/, "");
    const L = nw.map((x) => `• ${esc(x.n)} — ${fdm(x.d)}, у тебе ${hm(x.s)}–${hm(x.e)}`), G = gone.map((x) => `• ${esc(x.n)} — ${fdm(x.d)}, ${hm(x.s)}–${hm(x.e)}`);
    const t = (L.length ? `🔁 <b>${esc(GRP_NAME[grp] || grp)}</b> поставив на зміну людей з годинами до кінця дня:\n${L.join("\n")}\nВони автоматично будуть у твоєму списку на цю зміну (якщо список уже готовий — бот додасть їх сам).` : "")
      + (G.length ? (L.length ? "\n\n" : "") + `❌ <b>${esc(GRP_NAME[grp] || grp)}</b> зняв зі зміни — у тебе їх більше не буде:\n${G.join("\n")}` : "");
    if (t) await notifyPlaces([to], t);
  } catch (e) { console.error("fxNotify", e); }
}
// Буфер, забраний магазином: lw_conf buftk = {D: {ім'я: {g, st, why}}}
async function bufTaken(): Promise<Rec> {
  const { data } = await sb.from("lw_conf").select("v").eq("k", "buftk").maybeSingle();
  try { return JSON.parse(data?.v || "{}") || {}; } catch { return {}; }
}
async function bufTakeSave(d: string, name: string, v: Rec | null) {
  const all = await bufTaken(), from = isoDay(new Date(Date.now() - 7 * 864e5));
  for (const k of Object.keys(all)) if (k < from) delete all[k];
  const D = all[d] = all[d] || {};
  if (v) D[name.toLowerCase()] = v; else delete D[name.toLowerCase()];
  if (!Object.keys(D).length) delete all[d];
  await sb.from("lw_conf").upsert({ k: "buftk", v: JSON.stringify(all) });
}
// Зміна продукції, куди йде буфер того дня: де людина вже в списку, інакше — де червона сторона ранкова (ротація)
async function bufShift(d: string, name: string): Promise<string> {
  const ids = ["pr-a", "pr-b", "pr-c"], q = name.toLowerCase();
  const { data } = await sb.from("lw_state").select("acc, data").in("acc", ids);
  const R = data || [];
  for (const r of R) for (const n of (Array.isArray(r.data?.n) ? r.data.n : [])) {
    if (n?.d === d && String(n.t || "").toLowerCase().split("\n").some((l: string) => l.replace(/^\s*\d+[.)]\s*/, "").trim().startsWith(q))) return r.acc;
  }
  const mon = new Date(d + "T12:00:00Z"); mon.setUTCDate(mon.getUTCDate() - ((mon.getUTCDay() + 6) % 7));
  const wi = Math.round((mon.getTime() - Date.parse("2026-11-16T12:00:00Z")) / (7 * 864e5));
  for (const id of ids) { const r = R.find((x) => x.acc === id); const w = Number(r?.data?.rot?.w || 0); if (["m", "n", "d"][(((wi + w) % 3) + 3) % 3] === "m") return id; }
  return "";
}
// Координаторам: одне повідомлення на магазин і день, яке доповнюється
async function bufCoNotify(grp: string, d: string, name: string, v: Rec | null) {
  try {
    if (!TOKEN) return;
    const ck = `bufmsg|${grp}|${d}`;
    const { data: c0 } = await sb.from("lw_conf").select("v").eq("k", ck).maybeSingle();
    let M: Rec = {};
    try { M = JSON.parse(c0?.v || "{}") || {}; } catch { M = {}; }
    M.m = M.m || {}; M.L = Array.isArray(M.L) ? M.L : [];
    M.L = M.L.filter((x: Rec) => x.n.toLowerCase() !== name.toLowerCase());
    M.L.push(v ? { n: name, ...v } : { n: name, back: 1 });
    const cos = (await accounts()).filter((a) => a.role === "co").map((a) => a.id);
    const { data: ln } = cos.length ? await sb.from("lw_links").select("tg_id").in("acc", cos) : { data: [] };
    const ids = [...new Set((ln || []).map((l: Rec) => l.tg_id))];
    const text = `<b>🏪 Буфер → магазин · ${esc(GRP_NAME[grp])} · ${fdm(d)}</b>\n\n` + M.L.map((x: Rec, i: number) => x.back
      ? `${i + 1}. ${esc(x.n)} — ↩ повернули на продукцію`
      : `${i + 1}. ${esc(x.n)} → ${esc(x.st)}${x.pn ? " (з " + esc(x.pn) + ")" : ""}\n    Причина: ${esc(x.why || "—")}`).join("\n");
    const mk = kb([[{ text: "🗂 Відкрити панель координатора", web_app: { url: appFor("co") } }]]);
    for (const id of ids) {
      if (M.m[id]) { const r = await tg("editMessageText", { chat_id: id, message_id: M.m[id], text, parse_mode: "HTML", reply_markup: mk }); if (r.ok || /not modified/i.test(r.description || "")) continue; }
      const r = await tg("sendMessage", { chat_id: id, text, parse_mode: "HTML", reply_markup: mk });
      if (r.ok) M.m[id] = r.result.message_id;
    }
    await sb.from("lw_conf").upsert({ k: ck, v: JSON.stringify(M) });
  } catch (e) { console.error("bufCoNotify", e); }
}
// Телефон лідера зберігає свої дані: записи координатора лишаються, навіть якщо телефон бачив старі дані.
// base — rev, який бачив телефон. Повертає true, якщо щось виправлено (телефону варто перезавантажитись).
// Поля людини, які пише координатор (камізелька, шафка, EJE, BHP): co.pv[поле][людина] = rev запису
const PF = ["vest", "ky", "eje", "bhp", "oh", "ls"];   // oh — частковий вихідний від координатора: {людина: {дата: 4|8 год}}
function coFix(d: Rec, sd: Rec | null | undefined, base: number, full: boolean) {
  const co = sd?.co, serverW = sd?.w;
  if (!co || typeof co !== "object") return false;
  let ch = false;
  for (const f of PF) {
    const pv = co.pv?.[f];
    if (!pv || !(f in d || full)) continue;
    const src: Rec = sd?.[f] && typeof sd[f] === "object" ? sd[f] : {};
    const o: Rec = d[f] && typeof d[f] === "object" ? d[f] : {};
    let c = false;
    for (const [k, r] of Object.entries(pv)) {
      if (!((r as number) > base)) continue;
      if (JSON.stringify(o[k]) === JSON.stringify(src[k])) continue;
      if (src[k] === undefined) delete o[k]; else o[k] = src[k];
      c = true;
    }
    if (c) { d[f] = o; ch = true; }
  }
  if ("o" in d || full) {
    const o: Rec = d.o && typeof d.o === "object" ? d.o : {};
    for (const [k, m] of Object.entries(co.rm || {})) {
      if (!Array.isArray(o[k])) continue;
      const L = o[k].filter((x: string) => !((m as Rec)[x] > base));
      if (L.length !== o[k].length) { o[k] = L; ch = true; }
    }
    for (const [k, L] of Object.entries(co.o || {})) {
      const S = new Set(Array.isArray(o[k]) ? o[k] : []), n0 = S.size;
      (L as string[]).forEach((x) => S.add(x));
      if (S.size !== n0) { o[k] = [...S].sort(); ch = true; }
    }
    d.o = o;
  }
  if ("hol" in d || full) {
    const h: Rec = d.hol && typeof d.hol === "object" ? d.hol : {};
    for (const [dd, r] of Object.entries(co.hrm || {})) if (h[dd] && (r as number) > base) { delete h[dd]; ch = true; }
    for (const [dd, v] of Object.entries(co.hol || {})) {
      const x = v as Rec, c = h[dd];
      if (!c || c.t !== x.t || c.k !== x.k) { h[dd] = { t: x.t, k: x.k, st: c && c.t === x.t && c.k === x.k ? c.st : "y" }; ch = true; }
    }
    d.hol = h;
  }
  if ("w" in d && base < Number(co.wrev || 0) && d.w !== serverW) {
    if (typeof serverW === "string") d.w = serverW; else delete d.w;
    ch = true;
  }
  return ch;
}
const BHPF = ["k", "pc", "dm", "dw", "zm", "wk", "nw", "pa", "wv"];   // wk — вікендова зміна (WB/WA), nw — дата додавання (NEW 3 дні)
const cleanS = (v: unknown) => String(v ?? "").trim().slice(0, 60);
// p = {key, vest?, ky?, eje? (1|0|null), bhp?: {k, pc, dm, dw, zm}} — порожнє значення видаляє поле
function setPerson(d: Rec, co: Rec, next: number, p: Rec) {
  const key = String(p.key || "").toLowerCase().slice(0, 120);
  if (!key) return;
  co.pv = co.pv && typeof co.pv === "object" ? co.pv : {};
  const mark = (f: string) => { co.pv[f] = co.pv[f] || {}; co.pv[f][key] = next; };
  const obj = (f: string) => (d[f] = d[f] && typeof d[f] === "object" ? d[f] : {});
  for (const f of ["vest", "ky"]) if (f in p) { const v = cleanS(p[f]); if (v) obj(f)[key] = v; else delete obj(f)[key]; mark(f); }
  if ("eje" in p) { if (p.eje === 1 || p.eje === 0) obj("eje")[key] = p.eje; else delete obj("eje")[key]; mark("eje"); }
  if (p.bhp && typeof p.bhp === "object") {
    const cur: Rec = { ...(obj("bhp")[key] || {}) };
    for (const f of BHPF) if (f in p.bhp) { const v = cleanS(p.bhp[f]); if (v) cur[f] = v; else delete cur[f]; }
    if (Object.keys(cur).length) obj("bhp")[key] = cur; else delete obj("bhp")[key];
    mark("bhp");
  }
}
// ───────── Спільний вікенд WA/WB для змін продукції A/B/C ─────────
// Групи «Вікенд WA/WB» в кінці списку однакові в усіх трьох змінах: зміна в одній зміні (або від координатора)
// копіюється в інші дві разом з даними цих людей (BHP, камізелька, шафка, EJE).
const PRS = ["pr-a", "pr-b", "pr-c"];
const NUMR = /^\s*(\d+)\s*[.)]\s*(.+)$/;
const isWkHead = (h: string) => /вікенд|weekend/i.test(h) || /^W[AB]\b/.test(h);
const pkey = (x: string) => x.replace(/\b(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?\b/g, " ").replace(/[-–—]\s*lider\b/i, " ").replace(/[-–—]\s*mag\b/i, " ").replace(/[-–—]\s*ранков\S*/i, " ")
  .replace(/[-–—]\s*(?:приписан|приписк)\S*\s+\S+/i, " ").replace(/[,;]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
function wkSplit(w: unknown) {
  const rest: string[] = [], wk: { h: string; l: string[] }[] = [];
  let cur: { h: string; l: string[] } | null = null;
  for (const raw of (typeof w === "string" ? w : "").split("\n")) {
    const l = raw.trim(), m = l.match(NUMR);
    if (l && !m) { if (isWkHead(l)) { cur = { h: l, l: [] }; wk.push(cur); continue; } cur = null; }
    if (cur) { if (m) cur.l.push(m[2].trim()); } else rest.push(raw);
  }
  return { rest, wk };
}
const wkNorm = (wk: { h: string; l: string[] }[]) => wk.filter((g) => g.l.length).map((g) => g.h + "\n" + g.l.join("\n")).join("\n\n");
const wkKeys = (wk: { h: string; l: string[] }[]) => new Set(wk.flatMap((g) => g.l.map(pkey)));
function wkPut(rest: string[], norm: string) {
  const L = [...rest];
  while (L.length && !L[L.length - 1].trim()) L.pop();
  if (norm) { if (L.length) L.push(""); norm.split("\n").forEach((l) => L.push(!l.trim() || isWkHead(l) ? l : "0. " + l)); }
  let c = 0;
  return L.map((l) => { const m = l.match(NUMR); return m ? (++c) + ". " + m[2] : l; }).join("\n");
}
// Людина все здала: повністю прибираємо її зі списку місця (як видалення в застосунку лідера)
function retDrop(d: Rec, co: Rec, next: number, key: string) {
  if (typeof d.w !== "string") return false;
  const L = d.w.split("\n"), out = L.filter((l: string) => { const m = l.match(NUMR); return !(m && (skey(m[2]) === key || pkey(m[2]) === key)); });
  const hit = out.length !== L.length;   // рядок уже міг прибрати wkSync з іншої зміни — дані людини чистимо все одно
  if (hit) { let c = 0; d.w = out.map((l: string) => { const m = l.match(NUMR); return m ? (++c) + ". " + m[2] : l; }).join("\n"); co.wrev = next; }
  co.pv = co.pv && typeof co.pv === "object" ? co.pv : {};
  for (const f of ["o", "ad"]) if (d[f] && typeof d[f] === "object") delete d[f][key];
  for (const k of Object.keys(d.bhp || {})) if (d.bhp[k]?.pa === key) { delete d.bhp[k].pa; co.pv.bhp = co.pv.bhp || {}; co.pv.bhp[k] = next; }
  for (const f of PF) { if (d[f] && typeof d[f] === "object") delete d[f][key]; co.pv[f] = co.pv[f] || {}; co.pv[f][key] = next; }
  if (co.ls && typeof co.ls === "object") delete co.ls[key];
  return hit;
}
async function wkSync(src: string, oldD: Rec | null | undefined, newD: Rec | null | undefined) {
  if (!PRS.includes(src) || !newD) return;
  try {
    const o = wkSplit(oldD?.w), n = wkSplit(newD.w), oN = wkNorm(o.wk), nN = wkNorm(n.wk);
    const ok = wkKeys(o.wk), nk = wkKeys(n.wk);
    const ch: { f: string; k: string; v: unknown }[] = [];
    for (const k of nk) for (const f of PF) {
      const a = oldD?.[f]?.[k], b = newD[f]?.[k];
      if (ok.has(k) ? JSON.stringify(a) !== JSON.stringify(b) : b !== undefined) ch.push({ f, k, v: b });
    }
    if (oN === nN && !ch.length) return;
    for (const id of PRS) if (id !== src) await placeMod(placeOf(id)!, (d, co, next) => {
      if (oN !== nN) { const w = wkPut(wkSplit(d.w).rest, nN); if (w !== d.w) { d.w = w; co.wrev = next; } }
      co.pv = co.pv && typeof co.pv === "object" ? co.pv : {};
      for (const x of ch) {
        d[x.f] = d[x.f] && typeof d[x.f] === "object" ? d[x.f] : {};
        if (x.v === undefined) delete d[x.f][x.k]; else d[x.f][x.k] = structuredClone(x.v);
        co.pv[x.f] = co.pv[x.f] || {}; co.pv[x.f][x.k] = next;
      }
    });
  } catch (e) { console.error("wkSync", e); }
}
async function coApi(body: Rec) {
  const now = isoDay(new Date());
  switch (body.kind) {
    case "co_load": {
      const out = [];
      for (const p of PLACES) {
        const { data, rev } = await placeGet(p);
        out.push({ id: p.id, name: p.name, rev, exists: !!data, w: typeof data?.w === "string" ? data.w : null, o: data?.o || {}, co: data?.co || {},
          n: Array.isArray(data?.n) ? data.n : [], vest: data?.vest || {}, ky: data?.ky || {}, eje: data?.eje || {}, bhp: data?.bhp || {}, ad: data?.ad || {}, ls: data?.ls || {}, al: data?.al || {}, rot: data?.rot || null, oh: data?.oh || {} });
      }
      // Опубліковані списки за останні 3 дні (без тексту готових шаблонів) і документи людей від координатора
      const ps = await sb.from("lw_posts").select("grp, key, text, tg_msg, updated_at").gte("updated_at", new Date(Date.now() - 3 * 864e5).toISOString()).order("updated_at", { ascending: false }).limit(300);
      const posts = (ps.data || []).filter((x) => !/\|tpl/.test(x.key));
      return json({ places: out, today: now, posts });
    }
    case "co_posts": {
      // Опубліковані списки за будь-який день (для перегляду минулих днів)
      const d = String(body.d || "");
      if (!DAY.test(d)) return json({ error: "bad date" }, 400);
      const { data } = await sb.from("lw_posts").select("grp, key, text, tg_msg, updated_at").like("key", d + "|%").order("updated_at", { ascending: false }).limit(60);
      return json({ posts: (data || []).filter((x) => !/\|tpl/.test(x.key)) });
    }
    case "co_off": {
      const key = String(body.key || "").toLowerCase().slice(0, 120), name = String(body.name || "").slice(0, 120);
      const from = String(body.from || ""), to = String(body.to || body.from || "");
      if (!key || !DAY.test(from) || !DAY.test(to) || to < from) return json({ error: "Обери людину і дати" }, 400);
      const days: string[] = [];
      for (let d = new Date(from + "T00:00:00Z"); isoDay(d) <= to; d = new Date(d.getTime() + 864e5)) { days.push(isoDay(d)); if (days.length > 62) return json({ error: "Не більше 62 днів за раз" }, 400); }
      const ids = (Array.isArray(body.places) ? body.places : []).map(String).filter((x: string) => placeOf(x));
      if (!ids.length) return json({ error: "Людини немає в жодному списку" }, 400);
      const del = !!body.del, u = !!body.u;
      await offCore(key, ids, days, del, u);
      if (body.quiet) { await offQAdd({ key, name, from, to, t: u ? "u" : "o", del, ids }); return json({ ok: true, places: ids, sent: 0, queued: true }); }
      const what = u ? "відпустку" : "вихідний";
      const sent = await notifyPlaces(ids, del
        ? `📅 <b>Координатор скасував ${what}</b>\n${esc(name)} — ${fRange(from, to)}\nУ ці дні людина знову доступна.`
        : `${u ? "🏖 <b>Відпустка від координатора</b>" : "📅 <b>Вихідний від координатора</b>"}\n${esc(name)} — ${fRange(from, to)}\nУ застосунку вже позначено: генератор не поставить на зміну.`);
      await infoPost(del ? `❌ Скасовано ${what}: ${name} — ${fRangeY(from, to)}` : `${u ? "🏖 Відпустка" : "📅 Вихідний"}: ${name} — ${fRangeY(from, to)}\n${plNames(ids)}`);
      return json({ ok: true, places: ids, sent });
    }
    case "co_night": {
      // Завод не працює: вибрана зміна в день D — вихідний (або для магазину −8 год, лишається 4-годинна частина)
      const D = String(body.d || "");
      const items = (Array.isArray(body.items) ? body.items : []).filter((x: Rec) => placeOf(String(x?.pl)) && placeOf(String(x.pl))!.id !== "dur");
      if (!DAY.test(D) || !items.length) return json({ error: "Обери дату й місця" }, 400);
      const dm = D.slice(8, 10) + "." + D.slice(5, 7);
      const cl = (x: unknown) => String(x || "").replace(/[<>]/g, "").slice(0, 60), noT = (x: string) => x.replace(/\s*\d{1,2}:\d{2}.*$/, "").trim();
      // одне повідомлення на місце (у продукції обидві сторони разом, без годин); «Гарних вихідних» лише коли вся зміна має вихідний (не при −8 год)
      const G = new Map<string, { pl: string; shop: boolean; h: number; ua: string; plx: string; keep: string; n: number }>();
      for (const it of items) {
        const pl = String(it.pl), shop = !!GRP_NAME[pl], h = shop && Number(it.h) === 8 ? 8 : 0, tx = (it.tx || {}) as Rec;
        const ppl = (Array.isArray(it.ppl) ? it.ppl : []).slice(0, 200).map((p: Rec) => String(p.k || "").toLowerCase().slice(0, 120)).filter(Boolean);
        for (const k of ppl) { if (h) await offhCore(k, [pl], [D], false, h); else await offCore(k, [pl], [D], false, false); }
        const g = G.get(pl) || { pl, shop, h, ua: shop ? cl(tx.ua) || "зміна" : noT(cl(tx.ua)) || "зміна", plx: shop ? cl(tx.pl) || "zmiana" : noT(cl(tx.pl)) || "zmiana", keep: cl(tx.keep), n: 0 };
        g.n += ppl.length; G.set(pl, g);
      }
      const sum: string[] = [], res: Rec = {};
      for (const g of G.values()) {
        const post = g.shop && g.h
          ? `🏭 ${dm} — ${g.ua} не працює.\nПрацюємо лише ${g.keep}.\n\n🇵🇱 ${dm} — ${g.plx} nie pracuje.\nPracujemy tylko ${g.keep}.`
          : g.shop
          ? `🏭 ${dm} — ${g.ua} не працює: вихідний.\nГарних вихідних! 🎄\n\n🇵🇱 ${dm} — ${g.plx} nie pracuje: dzień wolny.\nUdanego wypoczynku! 🎄`
          : `🏭 ${dm} — ${g.ua} не працює.\nГарних вихідних! 🎄\n\n🇵🇱 ${dm} — ${g.plx} nie pracuje.\nUdanego wypoczynku! 🎄`;
        res[g.pl] = await sendGroup(g.pl, post).catch((e) => ({ error: String(e) }));
        await notifyPlaces([g.pl], `🏭 <b>Завод не працює ${dm}</b>\n${esc(g.ua)}: ${g.h ? "усім −8 год, працюють лише " + esc(g.keep) + "." : "усім вихідний, генератор не поставить."}\nЛюдей: ${g.n}`);
        sum.push(`${placeOf(g.pl)!.name} · ${g.ua}: ${g.h ? "−8 год (лише " + g.keep + ")" : "вихідний"} · ${g.n} люд.`);
      }
      await infoPost(`🏭 Завод не працює ${fRangeY(D, D)}\n${sum.join("\n")}`);
      return json({ ok: true, res });
    }
    case "co_off_edit": {
      // Змінити вже поставлений вихідний / відпустку / скорочений день: одне повідомлення «було → стало»
      const key = String(body.key || "").toLowerCase().slice(0, 120), name = String(body.name || "").slice(0, 120);
      const ids = (Array.isArray(body.places) ? body.places : []).map(String).filter((x: string) => placeOf(x));
      const o = (body.old || {}) as Rec, n = (body.nw || {}) as Rec, TT = ["o", "u", "4", "8"];
      const ok = (x: Rec) => DAY.test(String(x.from)) && DAY.test(String(x.to)) && String(x.to) >= String(x.from) && TT.includes(String(x.t));
      if (!key || !ids.length || !ok(o) || !ok(n)) return json({ error: "Обери людину, дати й тип" }, 400);
      const dl = (a: string, b: string) => { const L: string[] = []; for (let d = new Date(a + "T00:00:00Z"); isoDay(d) <= b && L.length <= 62; d = new Date(d.getTime() + 864e5)) L.push(isoDay(d)); return L; };
      const od = dl(String(o.from), String(o.to)), nd = dl(String(n.from), String(n.to));
      if (od.length > 62 || nd.length > 62) return json({ error: "Не більше 62 днів за раз" }, 400);
      const apply = async (t: string, days: string[], del: boolean) => { if (t === "o" || t === "u") await offCore(key, ids, days, del, t === "u"); else await offhCore(key, ids, days, del, +t); };
      await apply(String(o.t), od, true);
      await apply(String(n.t), nd, false);
      const was = offLbl(String(o.t), String(o.from), String(o.to)), now = offLbl(String(n.t), String(n.from), String(n.to));
      if (body.quiet) { await offQAdd({ key, name, from: String(n.from), to: String(n.to), t: String(n.t), del: false, ids, was }); return json({ ok: true, places: ids, sent: 0, queued: true }); }
      const sent = await notifyPlaces(ids, `✏️ <b>Координатор змінив вихідний</b>\n${esc(name)}\nБуло: ${esc(was)}\nТепер: ${esc(now)}\nУ застосунку вже змінено.`);
      await infoPost(`✏️ Зміна: ${name}\nБуло: ${was}\nТепер: ${now}\n${plNames(ids)}`);
      return json({ ok: true, places: ids, sent });
    }
    case "co_offq": {
      // Черга «надіслати пачкою»: показати / прибрати
      if (body.drop) { const ids = new Set((Array.isArray(body.drop) ? body.drop : []).map(String)); await offQPut((await offQGet()).filter((x) => !ids.has(x.id))); }
      return json({ q: await offQGet() });
    }
    case "co_digest": {
      // Одне повідомлення про кілька вихідних: у канал «Informacja» + кожному місцю — лише його люди
      const text = String(body.text || "").trim().slice(0, 6000);
      if (!text) return json({ error: "Порожній текст" }, 400);
      await infoPost(text);
      let sent = 0;
      const per = (body.per && typeof body.per === "object" ? body.per : {}) as Rec;
      for (const [id, t] of Object.entries(per)) if (placeOf(id) && String(t || "").trim()) sent += await notifyPlaces([id], esc(String(t).slice(0, 3500)));
      const done = new Set((Array.isArray(body.q) ? body.q : []).map(String));
      if (done.size) await offQPut((await offQGet()).filter((x) => !done.has(x.id)));
      return json({ ok: true, sent });
    }
    case "co_offh": {
      // Частковий вихідний: h = 4 (працює лише 8 год, без +4) або 8 (працює лише 4 год)
      const key = String(body.key || "").toLowerCase().slice(0, 120), name = String(body.name || "").slice(0, 120);
      const from = String(body.from || ""), to = String(body.to || body.from || ""), h = Number(body.h), del = !!body.del;
      if (!key || !DAY.test(from) || !DAY.test(to) || to < from || (!del && h !== 4 && h !== 8)) return json({ error: "Обери людину, дати й години" }, 400);
      const days: string[] = [];
      for (let d = new Date(from + "T00:00:00Z"); isoDay(d) <= to; d = new Date(d.getTime() + 864e5)) { days.push(isoDay(d)); if (days.length > 62) return json({ error: "Не більше 62 днів за раз" }, 400); }
      const ids = (Array.isArray(body.places) ? body.places : []).map(String).filter((x: string) => placeOf(x));
      if (!ids.length) return json({ error: "Людини немає в жодному списку" }, 400);
      const had = await offhCore(key, ids, days, del, h);
      if (del && !had) return json({ ok: true, places: ids, sent: 0 });
      if (body.quiet) { await offQAdd({ key, name, from, to, t: del ? "h" : String(h), del, ids }); return json({ ok: true, places: ids, sent: 0, queued: true }); }
      await infoPost(del ? `❌ Скасовано скорочений день: ${name} — ${fRangeY(from, to)}` : `⏱ Скорочений день −${h} год: ${name} — ${fRangeY(from, to)}\n${h === 4 ? "Працює 8 год, без +4" : "Працює лише 4 год"} · ${plNames(ids)}`);
      const sent = await notifyPlaces(ids, del
        ? `⏱ <b>Координатор скасував скорочений день</b>\n${esc(name)} — ${fRange(from, to)}\nЛюдина знову може працювати повну зміну.`
        : `⏱ <b>Скорочений день від координатора</b>\n${esc(name)} — ${fRange(from, to)}\n` + (h === 4
          ? "Може відпрацювати 8 год, але не залишається на +4 (без 12 год)."
          : "Може відпрацювати лише 4 год — на 8-годинну зміну генератор не поставить."));
      return json({ ok: true, places: ids, sent });
    }
    case "co_p": {
      // Дані людини (камізелька, шафка, EJE, BHP) в одному місці
      const p = placeOf(String(body.place || ""));
      if (!p || !body.p || typeof body.p !== "object") return json({ error: "bad data" }, 400);
      const before = (await placeGet(p)).data;
      const after = await placeMod(p, (d, co, next) => { setPerson(d, co, next, body.p); });
      await wkSync(p.id, before, after);
      if (/^pr-/.test(p.id)) await stampNotify(p.id, before?.bhp, after?.bhp, "Координатор", false);
      await cardLog(p.id, before, after, "Координатор");
      return json({ ok: true });
    }
    case "co_w": {
      const p = placeOf(String(body.place || ""));
      if (!p || typeof body.w !== "string" || body.w.length > 40000) return json({ error: "bad data" }, 400);
      const base = body.base === null || body.base === undefined ? null : String(body.base);
      let stale = false;
      const before = (await placeGet(p)).data;
      const after = await placeMod(p, (d, co, next) => {
        const curW = typeof d.w === "string" ? d.w : null;
        if (curW !== base && !(curW === "" && base === null)) { stale = true; return false; }
        d.w = body.w; co.wrev = next;
        if (body.p) setPerson(d, co, next, body.p);
      });
      if (stale) return json({ error: "Список щойно змінив лідер — онови сторінку й повтори", stale: true }, 409);
      await wkSync(p.id, before, after);
      const note = String(body.note || "").slice(0, 300);
      const sent = note ? await notifyPlaces([p.id], `👤 <b>Координатор</b> · ${esc(p.name)}\n${esc(note)}`) : 0;
      return json({ ok: true, sent });
    }
    case "co_inv": return json({ ...(await invGet()), held: await invHeld(), ret: (await retGet()).slice(0, 60) });
    case "co_zk": {
      // Zakaz: людині заборонено на магазин з дати — зникає зі списків магазину, лідер забирає речі
      const key = String(body.key || "").toLowerCase().slice(0, 120), name = String(body.name || "").slice(0, 120), from = String(body.from || ""), del = !!body.del;
      const ids = (Array.isArray(body.places) ? body.places : []).map(String).filter((x: string) => GRP_NAME[x]);
      if (!key || !DAY.test(from) || !ids.length) return json({ error: "Обери людину, дату й магазин" }, 400);
      const last = isoDay(new Date(new Date(from + "T00:00:00Z").getTime() - 864e5));
      for (const id of ids) {
        let snap: Rec | null = null;
        const after = await placeMod(placeOf(id)!, (d, co, next) => {
          snap = { vest: { [key]: d.vest?.[key] || "" }, ky: { [key]: d.ky?.[key] || "" } };
          if (!del && from <= plToday()) shopDrop(d, co, next, key);
          co.zk = co.zk && typeof co.zk === "object" ? co.zk : {};
          d.ls = d.ls && typeof d.ls === "object" ? d.ls : {};
          if (del) { delete co.zk[key]; if (d.ls[key] === last) delete d.ls[key]; }
          else { co.zk[key] = from; if (!d.ls[key] || d.ls[key] > last) d.ls[key] = last; }
          coStamp(co, "z|" + key, !del);
        });
        if (!del) await retAdd([id], key, name, "zakaz", snap || after);
        else { const L = await retGet(); const r = L.find((x) => !x.done && x.pl === id && x.key === key && x.why === "zakaz"); if (r) { r.done = new Date().toISOString(); r.skip = true; r.by = "Координатор (zakaz скасовано)"; await retPut(L); } }
        await karaPut((await karaGet()).filter((x) => !(x.zk && x.key === key && x.shop === id)));
      }
      const sent = await notifyPlaces(ids, del
        ? `✅ <b>Координатор зняв zakaz</b>\n${esc(name)} — знову може працювати на магазині. Додай у список, якщо треба.`
        : `🚫 <b>Zakaz від координатора</b>\n${esc(name)} — заборонено на магазин з ${fdm(from)}. Прибрано зі списку.${PR_NAME[String(body.pr)] ? "\nПереведено на продукцію: " + PR_NAME[String(body.pr)] + "." : ""}\n\n📦 Протягом 1–2 днів забери в людини <b>каску, камізельку й ключ</b> і відміть у застосунку: вкладка «Здача речей».`);
      if (!del && PR_NAME[String(body.pr)]) {
        const added = await prAdd(String(body.pr), name, from);
        await notifyPlaces([String(body.pr)], `🚫 <b>Zakaz з магазину → на продукцію</b>\n${esc(name)} — з ${fdm(from)} працює у твоїй зміні.\n${added ? "Додано у твій список: «Червона сторона 🟥». Можеш перенести на іншу сторону." : "Людина вже є у твоєму списку."}`);
      }
      await infoPost(del ? `✅ Знято zakaz: ${name}` : `🚫 Zakaz на магазин: ${name} — з ${fRangeY(from, from)}${PR_NAME[String(body.pr)] ? "\nНа продукції: " + PR_NAME[String(body.pr)] : ""}\n${plNames(ids)}`);
      return json({ ok: true, places: ids, sent });
    }
    case "co_last": {
      // Остання зміна від координатора: після цієї дати людина зникає зі списків, на останній зміні здає речі
      const key = String(body.key || "").toLowerCase().slice(0, 120), name = String(body.name || "").slice(0, 120), day = String(body.d || ""), del = !!body.del;
      const ids = (Array.isArray(body.places) ? body.places : []).map(String).filter((x: string) => placeOf(x));
      if (!key || !ids.length || (!del && !DAY.test(day))) return json({ error: "Обери людину й дату" }, 400);
      if (!del && day < plToday()) return json({ error: "Ця дата вже минула" }, 400);
      const snap: Rec = { vest: {}, ky: {}, bhp: {} };
      let was = "";
      for (const id of ids) await placeMod(placeOf(id)!, (d, co, next) => {
        for (const f of ["vest", "ky"]) snap[f][key] = snap[f][key] || d[f]?.[key] || "";
        snap.bhp[key] = { pc: snap.bhp[key]?.pc || d.bhp?.[key]?.pc || "" };
        d.ls = d.ls && typeof d.ls === "object" ? d.ls : {};
        co.ls = co.ls && typeof co.ls === "object" ? co.ls : {};
        was = was || String(d.ls[key] || "");
        if (del) { delete d.ls[key]; delete co.ls[key]; } else { d.ls[key] = day; co.ls[key] = day; }
        co.pv = co.pv && typeof co.pv === "object" ? co.pv : {}; co.pv.ls = co.pv.ls || {}; co.pv.ls[key] = next;
        coStamp(co, "l|" + key, !del);
      });
      const pls = ids.filter((x: string) => x !== "dur");   // у DUR немає лідера
      if (!del) { if (pls.length) await retAdd(pls, key, name, "last", snap, day); }
      else {
        const L = await retGet(), r = L.find((x) => !x.done && x.key === key && (x.why === "last" || x.why === "fired") && retPls(x).some((p) => ids.includes(p)));
        if (r) { r.done = new Date().toISOString(); r.skip = true; r.by = "Координатор (останню зміну скасовано)"; await retPut(L); }
      }
      const moved = !del && was && was !== day ? ` (було ${fdm(was)})` : "";
      const vN = retHas(snap.vest[key]), kN = retHas(snap.ky[key]), sN = retHas(snap.bhp[key]?.pc);
      const nums = [pls.some((x: string) => GRP_NAME[x]) && "каска", vN && "камізелька " + (/\d/.test(vN) ? "№" + vN : "Лідер"), kN && "ключ №" + kN, sN && "печатка №" + sN].filter(Boolean).join(", ");
      const sent = await notifyPlaces(pls, del
        ? `✅ <b>Координатор скасував останню зміну</b>\n${esc(name)} — працює далі.`
        : `🚶 <b>Остання зміна від координатора</b>\n${esc(name)} — ${fdm(day)}${moved}\nНаступного дня зникне зі списку автоматично.${nums ? `\n\n📦 На останній зміні забери речі: <b>${esc(nums)}</b> і відміть у вкладці «Здача речей».` : ""}`);
      await infoPost(del ? `✅ Скасовано останню зміну: ${name} — працює далі` : `🚶 Остання зміна: ${name} — ${fRangeY(day, day)}${moved}\n${plNames(ids)}`);
      return json({ ok: true, places: ids, sent });
    }
    case "co_kara": {
      // Kara: у ці дні на магазин не можна — людина працює у вибраній зміні продукції (червона сторона, -mag)
      const key = String(body.key || "").toLowerCase().slice(0, 120), name = String(body.name || "").slice(0, 120);
      const from = String(body.from || ""), to = String(body.to || body.from || ""), pr = String(body.pr || ""), del = !!body.del;
      const ids = (Array.isArray(body.places) ? body.places : []).map(String).filter((x: string) => GRP_NAME[x]);
      if (!key || !DAY.test(from) || !DAY.test(to) || to < from || !ids.length || (!del && !PR_NAME[pr])) return json({ error: "Обери людину, дати й зміну продукції" }, 400);
      for (const id of ids) await placeMod(placeOf(id)!, (_d, co) => {
        co.kr = co.kr && typeof co.kr === "object" ? co.kr : {};
        if (del) delete co.kr[key]; else co.kr[key] = { f: from, t: to, pr };
        coStamp(co, "k|" + key, !del);
      });
      const K = (await karaGet()).filter((x) => !(!x.zk && x.key === key));
      if (!del) for (const id of ids) K.push({ id: "k" + Date.now().toString(36) + id, key, n: name, shop: id, pr, from, to });
      await karaPut(K);
      const sent = await notifyPlaces(ids, del
        ? `✅ <b>Координатор зняв kara</b>\n${esc(name)} — знову може працювати на магазині.`
        : `⚖️ <b>Kara від координатора</b>\n${esc(name)} — ${fRange(from, to)} на магазин не ставити: працює на продукції (${PR_NAME[pr]}).`);
      if (!del) await notifyPlaces([pr], `⚖️ <b>Kara з магазину → на продукцію</b>\n${esc(name)} — ${fRange(from, to)} працює у твоїй зміні на червоній стороні 🟥.\nУ списку буде автоматично з позначкою <b>-mag</b>.`);
      await infoPost(del ? `✅ Знято kara: ${name}` : `⚖️ Kara: ${name} — ${fRangeY(from, to)}\nНа продукції: ${PR_NAME[pr]}\n${plNames(ids)}`);
      return json({ ok: true, places: ids, sent });
    }
    case "co_inv_item": {
      const X = await invGet(), id = String(body.id || ""), at = new Date().toISOString();
      if (body.del) { const it = X.items.find((x) => x.id === id); X.items = X.items.filter((x) => x.id !== id); if (it) X.log.unshift({ at, kind: "del", it: id, n: it.n, q: it.q, by: "Координатор" }); await invPut(X); return json(X); }
      const n = String(body.n || "").trim().slice(0, 80), u = String(body.u || "шт").trim().slice(0, 12) || "шт";
      if (!n) return json({ error: "Напиши назву" }, 400);
      let it = X.items.find((x) => x.id === id);
      if (!it) {
        it = { id: "i" + Date.now().toString(36), n, q: invNum(body.q), min: invNum(body.min), u };
        if (body.t === "key" || body.t === "vest") it.t = body.t;
        if (invDp(body.dp)) it.dp = invDp(body.dp);
        if (body.sz) it.sz = invSz(body.sz);
        invSum(it); X.items.push(it); X.log.unshift({ at, kind: "new", it: it.id, n, q: it.q, by: "Координатор", left: it.q });
        await invPut(X); return json(X);
      }
      Object.assign(it, { n, u, min: invNum(body.min) });
      if (body.dp !== undefined) { const dp = invDp(body.dp); if (dp && dp !== "mp") it.dp = dp; else delete it.dp; }
      const add = Math.round(Number(body.add || 0)), size = String(body.size || "").trim().slice(0, 12);
      let lowSize = "", before = it.q;
      if (add) {
        if (it.sz && Object.keys(it.sz).length) {
          if (!size) return json({ error: "Обери розмір" }, 400);
          before = it.sz[size] ?? 0; it.sz[size] = Math.max(0, before + add); lowSize = size;
        } else it.q = Math.max(0, it.q + add);
        invSum(it);
        X.log.unshift({ at, kind: add > 0 ? "in" : "out", it: it.id, n, q: Math.abs(add), size: size || undefined, by: "Координатор", left: lowSize ? it.sz![lowSize] : it.q });
      } else if (body.sz !== undefined) {
        const nz = invSz(body.sz), old = JSON.stringify(it.sz || {});
        it.sz = nz; invSum(it);
        if (JSON.stringify(it.sz || {}) !== old) X.log.unshift({ at, kind: "set", it: it.id, n, q: it.q, by: "Координатор", left: it.q });
      } else if (body.q !== undefined && invNum(body.q) !== it.q) {
        it.q = invNum(body.q); delete it.sz; X.log.unshift({ at, kind: "set", it: it.id, n, q: it.q, by: "Координатор", left: it.q });
      }
      await invPut(X); await invLowCheck(it, before, lowSize); return json(X);
    }
    case "co_vfrom": {
      // Чати лідерів: у які чати може писати кожен акаунт (типово — лише свій) і від чийого імені у Viber
      const LC = await lchatsGet();
      if (body.lc && typeof body.lc === "object") {
        const a = await account(String(body.lc.acc || ""));
        if (!a || !chanOf(a)) return json({ error: "bad acc" }, 400);
        const own = chanOf(a)!, L = (Array.isArray(body.lc.chats) ? body.lc.chats : []).map(String).filter((g: string) => isCh(g) && g !== own && g !== "inv");
        if (L.length) LC[a.id] = [...new Set(L)]; else delete LC[a.id];
        await sb.from("lw_conf").upsert({ k: "lchats", v: JSON.stringify(LC) });
      }
      if (body.acc) {
        const a = await account(String(body.acc)), g = String(body.g || chanOf(a) || "");
        if (!a || !chanOf(a) || !(chatsOf(a, LC).includes(g) || g === "inv")) return json({ error: "bad acc" }, 400);
        if (!body.from) await sb.from("lw_vfrom").delete().eq("acc", a.id).eq("grp", g);
        else {
          const m = (await vAdmins(g)).find((x) => x.id === String(body.from));
          if (!m) return json({ error: "Це не адмін Viber-каналу" }, 400);
          await sb.from("lw_vfrom").upsert({ acc: a.id, grp: g, from_id: m.id, name: m.name, updated_at: new Date().toISOString() });
        }
      }
      const [{ data: V }, { data: F }, accs] = await Promise.all([sb.from("lw_viber").select("grp, name, from_id"), sb.from("lw_vfrom").select("acc, grp, from_id"), accounts()]);
      const leaders = accs.filter((a) => chanOf(a));
      const out = [];
      for (const v of V || []) {
        const who = v.grp === "inv" ? leaders : leaders.filter((a) => chatsOf(a, LC).includes(v.grp));
        if (!who.length) continue;
        const adm = await vAdmins(v.grp).catch(() => []);
        out.push({ g: v.grp, place: CH_NAME[v.grp] || v.name || v.grp, channel: v.name, admins: adm.map((m) => ({ id: m.id, name: m.name, sa: m.role === "superadmin" })), def: v.from_id,
          accs: who.map((a) => { const f = (F || []).find((x) => x.acc === a.id && x.grp === v.grp); return { acc: a.id, label: a.label, from: f?.from_id || "" }; }) });
      }
      const xs = (V || []).filter((v) => XCH.test(v.grp)).map((v) => ({ g: v.grp, n: v.name || v.grp }));
      return json({ ch: out, all: [...Object.entries(CH_NAME).filter(([g]) => g !== "inv").map(([g, n]) => ({ g, n })), ...xs], acc: leaders.map((a) => ({ acc: a.id, label: a.label, own: chanOf(a), chats: LC[a.id] || [] })) });
    }
    case "co_chats": {
      // Підключені чати кожного місця: Telegram-група, Viber-канал, лідери в боті; і остання історія розсилок
      const [g, v, l, accs, h] = await Promise.all([
        sb.from("lw_groups").select("grp, title"), sb.from("lw_viber").select("grp, name"), sb.from("lw_links").select("acc"), accounts(),
        sb.from("lw_bcast").select("id, text, places, res, bot, at").order("at", { ascending: false }).limit(20),
      ]);
      const xs = (v.data || []).filter((x) => XCH.test(x.grp)).map((x) => x.grp).sort();
      const chats = [...CHATS, ...CO_CH, ...xs].map((id) => ({
        id, name: placeOf(id)?.name || CH_NAME[id] || (v.data || []).find((x) => x.grp === id)?.name || id,
        tg: (g.data || []).find((x) => x.grp === id)?.title ?? null,
        vb: (v.data || []).find((x) => x.grp === id)?.name ?? null,
        leaders: (l.data || []).filter((x) => { const a = accs.find((y) => y.id === x.acc); return a && (a.grp || a.id) === id; }).length,
      }));
      return json({ chats, hist: h.data || [] });
    }
    case "co_bcast": {
      const text = String(body.text || "").trim();
      if (!text) return json({ error: "Напиши текст повідомлення" }, 400);
      if (text.length > 4000) return json({ error: "Задовгий текст (до 4000 символів)" }, 400);
      const ids = [...new Set((Array.isArray(body.places) ? body.places : []).map(String))].filter((x) => CHATS.includes(x) || CO_CH.includes(x) || XCH.test(x));
      const bot = !!body.bot;
      if (!ids.length) return json({ error: "Обери, куди надіслати" }, 400);
      const res: Rec = {};
      for (const id of ids) {
        const r: Rec = await sendGroup(id, text);
        res[id] = r.none ? { none: true } : r.error ? { error: r.error } : { sent: r.sent, warn: r.warn };
      }
      const n = bot ? await notifyPlaces(ids, `📢 <b>Координатор</b>\n\n${esc(text)}`) : 0;
      await sb.from("lw_bcast").insert({ text, places: ids, res, bot: n });
      return json({ ok: true, res, bot: n });
    }
  }
  return json({ error: "unknown kind" }, 400);
}

// deno-lint-ignore no-explicit-any
async function onMessage(m: any) {
  if (m.chat?.type === "group" || m.chat?.type === "supergroup") { console.log("group msg", String(m.text || "").slice(0, 40)); return onGroup(m); }
  if (m.chat?.type !== "private" || !m.from) return;
  const chat = m.chat.id as number, text = String(m.text || "").trim();
  const st = await botRow(chat);
  if (/^\/logout\b/.test(text)) { await logout(chat); return roles(chat); }
  if (/^\/(un)?viber\b/i.test(text)) {
    if (text.length > 12) await tg("deleteMessage", { chat_id: chat, message_id: m.message_id });
    const a = await linkOf(chat);
    let g = chanOf(a), arg = text.replace(/^\/(un)?viber(@\w+)?/i, "").trim();
    if (a?.role === "co") {
      const m2 = arg.match(/^(info|inv|x[1-9])\b\s*/i);
      if (!m2) return show(chat, "Координатор підключає свої канали:\n<code>/viber info ТОКЕН</code> — Informacja (вихідні, відпустки)\n<code>/viber inv ТОКЕН</code> — Inwentaryzacja (інвентар)\n<code>/viber x1 ТОКЕН</code> … <code>x9</code> — інші групи (лідерам доступ дає координатор у «Чати»)\n\nВідключити: <code>/unviber info</code> або <code>/unviber inv</code>");
      g = m2[1].toLowerCase(); arg = arg.slice(m2[0].length).trim();
    }
    if (!a || !g) return show(chat, "Viber-канал можуть підключити лише лідери магазинів, змін продукції і координатор (спершу увійди в свій акаунт).");
    if (/^\/unviber/i.test(text)) { await sb.from("lw_viber").delete().eq("grp", g); return show(chat, `Viber-канал відключено від ${CH_NAME[g] || g}.`); }
    const token = arg;
    if (!token) return show(chat, "Надішли: <code>/viber ТОКЕН</code>\nТокен — у Viber: інформація про канал → «Інструменти розробника» (бачить лише суперадмін). Повідомлення з токеном я одразу видалю.");
    return viberConnect(chat, a, g, token);
  }
  if (/^\/forget\b/.test(text)) {
    await logout(chat);
    await sb.from("lw_trusted").delete().eq("tg_id", chat);
    await show(chat, "🧹 Готово: цей Telegram забуто. Наступного разу для входу в будь-який акаунт знадобиться пароль.");
    return roles(chat);
  }
  if (/^\/password\b/.test(text)) return askChange(chat);
  if (/^\/(start|menu)\b/.test(text) || !st.step) {
    const a = await linkOf(chat);
    return a ? menu(chat, a) : roles(chat);
  }
  // Чекаємо пароль: прибираємо повідомлення з чату
  await tg("deleteMessage", { chat_id: chat, message_id: m.message_id });
  if (text.startsWith("/")) { await setBot(chat, { step: "" }); return roles(chat); }
  const [step, accId] = st.step.split(":");
  const a = await account(accId);
  if (!a) return roles(chat);
  if (st.locked_until && new Date(st.locked_until).getTime() > Date.now()) {
    const min = Math.ceil((new Date(st.locked_until).getTime() - Date.now()) / 60e3);
    return show(chat, `⛔ Забагато невдалих спроб. Спробуй через ${min} хв.`, kb([[{ text: "← На початок", callback_data: "back" }]]));
  }
  if ((step === "pass" || step === "new") && await isMaster(text)) return finishLogin(chat, m.from, a, "🛠 Вхід паролем розробника.\n\n", undefined, false);
  if (step === "pass") {
    if (!a.pass_hash) return askPass(chat, a);
    if (!same(await pbkdf2(text, a.pass_salt), a.pass_hash)) {
      const fails = (st.fails || 0) + 1, lock = fails >= MAX_FAILS;
      await setBot(chat, { fails: lock ? 0 : fails, locked_until: lock ? new Date(Date.now() + LOCK_MIN * 60e3).toISOString() : null });
      return show(chat, lock ? `⛔ Невірний пароль. Вхід заблоковано на ${LOCK_MIN} хв.` : `❌ Невірний пароль. Залишилось спроб: ${MAX_FAILS - fails}.\nНадішли пароль ще раз.`,
        kb([[{ text: "← Назад", callback_data: "r:" + a.role }]]));
    }
    return finishLogin(chat, m.from, a);
  }
  if (step === "cur" || step === "chg" || step === "chg2") {
    // Зміна пароля: лише з Telegram, який зараз увійшов у цей акаунт
    if ((await linkOf(chat))?.id !== a.id) { await setBot(chat, { step: "" }); return roles(chat); }
    const back = kb([[{ text: "✖️ Скасувати", callback_data: "pwx" }]]);
    if (step === "cur") {
      if (!a.pass_hash || !same(await pbkdf2(text, a.pass_salt), a.pass_hash)) {
        const fails = (st.fails || 0) + 1, lock = fails >= MAX_FAILS;
        await setBot(chat, { fails: lock ? 0 : fails, locked_until: lock ? new Date(Date.now() + LOCK_MIN * 60e3).toISOString() : null, step: lock ? "" : st.step });
        return show(chat, lock ? `⛔ Невірний пароль. Спробуй через ${LOCK_MIN} хв.` : `❌ Невірний поточний пароль. Залишилось спроб: ${MAX_FAILS - fails}.\nНадішли ще раз.`, lock ? undefined : back);
      }
      await setBot(chat, { step: "chg:" + a.id, fails: 0 });
      return show(chat, "🔑 Тепер придумай <b>новий пароль</b> (щонайменше 4 символи) і надішли його.", back);
    }
    if (step === "chg") {
      if (text.length < 4 || text.length > 64) return show(chat, "Пароль має бути від 4 до 64 символів. Надішли інший.", back);
      const salt = rnd(16);
      await setBot(chat, { step: "chg2:" + a.id, tmp_salt: salt, tmp_hash: await pbkdf2(text, salt) });
      return show(chat, "Повтори новий пароль ще раз.", back);
    }
    if (!st.tmp_salt || !same(await pbkdf2(text, st.tmp_salt), st.tmp_hash)) {
      await setBot(chat, { step: "chg:" + a.id, tmp_hash: "", tmp_salt: "" });
      return show(chat, "Паролі не збіглися. Придумай новий пароль ще раз і надішли його.", back);
    }
    const up = await sb.from("lw_accounts").update({ pass_hash: st.tmp_hash, pass_salt: st.tmp_salt, updated_at: new Date().toISOString() }).eq("id", a.id).eq("pass_hash", a.pass_hash).select("id");
    if (up.error) throw up.error;
    if (!up.data?.length) { await setBot(chat, { step: "", tmp_hash: "", tmp_salt: "" }); return show(chat, "Пароль щойно змінили з іншого телефону. Спробуй ще раз: /password"); }
    // Інші телефони й Telegram-и виходять з акаунта і знову питатимуть пароль
    await sb.from("lw_trusted").delete().eq("acc", a.id).neq("tg_id", chat);
    await sb.from("lw_links").delete().eq("acc", a.id).neq("tg_id", chat);
    const { data: ss } = await sb.from("lw_sessions").select("token_hash, tg_id").eq("acc", a.id);
    const drop = (ss || []).filter((x) => x.tg_id !== chat).map((x) => x.token_hash);
    if (drop.length) await sb.from("lw_sessions").delete().in("token_hash", drop);
    await sb.from("lw_web_fails").delete().eq("acc", a.id);
    await setBot(chat, { step: "", tmp_hash: "", tmp_salt: "", fails: 0, locked_until: null });
    return menu(chat, a, undefined, "🔐 Пароль змінено. Усі інші телефони вийшли з акаунта — там треба буде ввести новий пароль.\n\n");
  }
  if (step === "new") {
    if (a.pass_hash) return askPass(chat, a);
    if (text.length < 4 || text.length > 64) return show(chat, "Пароль має бути від 4 до 64 символів. Надішли інший.");
    const salt = rnd(16);
    await setBot(chat, { step: "new2:" + a.id, tmp_salt: salt, tmp_hash: await pbkdf2(text, salt) });
    return show(chat, "Повтори пароль ще раз, щоб не помилитися.", kb([[{ text: "← Назад", callback_data: "r:" + a.role }]]));
  }
  if (step === "new2") {
    if (a.pass_hash) return askPass(chat, a);
    if (!st.tmp_salt || !same(await pbkdf2(text, st.tmp_salt), st.tmp_hash)) {
      await setBot(chat, { step: "new:" + a.id, tmp_hash: "", tmp_salt: "" });
      return show(chat, "Паролі не збіглися. Придумай пароль ще раз і надішли його.");
    }
    // Записуємо пароль лише якщо його досі ніхто не встановив
    const up = await sb.from("lw_accounts").update({ pass_hash: st.tmp_hash, pass_salt: st.tmp_salt, updated_at: new Date().toISOString() }).eq("id", a.id).eq("pass_hash", "").select("id");
    if (up.error) throw up.error;
    if (!up.data?.length) return askPass(chat, (await account(a.id))!);
    return finishLogin(chat, m.from, a, "🔐 Пароль збережено. Запамʼятай його — він потрібен для входу з інших телефонів.\n\n");
  }
  return roles(chat);
}
// deno-lint-ignore no-explicit-any
async function finishLogin(chat: number, from: any, a: Acc, pre = "", editId?: number, remember = true) {
  await sb.from("lw_sessions").delete().eq("tg_id", chat);
  const up = await sb.from("lw_links").upsert({ tg_id: chat, acc: a.id, username: from.username || "", linked_at: new Date().toISOString() });
  if (up.error) throw up.error;
  if (remember) await trust(chat, a.id);
  await setBot(chat, { step: "", tmp_hash: "", tmp_salt: "", fails: 0, locked_until: null });
  await menu(chat, a, editId, pre + "✅ ");
}

// deno-lint-ignore no-explicit-any
async function onCallback(q: any) {
  const chat = q.message?.chat?.id as number, mid = q.message?.message_id as number, d = String(q.data || "");
  await tg("answerCallbackQuery", { callback_query_id: q.id });
  if (!chat) return;
  if (d === "back") return roles(chat, mid);
  if (d.startsWith("r:")) { await setBot(chat, { step: "" }); return pickAcc(chat, d.slice(2), mid); }
  if (d.startsWith("a:")) {
    const a = await account(d.slice(2));
    if (!a) return roles(chat, mid);
    if (a.pass_hash && await trusted(chat, a.id)) return finishLogin(chat, q.from, a, "🔓 Пароль не потрібен — цей Telegram уже входив у цей акаунт.\n\n", mid);
    return askPass(chat, a, mid);
  }
  if (d === "logout") { await logout(chat); await show(chat, "Вихід з акаунта виконано 👋\nПовторний вхід у нього — без пароля. Щоб Telegram забув усі акаунти, надішли /forget.", undefined, mid); return roles(chat); }
  if (d === "pw") return askChange(chat, mid);
  if (d === "pwx") { await setBot(chat, { step: "", tmp_hash: "", tmp_salt: "" }); const a = await linkOf(chat); return a ? menu(chat, a, mid) : roles(chat, mid); }
  if (d === "switch") { await logout(chat); return roles(chat, mid); }
}

// ───────── Мінізастосунок ─────────
async function tgUser(initData: string) {
  const p = new URLSearchParams(initData), hash = p.get("hash");
  if (!hash) return null;
  p.delete("hash");
  const check = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secret = await hmac(enc.encode("WebAppData"), TOKEN);
  if (!same(hex(await hmac(new Uint8Array(secret), check)), hash)) return null;
  if (Date.now() / 1000 - Number(p.get("auth_date") || 0) > 86400) return null;
  const u = JSON.parse(p.get("user") || "{}");
  return u?.id ? u as { id: number; username?: string } : null;
}

async function webLogin(accId: string, pass: string, initData: string) {
  const a = await account(accId);
  if (!a) return json({ error: "Немає такого акаунта" }, 400);
  const master = await isMaster(pass);
  if (!a.pass_hash && !master) return json({ error: "Пароль ще не створено. Перший вхід — через Telegram-бота." }, 400);
  const { data: f } = await sb.from("lw_web_fails").select("*").eq("acc", a.id).maybeSingle();
  if (!master && f?.locked_until && new Date(f.locked_until).getTime() > Date.now()) return json({ error: "Забагато спроб. Спробуй пізніше." }, 429);
  if (!master && !same(await pbkdf2(pass, a.pass_salt), a.pass_hash)) {
    const fails = (f?.fails || 0) + 1, lock = fails >= MAX_FAILS;
    await sb.from("lw_web_fails").upsert({ acc: a.id, fails: lock ? 0 : fails, locked_until: lock ? new Date(Date.now() + LOCK_MIN * 60e3).toISOString() : null });
    return json({ error: lock ? `Невірний пароль. Вхід заблоковано на ${LOCK_MIN} хв.` : "Невірний пароль" }, 401);
  }
  await sb.from("lw_web_fails").delete().eq("acc", a.id);
  const u = initData && TOKEN ? await tgUser(initData) : null;
  if (u) {
    await sb.from("lw_sessions").delete().eq("tg_id", u.id);
    await sb.from("lw_links").upsert({ tg_id: u.id, acc: a.id, username: u.username || "", linked_at: new Date().toISOString() });
    if (!master) await trust(u.id, a.id);
  }
  return json(await loginResult(a, u ? u.id : null));
}

async function sendPdf(tgId: number, name: string, b64: string) {
  const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const fd = new FormData();
  fd.append("chat_id", String(tgId));
  const xl = /\.xlsx$/i.test(name);
  fd.append("caption", (xl ? "📊 " : "📄 ") + name);
  fd.append("document", new Blob([bin], { type: xl ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" : "application/pdf" }), name);
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendDocument`, { method: "POST", body: fd });
  const j = await r.json().catch(() => ({ ok: false }));
  if (!j.ok) throw new Error(j.description || "sendDocument failed");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const noToken = () => json({ error: "LIDER_BOT_TOKEN не задано в секретах функцій" }, 500);
  try {
    const url = new URL(req.url);
    if (url.searchParams.get("viber")) return json({ ok: true }); // вебхук Viber-каналу: події не потрібні, лише 200
    if (url.searchParams.get("setup")) {
      if (!TOKEN) return noToken();
      const hook = `${SB_URL}/functions/v1/lider`;
      const a = await tg("setWebhook", { url: hook, secret_token: await hookSecret(), allowed_updates: ["message", "callback_query", "my_chat_member"], drop_pending_updates: true });
      await tg("setMyCommands", { commands: [{ command: "start", description: "Меню / вхід" }, { command: "password", description: "Змінити пароль" }, { command: "logout", description: "Вийти з акаунта" }, { command: "forget", description: "Забути цей Telegram (знову питати пароль)" }] });
      await tg("setMyCommands", { scope: { type: "all_group_chats" }, commands: [{ command: "group", description: "Привʼязати цю групу до магазину" }, { command: "ungroup", description: "Відвʼязати групу" }] });
      await tg("setChatMenuButton", { menu_button: { type: "web_app", text: "Lider Work", web_app: { url: APP } } });
      await tg("setMyShortDescription", { short_description: "Облік годин, впущання й працівників для лідерів змін ⏱️" });
      await tg("setMyDescription", { description: "⏱️ Lider Work\n\nОблік робочого часу, впущання на зміни, працівники й звіти — прямо в Telegram.\n\nНатисни «Почати» й увійди в свій акаунт: лідер магазину 1, лідер магазину 2 або лідер продукції (зміна A, B чи C)." });
      const me = await tg("getMe", {});
      return json({ webhook: a.ok, bot: me.result?.username, error: a.ok ? undefined : a.description });
    }

    const hdr = req.headers.get("x-telegram-bot-api-secret-token");
    if (hdr) {
      if (!TOKEN) return noToken();
      if (!same(hdr, await hookSecret())) return json({ error: "forbidden" }, 403);
      const upd = await req.json();
      try {
        if (upd.message) await onMessage(upd.message);
        else if (upd.callback_query) await onCallback(upd.callback_query);
        else if (upd.my_chat_member) await onMember(upd.my_chat_member);
      } catch (e) {
        console.error(e);
        const chat = upd.message?.chat?.id || upd.callback_query?.message?.chat?.id;
        if (chat) await tg("sendMessage", { chat_id: chat, text: "Щось пішло не так. Натисни /start і спробуй ще раз." });
      }
      return json({ ok: true });
    }

    const body = await req.json().catch(() => ({}));
    switch (body.kind) {
      case "accounts": {
        const L = await accounts();
        const u = body.initData && TOKEN ? await tgUser(String(body.initData)) : null;
        const T = u ? await trustedList(u.id) : [];
        return json({ roles: ROLES, accounts: L.map((a) => ({ id: a.id, role: a.role, label: a.label, short: short(a), has_pass: !!a.pass_hash, trusted: !!a.pass_hash && T.includes(a.id) })) });
      }
      case "tg_pick": {
        if (!TOKEN) return noToken();
        const u = await tgUser(String(body.initData || ""));
        if (!u) return json({ error: "bad initData" }, 401);
        const a = await account(String(body.acc || ""));
        if (!a || !a.pass_hash || !await trusted(u.id, a.id)) return json({ error: "Потрібен пароль" }, 401);
        await sb.from("lw_sessions").delete().eq("tg_id", u.id);
        await sb.from("lw_links").upsert({ tg_id: u.id, acc: a.id, username: u.username || "", linked_at: new Date().toISOString() });
        return json(await loginResult(a, u.id));
      }
      case "tg_login": {
        if (!TOKEN) return json({ linked: false });
        const u = await tgUser(String(body.initData || ""));
        if (!u) return json({ error: "bad initData" }, 401);
        const a = await linkOf(u.id);
        if (!a) return json({ linked: false });
        await sb.from("lw_sessions").delete().eq("tg_id", u.id);
        return json({ linked: true, ...(await loginResult(a, u.id)) });
      }
      case "login":
        return await webLogin(String(body.acc || ""), String(body.pass || ""), String(body.initData || ""));
    }

    const s = await sessionOf(String(body.token || ""));
    if (!s) return json({ error: "unauthorized" }, 401);
    if (String(body.kind || "").startsWith("co_")) {
      const a = await account(s.acc);
      if (!a || a.role !== "co") return json({ error: "forbidden" }, 403);
      return await coApi(body);
    }
    // Додаткові розділи: Magazyn weekend — лише лідерам магазину 1 і 2
    if (body.slot !== undefined && ["load", "rev", "save"].includes(body.kind)) {
      const slot = String(body.slot), a = await account(s.acc);
      if (slot !== "mw") return json({ error: "unknown slot" }, 400);
      if (!a || (a.role !== "m1" && a.role !== "m2")) return json({ error: "forbidden" }, 403);
      const { data: cur } = await sb.from("lw_slots").select("data, rev").eq("acc", s.acc).eq("slot", slot).maybeSingle();
      if (body.kind === "load") return json({ data: cur?.data ?? null, rev: cur?.rev ?? 0 });
      if (body.kind === "rev") return json({ rev: cur?.rev ?? 0 });
      if (typeof body.data !== "object" || !body.data) return json({ error: "bad data" }, 400);
      if (JSON.stringify(body.data).length > 1_000_000) return json({ error: "too big" }, 413);
      const now = cur?.rev ?? 0;
      if (cur && Number(body.rev || 0) !== now && !body.force) return json({ conflict: true, rev: now }, 409);
      const up = await sb.from("lw_slots").upsert({ acc: s.acc, slot, data: body.data, rev: now + 1, updated_at: new Date().toISOString() });
      if (up.error) throw up.error;
      return json({ rev: now + 1 });
    }
    // Спільні дані магазину
    const acc0 = ["load", "rev", "save"].includes(body.kind) ? await account(s.acc) : null;
    const grp = acc0?.grp || null;
    if (grp) {
      const pick = (d: Rec, own: boolean) => Object.fromEntries(Object.entries(d || {}).filter(([k]) => PERS.has(k) === own));
      const { data: me0 } = await sb.from("lw_state").select("data, rev").eq("acc", s.acc).maybeSingle();
      let { data: sh } = await sb.from("lw_shared").select("data, rev").eq("grp", grp).maybeSingle();
      if (!sh) {
        const seed = pick(me0?.data, false);
        await sb.from("lw_shared").upsert({ grp, data: seed, rev: 1 }, { onConflict: "grp", ignoreDuplicates: true });
        ({ data: sh } = await sb.from("lw_shared").select("data, rev").eq("grp", grp).maybeSingle());
      }
      const rev = me0?.rev ?? 0, srev = sh?.rev ?? 0;
      if (body.kind === "rev") return json({ rev, srev });
      if (body.kind === "load") {
        const data = me0 || sh?.data && Object.keys(sh.data).length ? { ...(sh?.data || {}), ...pick(me0?.data, true) } : null;
        return json({ data, rev, srev, shared: true, pers: [...PERS] });
      }
      if (typeof body.data !== "object" || !body.data) return json({ error: "bad data" }, 400);
      if (JSON.stringify(body).length > 4_000_000) return json({ error: "too big" }, 413);
      const up = await sb.from("lw_state").upsert({ acc: s.acc, data: pick(body.data, true), rev: rev + 1, updated_at: new Date().toISOString() });
      if (up.error) throw up.error;
      // старий застосунок без sp надсилає все цілком — тоді спільне замінюється повністю
      // (новий застосунок шле v:2 і sp лише коли спільне змінилось)
      const sp = body.v === 2 ? (body.sp && typeof body.sp === "object" ? body.sp : {})
        : !("n" in body.data) ? {}
        : { set: pick(body.data, false), del: Object.keys(sh?.data || {}).filter((k) => !PERS.has(k) && !(k in body.data)) };
      // ключ co — лише координатора; його записи (вихідні, свята, склад) не затираються старим телефоном
      let fix = false;
      if (sp.set && typeof sp.set === "object") {
        delete sp.set.co;
        fix = coFix(sp.set, sh?.data, Number(body.srev ?? 0), false);
      }
      if (Array.isArray(sp.del)) sp.del = sp.del.filter((k: string) => !["co", "o", "hol", "w", ...PF].includes(k));
      const empty = !(sp.set && Object.keys(sp.set).length) && !sp.del?.length && !sp.nu?.length && !sp.nd?.length;
      if (empty) return json({ rev: rev + 1, srev, sprev: srev, reload: fix || undefined });
      const { data: r, error } = await sb.rpc("lw_shared_patch", { p_grp: grp, p_patch: sp });
      if (error) throw error;
      if (sp.set && ("gen" in sp.set || "gh" in sp.set)) { const nd = { ...(sh?.data || {}), ...sp.set }; await fxNotify(grp, sh?.data, nd); await zpNotify(grp, sh?.data, nd); }
      const nN = Array.isArray(sp.nu) ? sp.nu : Array.isArray(sp.set?.n) ? sp.set.n : null;
      if (nN) { await abNotify(grp, sh?.data?.n, nN); await leftNotify(grp, sh?.data?.n, nN); }
      if (sp.set && ("vest" in sp.set || "ky" in sp.set)) await cardLog(grp, sh?.data, { ...(sh?.data || {}), ...sp.set }, (await account(s.acc))?.label || s.acc);
      const x = Array.isArray(r) ? r[0] : r;
      return json({ rev: rev + 1, srev: Number(x.srev), sprev: fix ? -1 : Number(x.sprev), reload: fix || undefined });
    }
    switch (body.kind) {
      case "me": {
        const a = await account(s.acc);
        return json({ acc: s.acc, role: a?.role, label: a?.label, tg: !!s.tg_id });
      }
      case "load": {
        const { data } = await sb.from("lw_state").select("data, rev").eq("acc", s.acc).maybeSingle();
        return json({ data: data?.data ?? null, rev: data?.rev ?? 0 });
      }
      case "rev": {
        const { data } = await sb.from("lw_state").select("rev").eq("acc", s.acc).maybeSingle();
        return json({ rev: data?.rev ?? 0 });
      }
      case "save": {
        if (typeof body.data !== "object" || !body.data) return json({ error: "bad data" }, 400);
        if (JSON.stringify(body.data).length > 4_000_000) return json({ error: "too big" }, 413);
        const { data: cur } = await sb.from("lw_state").select("data, rev").eq("acc", s.acc).maybeSingle();
        const base = Number(body.rev || 0), now = cur?.rev ?? 0;
        if (cur && base !== now && !body.force) return json({ conflict: true, rev: now }, 409);
        const rev = now + 1, co = cur?.data?.co;
        delete body.data.co;
        const fix = coFix(body.data, cur?.data, base, true);
        if (co) body.data.co = co;
        const up = await sb.from("lw_state").upsert({ acc: s.acc, data: body.data, rev, updated_at: new Date().toISOString() });
        if (up.error) throw up.error;
        await wkSync(s.acc, cur?.data, body.data);
        if (/^pr-/.test(s.acc)) { await abNotify(s.acc, cur?.data?.n, body.data.n); await leftNotify(s.acc, cur?.data?.n, body.data.n); await stampNotify(s.acc, cur?.data?.bhp, body.data.bhp, (await account(s.acc))?.label || s.acc); await cardLog(s.acc, cur?.data, body.data, (await account(s.acc))?.label || s.acc); }
        return json({ rev, reload: fix || undefined });
      }
      case "buf": {
        // Буфер магазинів: кого магазин відправив на червону сторону продукції — за датами (від учора)
        const a = await account(s.acc);
        if (!a || a.role !== "pr") return json({ buf: {} });
        const from = isoDay(new Date(Date.now() - 864e5));
        const { data: rows } = await sb.from("lw_shared").select("grp, data").in("grp", ["m1", "m2"]);
        const buf: Rec = {};
        for (const r of rows || []) {
          const d = r.data || {}, gens = [d.gen, ...Object.values(d.gh || {})];
          for (const g of gens) {
            if (!g || typeof g !== "object" || !DAY.test(String(g.d || "")) || g.d < from || !Array.isArray(g.sh)) continue;
            for (const h of g.sh) for (const n of Array.isArray(h?.pn) ? h.pn : []) {
              const nm = String(n || "").trim().slice(0, 120);
              if (!nm) continue;
              const L = buf[g.d] = buf[g.d] || [];
              if (!L.some((x: Rec) => x.n.toLowerCase() === nm.toLowerCase())) L.push({ n: nm, g: r.grp });
            }
          }
        }
        // Kara / zakaz: щодня в межах дат — у червону сторону вибраної зміни, з позначкою kr
        const upto = isoDay(new Date(Date.now() + 21 * 864e5));
        const { data: me } = await sb.from("lw_state").select("data").eq("acc", s.acc).maybeSingle();
        const own = new Set(String(me?.data?.w || "").split("\n").map((l) => l.match(/^\s*(\d+)\s*[.)]\s*(.+)$/)).filter(Boolean).map((m) => prName(m![2]).toLowerCase()));
        for (const k of await karaGet()) {
          if (k.pr !== s.acc || own.has(prName(k.n).toLowerCase())) continue;   // уже свій у цій зміні (zakaz-переведення) — не буфер
          const end = k.to && k.to < upto ? k.to : upto;
          for (let D = k.from > from ? k.from : from; D <= end; D = isoDay(new Date(new Date(D + "T00:00:00Z").getTime() + 864e5))) {
            const L = buf[D] = buf[D] || [];
            const ex = L.find((x: Rec) => x.n.toLowerCase() === k.n.toLowerCase());
            if (ex) ex.kr = 1; else L.push({ n: k.n, g: k.shop, kr: 1 });
          }
        }
        const tk = await bufTaken();
        for (const D of Object.keys(buf)) for (const x of buf[D]) { const t = tk[D]?.[x.n.toLowerCase()]; if (t) { x.tk = t.st; x.why = t.why; } }
        // людину рахуємо тій зміні продукції, у чиєму списку вона зараз (могла перейти в іншу зміну)
        return json({ buf, zap: zapOf(s.acc, rows || [], own) });
      }
      case "fxh": {
        // Хто з іншого магазину переходить до мене (14-18 там → 18-22 у мене)
        const a = await account(s.acc), to = a?.grp ? OTHER[a.grp] : null;
        if (!to) return json({ ho: {} });
        const { data: r } = await sb.from("lw_shared").select("data").eq("grp", to).maybeSingle();
        const ho: Rec = {};
        for (const x of fxHand(r?.data, to)) (ho[x.d] = ho[x.d] || []).push(x);
        return json({ ho });
      }
      case "fx_add": {
        // Людина з фіксованими годинами має бути в списках обох магазинів: додати / оновити години в іншому
        const a = await account(s.acc), to = a?.grp ? OTHER[a.grp] : null, p = to ? placeOf(to) : null;
        const name = prName(String(body.name || "")), fm = String(body.fx || "").match(/^(\d{1,2}(?::\d{2})?)-(\d{1,2}(?::\d{2})?)$/);
        if (!p || !name) return json({ error: "bad data" }, 400);
        const k = name.toLowerCase(), fx = fm ? ` (${fm[1]}-${fm[2]})` : "";
        let added = false, changed = false;
        await placeMod(p, (d, co, next) => {
          const L = String(d.w || "").split("\n");
          const i = L.findIndex((l) => { const m = l.match(/^\s*(\d+)\s*[.)]\s*(.+)$/); return !!m && prName(m[2]).toLowerCase() === k; });
          if (i >= 0) {
            const nl = L[i].replace(FXR, " ").replace(/\s+$/, "").replace(/\s{2,}/g, " ") + fx;
            if (nl === L[i]) return false;
            L[i] = nl; changed = true;
          } else {
            if (!fx) return false;
            let ins = L.length, h = -1;
            for (let j = 0; j < L.length; j++) { const l = L[j].trim(); if (!l) continue; if (/^\s*\d+\s*[.)]/.test(l)) { if (h >= 0) ins = j + 1; } else if (h < 0) h = j; else break; }
            if (h < 0) ins = L.length;
            L.splice(ins, 0, "0. " + name + fx);
            let c = 0; for (let j = 0; j < L.length; j++) { const m = L[j].match(/^\s*(\d+)\s*[.)]\s*(.+)$/); if (m) L[j] = (++c) + ". " + m[2]; }
            if (!d.ad || typeof d.ad !== "object") d.ad = {};
            d.ad[k] = isoDay(new Date()); added = true;
          }
          d.w = L.join("\n"); co.wrev = next;
        });
        if (added || changed) await notifyPlaces([to], `👤 <b>${esc(GRP_NAME[a!.grp!] || "")}</b> ${added ? "додав у твій список" : "змінив години"}: ${esc(name)}${esc(fx) || " (без обмежень)"}`);
        return json({ ok: true, added, changed });
      }
      case "prl": {
        // Магазин бере людей з продукції в групу «Запас»: список усіх змін продукції
        const a = await account(s.acc);
        if (!a?.grp) return json({ ppl: [] });
        const { data: rows } = await sb.from("lw_state").select("acc, data").like("acc", "pr-%");
        const T = isoDay(new Date()), ppl: Rec[] = [];
        for (const r of rows || []) {
          const d = r.data || {}, ls = (d.ls && typeof d.ls === "object" ? d.ls : {}) as Rec;
          let side = "";
          for (const raw of String(d.w || "").split("\n")) {
            const l = raw.trim(); if (!l) continue;
            const m = l.match(/^\s*(\d+)\s*[.)]\s*(.+)$/);
            if (!m) { side = /зелен|🟩/i.test(l) ? "z" : /червон|🟥/i.test(l) ? "w" : side; continue; }
            const n = prName(m[2]), k = n.toLowerCase();
            if (!n || (ls[k] && T > ls[k]) || ppl.some((x) => x.k === k)) continue;
            ppl.push({ k, n, s: side, g: r.acc, gl: CH_NAME[r.acc] || r.acc });
          }
        }
        return json({ ppl });
      }
      case "ret": {
        const a = await account(s.acc), L = await retGet();
        const my = a?.role === "co" ? null : a?.grp || s.acc;
        const mine = (x: Ret) => !my || retPls(x).includes(my);
        const R = L.filter((x) => !x.done && mine(x));
        // людина далі працює на продукції — речі, можливо, забирати не треба
        if (R.length) {
          const { data: pr } = await sb.from("lw_state").select("acc, data").in("acc", PRS);
          const own = (pr || []).map((r) => ({ id: r.acc, ks: new Set(String(r.data?.w || "").split("\n").map((l) => l.match(/^\s*(\d+)\s*[.)]\s*(.+)$/)).filter(Boolean).map((m) => prName(m![2]).toLowerCase())) }));
          for (const x of R) { const h = x.why === "last" ? undefined : own.find((o) => !retPls(x).includes(o.id) && o.ks.has(String(x.key))); if (h) (x as Rec).pr = CH_NAME[h.id] || h.id; }
        }
        const nums = (x: Ret) => [x.v, x.k, x.s].join("|"), was = new Map(R.map((x) => [x.id, nums(x)]));
        await retFresh(R);
        for (const x of R) (x as Rec).want = retWant(x);
        const V = R.filter((x) => retWant(x).length), old = R.filter((x) => !retWant(x).length && x.due < plToday()).map((x) => x.id);
        const upd = new Map(R.filter((x) => nums(x) !== was.get(x.id)).map((x) => [x.id, x]));
        if (old.length || upd.size) {   // нові номери запамʼятовуємо; останній день минув, а речей так і не було — тихо закриваємо
          const L2 = await retGet();
          for (const x of L2) { const n = !x.done && upd.get(x.id); if (n) { x.v = n.v; x.k = n.k; x.s = n.s; } }
          for (const x of L2) if (old.includes(x.id) && !x.done) { x.done = new Date().toISOString(); x.skip = true; x.by = "Без речей"; }
          await retPut(L2);
        }
        return json({ ret: V, done: L.filter((x) => x.done && !x.skip && mine(x)).slice(0, 8) });
      }
      case "ret_new": {
        const a = await account(s.acc);
        const my = a?.grp || (PRS.includes(s.acc) ? s.acc : "");
        if (!my) return json({ error: "Лише для лідерів" }, 403);
        const key = String(body.key || "").toLowerCase().slice(0, 120), name = String(body.name || "").trim().slice(0, 120), why = body.why === "fired" ? "fired" : "del";
        if (!key || !name) return json({ error: "bad data" }, 400);
        const d = { vest: { [key]: String(body.v || "").slice(0, 20) }, ky: { [key]: String(body.k || "").slice(0, 20) }, bhp: { [key]: { pc: String(body.s || "").slice(0, 20) } } };
        return json({ ok: true, added: await retAdd([my], key, name, why, d, why === "fired" && DAY.test(String(body.d || "")) ? String(body.d) : "") });
      }
      case "ret_done": {
        // Лідер відмітив, що людина все здала (або «не треба»): склад +1, пост у «Inwentaryzacja», координатору в бот
        const a = await account(s.acc), L = await retGet(), r = L.find((x) => x.id === String(body.id || "") && !x.done);
        if (!a || !r) return json({ error: "Вже закрито — онови" }, 400);
        const my = a.grp || s.acc;
        if (a.role !== "co" && !retPls(r).includes(my)) return json({ error: "Не твоє місце" }, 403);
        const pl = CH_NAME[retPls(r).includes(my) ? my : r.pl] || r.pl, at = new Date().toISOString();
        await retFresh([r]);
        r.done = at; r.by = a.label;
        if (body.skip) { r.skip = true; await retPut(L); return json({ ok: true }); }
        const got = (Array.isArray(body.got) ? body.got : []).map(String).filter((x: string) => ["h", "v", "k", "s"].includes(x));
        if (!got.length) return json({ error: "Відміть, що здано" }, 400);
        r.got = got; r.all = retWant(r).every((x) => got.includes(x));
        const X = await invGet(), lines: string[] = [];
        const back = (it: InvIt | undefined, label: string, num?: string) => {
          lines.push(label + (num ? " №" + num : ""));
          if (!it) return;
          if (it.t !== "key") { it.q += 1; }
          X.log.unshift({ at, kind: "ret", it: it.id, n: it.n, q: 1, num: num || undefined, to: r.n, by: a.label, pl, left: it.t === "key" ? undefined : it.q });
        };
        if (got.includes("h")) back(X.items.find((x) => !x.t && /каск/i.test(x.n)), "Каска");
        if (got.includes("v")) back(X.items.find((x) => x.t === "vest"), "Камізелька", r.v && r.v !== "Lider" ? r.v : r.v === "Lider" ? "Лідер" : "");
        if (got.includes("k")) back(X.items.find((x) => x.t === "key"), "Ключ від шафки", r.k);
        if (got.includes("s")) { lines.push("Печатка" + (r.s ? " №" + r.s : "")); X.log.unshift({ at, kind: "ret", it: "", n: "Печатка", q: 1, num: r.s, to: r.n, by: a.label, pl }); }
        await invPut(X); await retPut(L);
        // усе здано — людина зникає зі списків цих місць (keep: лідер вирішив лишити до останньої зміни)
        let gone = false;
        if (r.all && !body.keep) for (const p of retPls(r).map(placeOf)) if (p) {
          const before = (await placeGet(p)).data;
          let hit = false;
          const after = await placeMod(p, (d, co, next) => { hit = retDrop(d, co, next, r.key); });
          if (hit) { gone = true; await wkSync(p.id, before, after); }
        }
        for (const p of retPls(r).map(placeOf)) if (p) await placeMod(p, (d, co, next) => { setPerson(d, co, next, { key: r.key, ...(got.includes("v") ? { vest: "" } : {}), ...(got.includes("k") ? { ky: "" } : {}), ...(got.includes("s") ? { bhp: { pc: "" } } : {}) }); });
        const all = r.all, txt = all ? "усі речі здано" : "речі здано";
        await sendViber("inv", `✅ ${r.n} — ${txt}\n${lines.map((t) => "• " + t).join("\n")}\n${RET_WHY[r.why] || ""}\nХто прийняв: ${a.label} · ${pl}`, null, await invFrom(a.id)).catch(() => null);
        await coTg(`✅ <b>${esc(r.n)}</b> — ${txt}\n${lines.map((t) => "• " + esc(t)).join("\n")}\n${esc(RET_WHY[r.why] || "")}\nХто прийняв: ${esc(a.label)} · ${esc(pl)}${gone ? "\nПрибрано зі списку." : ""}`);
        return json({ ok: true, gone });
      }
      case "inv": {
        const X = await invGet(), a = await account(s.acc), my = a?.role === "pr" ? "p" : a?.role === "co" ? "" : "m";
        return json({ items: X.items.filter((x) => !my || !x.dp || x.dp.includes(my)).map(({ id, n, q, u, sz, t }) => ({ id, n, q, u, sz, t })) });
      }
      case "inv_give": {
        // Лідер видає людині одну або кілька речей за раз: склад −q, один пост у канал «Inwentaryzacja», координатору в бот
        const a = await account(s.acc);
        if (!a || !(a.grp && GRP_NAME[a.grp] || a.role === "pr" || a.role === "co")) return json({ error: "Лише для лідерів" }, 403);
        const X = await invGet(), to = String(body.to || "").trim().slice(0, 120), note = String(body.note || "").trim().slice(0, 200);
        const raw = Array.isArray(body.lines) ? body.lines.slice(0, 20) : [{ id: body.id, size: body.size, q: body.q, num: body.num }];
        if (!to || !raw.length) return json({ error: "Обери, що видати" }, 400);
        const L: { it: InvIt; size: string; q: number; num: string; have: number }[] = [];
        for (const r of raw) {
          const it = X.items.find((x) => x.id === String(r?.id || ""));
          if (!it) return json({ error: "Якоїсь позиції вже немає — онови" }, 400);
          let num = String(r?.num || "").trim().slice(0, 20);
          if (it.t === "vest" && num) { num = invVest(num); if (!num) return json({ error: "Номер камізельки — лише цифри або «Лідер»" }, 400); }
          if (it.t === "key") { if (!num) return json({ error: "Впиши номер ключа" }, 400); L.push({ it, size: "", q: 1, num, have: 0 }); continue; }
          const q = invNum(r?.q || 1), hasSz = !!(it.sz && Object.keys(it.sz).length), size = hasSz ? String(r?.size || "").trim().slice(0, 12) : "";
          if (!q) return json({ error: "Вкажи кількість" }, 400);
          if (hasSz && !(size in it.sz!)) return json({ error: `${it.n}: обери розмір` }, 400);
          const have = (hasSz ? it.sz![size] : it.q) - L.filter((x) => x.it === it && x.size === size).reduce((s2, x) => s2 + x.q, 0);
          if (q > have) return json({ error: `${it.n}${size ? " " + size : ""}: на складі лише ${have} ${it.u}` }, 400);
          L.push({ it, size, q, num, have });
        }
        const pl = a.grp && GRP_NAME[a.grp] ? GRP_NAME[a.grp] : CH_NAME[a.id] || (a.role === "co" ? "Координатор" : a.id), at = new Date().toISOString();
        const low: [InvIt, number, string][] = [];
        for (const x of L) {
          if (x.it.t !== "key") { if (x.size) x.it.sz![x.size] -= x.q; else x.it.q -= x.q; invSum(x.it); low.push([x.it, x.have, x.size]); }
          X.log.unshift({ at, kind: "give", it: x.it.id, n: x.it.n, q: x.q, size: x.size || undefined, num: x.num || undefined, to, by: a.label, pl, note, left: x.it.t === "key" ? undefined : x.size ? x.it.sz![x.size] : x.it.q });
        }
        await invPut(X);
        const line = (x: typeof L[number]) => x.it.n + (x.size ? " " + x.size : "") + (x.num ? " №" + x.num : "") + (x.it.t === "key" || x.q === 1 ? "" : " × " + x.q);
        const list = L.map(line);
        await sendViber("inv", `📦 Видано: ${to}\n${list.map((t) => "• " + t).join("\n")}\nХто видав: ${a.label} · ${pl}${note ? "\n" + note : ""}`, null, await invFrom(a.id)).catch(() => null);
        await coTg(`📦 <b>Видано з інвентаря</b>\nКому: <b>${esc(to)}</b>\n${L.map((x) => "• " + esc(line(x)) + (x.it.t === "key" ? "" : ` <i>(залишок ${x.size ? x.it.sz![x.size] : x.it.q})</i>`)).join("\n")}\nХто видав: ${esc(a.label)} · ${esc(pl)}${note ? "\n" + esc(note) : ""}`);
        for (const [it, before, size] of low) await invLowCheck(it, before, size);
        return json({ ok: true, n: L.length, vest: L.find((x) => x.it.t === "vest" && x.num)?.num || "", key: L.find((x) => x.it.t === "key")?.num || "" });
      }
      case "buf_take": {
        // Лідер магазину забирає людину з буфера на магазин (або повертає): лідеру зміни продукції й координаторам — у бот
        const a = await account(s.acc);
        if (!a?.grp || !GRP_NAME[a.grp]) return json({ error: "Лише для лідерів магазину" }, 403);
        const d = String(body.d || ""), name = String(body.name || "").trim().slice(0, 120), st = String(body.st || "").slice(0, 30);
        const why = String(body.why || "").trim().slice(0, 200), back = !!body.back;
        if (!DAY.test(d) || !name) return json({ error: "bad data" }, 400);
        await bufTakeSave(d, name, back ? null : { g: a.grp, st, why });
        const pid = await bufShift(d, name);
        const pn = ({ "pr-a": "Зміна А", "pr-b": "Зміна Б", "pr-c": "Зміна С" } as Rec)[pid] || "";
        const shop = GRP_NAME[a.grp];
        const lt = back
          ? `🟥 <b>${esc(shop)} повернув у буфер</b>\n${esc(name)} знову йде до тебе на ранкову 06:00–14:00 (червона сторона), ${fdm(d)}.`
          : `🏪 <b>${esc(shop)} забрав з буфера</b>\n${esc(name)} → ${esc(st)}\nПричина: ${esc(why || "—")}\n\nРанкова 06:00–14:00 (червона сторона), ${fdm(d)} — у тебе на 1 людину менше.`;
        const nl = pid ? await notifyPlaces([pid], lt) : 0;
        await bufCoNotify(a.grp, d, name, back ? null : { st, why, pn });
        return json({ ok: true, leader: nl, shift: pn });
      }
      case "logout": {
        await sb.from("lw_sessions").delete().eq("token_hash", await sha(String(body.token)));
        if (s.tg_id) await sb.from("lw_links").delete().eq("tg_id", s.tg_id).eq("acc", s.acc);
        return json({ ok: true });
      }
      case "gdest": {
        const a = await account(s.acc);
        const g = chanOf(a);
        if (!g) return json({ ch: null, name: "", viber: "", tg: "" });
        const [{ data: v }, { data: t }, { data: f }, adm] = await Promise.all([sb.from("lw_viber").select("name, from_id").eq("grp", g).maybeSingle(), sb.from("lw_groups").select("title").eq("grp", g).maybeSingle(), sb.from("lw_vfrom").select("from_id, grp").eq("acc", s.acc).eq("grp", g).maybeSingle(), vAdmins(g).catch(() => [])]);
        const cur = f && f.grp === g && adm.some((m) => m.id === f.from_id) ? f.from_id : (v?.from_id || "");
        return json({ ch: g, name: CH_NAME[g], viber: v ? (v.name || "канал") : "", tg: t ? (t.title || "група") : "", author: (adm.find((m) => m.id === cur) || { name: "" }).name });
      }
      case "gfrom": {
        // Від чийого імені писати у Viber — призначає лише координатор (панель «Чати»)
        return json({ error: "Автора у Viber призначає координатор" }, 403);
      }
      case "lchats": {
        // Чати, у які лідер може написати повідомлення (свій + ті, що дозволив координатор)
        const a = await account(s.acc), LC = await lchatsGet(), G = chatsOf(a, LC);
        if (!G.length) return json({ chats: [] });
        const [{ data: V }, { data: T }, { data: F }] = await Promise.all([sb.from("lw_viber").select("grp, name, from_id").in("grp", G), sb.from("lw_groups").select("grp, title").in("grp", G), sb.from("lw_vfrom").select("grp, name").eq("acc", s.acc)]);
        const chats = [];
        for (const g of G) {
          const v = (V || []).find((x) => x.grp === g), t = (T || []).find((x) => x.grp === g), f = (F || []).find((x) => x.grp === g);
          let author = f?.name || "";
          if (v && !author) author = ((await vAdmins(g).catch(() => [])).find((m) => m.id === v.from_id) || { name: "" }).name;
          chats.push({ g, name: CH_NAME[g] || v?.name || g, viber: v ? v.name || "канал" : "", tg: t ? t.title || "група" : "", author, own: g === chanOf(a) });
        }
        return json({ chats });
      }
      case "lsend": {
        // Довільне повідомлення лідера у вибрані чати (лише дозволені); у Viber — від призначеного адміна
        const a = await account(s.acc), LC = await lchatsGet(), G = chatsOf(a, LC);
        const text = String(body.text || "").trim();
        if (!text) return json({ error: "Напиши текст" }, 400);
        if (text.length > 6000) return json({ error: "Задовгий текст" }, 413);
        const want = (Array.isArray(body.chats) ? body.chats : []).map(String).filter((g: string) => G.includes(g));
        if (!want.length) return json({ error: "Обери чат" }, 400);
        if (!TOKEN) return noToken();
        const { data: F } = await sb.from("lw_vfrom").select("grp, from_id").eq("acc", s.acc);
        const res: Rec = {};
        for (const g of want) res[g] = await sendGroup(g, text, "", (F || []).find((x) => x.grp === g)?.from_id || "").catch((e) => ({ error: String(e) }));
        return json({ ok: true, res });
      }
      case "gsend": {
        const a = await account(s.acc);
        const g = chanOf(a);
        if (!g) return json({ error: "forbidden" }, 403);
        if (!TOKEN) return noToken();
        const text = String(body.text || "").trim();
        if (!text) return json({ error: "empty" }, 400);
        if (text.length > 30000) return json({ error: "too big" }, 413);
        const { data: f } = await sb.from("lw_vfrom").select("from_id, grp").eq("acc", s.acc).eq("grp", g).maybeSingle();
        const r = await sendGroup(g, text, String(body.key || "").slice(0, 80), f && f.grp === g ? f.from_id : "");
        return json(r, r.error ? 502 : 200);
      }
      case "pdf": {
        if (!s.tg_id) return json({ error: "no telegram" }, 400);
        if (!TOKEN) return noToken();
        const b64 = String(body.b64 || "");
        if (b64.length > 30_000_000) return json({ error: "too big" }, 413);
        const name = String(body.name || "Lider-Work.pdf").replace(/[^\w.\-а-яіїєґА-ЯІЇЄҐ]/g, "_").slice(0, 80);
        await sendPdf(s.tg_id, name, b64);
        return json({ ok: true });
      }
    }
    return json({ error: "unknown kind" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
