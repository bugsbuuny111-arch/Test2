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
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// ───────── Акаунти ─────────
type Acc = { id: string; role: string; grp?: string | null; label: string; sort: number; pass_hash: string; pass_salt: string };
const ROLES: [string, string][] = [["m1", "🏬 Лідер магазину 1"], ["m2", "🏬 Лідер магазину 2"], ["pr", "🏭 Лідер продукції"]];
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
async function menu(chat: number, a: Acc, editId?: number, hello = "") {
  await show(chat, `${hello}Ти увійшов як <b>${esc(a.label)}</b>.\n\nНатисни «Відкрити Lider Work» — застосунок відкриється прямо в Telegram, з твоїми даними.`,
    kb([
      [{ text: "⏱️ Відкрити Lider Work", web_app: { url: APP } }],
      [{ text: "🔄 Змінити акаунт", callback_data: "switch" }, { text: "🚪 Вийти", callback_data: "logout" }],
    ]), editId);
}
async function logout(id: number) {
  await sb.from("lw_links").delete().eq("tg_id", id);
  await sb.from("lw_sessions").delete().eq("tg_id", id);
}

// ───────── Група магазину: сюди йдуть списки з генератора ─────────
const GRP_NAME: Record<string, string> = { m1: "Магазин 1", m2: "Магазин 2" };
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
async function viberConnect(chat: number, a: Acc, token: string) {
  const hook = await vb(token, "set_webhook", { url: `${SB_URL}/functions/v1/lider?viber=1` });
  if (hook.status !== 0) return show(chat, `❌ Viber не прийняв токен (${esc(hook.status_message || hook.status)}). Перевір, що скопіював його повністю з «Інструменти розробника» каналу.`);
  const info = await vb(token, "get_account_info", {});
  if (info.status !== 0) return show(chat, `❌ Не вдалося прочитати канал (${esc(info.status_message || info.status)}).`);
  // deno-lint-ignore no-explicit-any
  const sa = (info.members || []).find((m: any) => m.role === "superadmin") || (info.members || [])[0];
  if (!sa?.id) return show(chat, "❌ Не знайшов суперадміна каналу. Токен має взяти саме суперадмін (творець) каналу.");
  const t = await vb(token, "post", { from: sa.id, type: "text", text: `✅ Канал підключено до Lider Work (${GRP_NAME[a.grp!]}). Сюди надходитимуть списки з генератора змін.` });
  if (t.status !== 0) return show(chat, `❌ Тестове повідомлення не надіслалось (${esc(t.status_message || t.status)}).`);
  const up = await sb.from("lw_viber").upsert({ grp: a.grp, token, from_id: sa.id, name: String(info.name || ""), by_acc: a.id, updated_at: new Date().toISOString() });
  if (up.error) throw up.error;
  await show(chat, `✅ Viber-канал <b>${esc(info.name || "")}</b> підключено до ${GRP_NAME[a.grp!]}.\nПісля «Скопіювати» список піде і в Telegram, і у Viber.\n\nВідключити: /unviber`);
}
const CHG = "Зміни ‼️";
type Prev = { text: string; tg_chat: number | null; tg_msg: number | null } | null;
async function sendViber(grp: string, text: string, prev: Prev) {
  const { data: v } = await sb.from("lw_viber").select("token, from_id, name").eq("grp", grp).maybeSingle();
  if (!v) return null;
  // Viber-канал не вміє редагувати чи цитувати — надсилаємо новий список з позначкою
  const r = await vb(v.token, "post", { from: v.from_id, type: "text", text: ((prev ? CHG + "\n\n" : "") + text).slice(0, 7000) });
  return r.status === 0 ? { ok: true } : { error: "Viber: " + (r.status_message || r.status) };
}
// key — день і зміна генератора: повторне надсилання того самого списку зі змінами
// редагує повідомлення в Telegram і відповідає на нього «Зміни ‼️», у Viber — новий пост
async function sendGroup(grp: string, text: string, key = "") {
  let prev: Prev = null;
  if (key) {
    const { data } = await sb.from("lw_posts").select("text, tg_chat, tg_msg").eq("grp", grp).eq("key", key).maybeSingle();
    prev = data as Prev;
    if (prev && prev.text === text) return { ok: true, same: true };
  }
  const [t, v] = await Promise.all([sendTg(grp, text, prev), sendViber(grp, text, prev)]);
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
    if (!a?.grp || !GRP_NAME[a.grp]) return show(chat, "Viber-канал можуть підключити лише лідери магазину 1 і 2 (спершу увійди в свій акаунт).");
    if (/^\/unviber/i.test(text)) { await sb.from("lw_viber").delete().eq("grp", a.grp); return show(chat, `Viber-канал відключено від ${GRP_NAME[a.grp]}.`); }
    const token = text.replace(/^\/viber(@\w+)?/i, "").trim();
    if (!token) return show(chat, "Надішли: <code>/viber ТОКЕН</code>\nТокен — у Viber: інформація про канал → «Інструменти розробника» (бачить лише суперадмін). Повідомлення з токеном я одразу видалю.");
    return viberConnect(chat, a, token);
  }
  if (/^\/forget\b/.test(text)) {
    await logout(chat);
    await sb.from("lw_trusted").delete().eq("tg_id", chat);
    await show(chat, "🧹 Готово: цей Telegram забуто. Наступного разу для входу в будь-який акаунт знадобиться пароль.");
    return roles(chat);
  }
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
async function finishLogin(chat: number, from: any, a: Acc, pre = "", editId?: number) {
  await sb.from("lw_sessions").delete().eq("tg_id", chat);
  const up = await sb.from("lw_links").upsert({ tg_id: chat, acc: a.id, username: from.username || "", linked_at: new Date().toISOString() });
  if (up.error) throw up.error;
  await trust(chat, a.id);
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
  if (d === "logout") { await logout(chat); await show(chat, "Ти вийшов з акаунта 👋\nПовторний вхід у нього — без пароля. Щоб Telegram забув усі акаунти, надішли /forget.", undefined, mid); return roles(chat); }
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
  if (!a.pass_hash) return json({ error: "Пароль ще не створено. Перший вхід — через Telegram-бота." }, 400);
  const { data: f } = await sb.from("lw_web_fails").select("*").eq("acc", a.id).maybeSingle();
  if (f?.locked_until && new Date(f.locked_until).getTime() > Date.now()) return json({ error: "Забагато спроб. Спробуй пізніше." }, 429);
  if (!same(await pbkdf2(pass, a.pass_salt), a.pass_hash)) {
    const fails = (f?.fails || 0) + 1, lock = fails >= MAX_FAILS;
    await sb.from("lw_web_fails").upsert({ acc: a.id, fails: lock ? 0 : fails, locked_until: lock ? new Date(Date.now() + LOCK_MIN * 60e3).toISOString() : null });
    return json({ error: lock ? `Невірний пароль. Вхід заблоковано на ${LOCK_MIN} хв.` : "Невірний пароль" }, 401);
  }
  await sb.from("lw_web_fails").delete().eq("acc", a.id);
  const u = initData && TOKEN ? await tgUser(initData) : null;
  if (u) {
    await sb.from("lw_sessions").delete().eq("tg_id", u.id);
    await sb.from("lw_links").upsert({ tg_id: u.id, acc: a.id, username: u.username || "", linked_at: new Date().toISOString() });
    await trust(u.id, a.id);
  }
  return json(await loginResult(a, u ? u.id : null));
}

async function sendPdf(tgId: number, name: string, b64: string) {
  const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const fd = new FormData();
  fd.append("chat_id", String(tgId));
  fd.append("caption", "📄 " + name);
  fd.append("document", new Blob([bin], { type: "application/pdf" }), name);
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
      await tg("setMyCommands", { commands: [{ command: "start", description: "Меню / вхід" }, { command: "logout", description: "Вийти з акаунта" }, { command: "forget", description: "Забути цей Telegram (знову питати пароль)" }] });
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
      const empty = !(sp.set && Object.keys(sp.set).length) && !sp.del?.length && !sp.nu?.length && !sp.nd?.length;
      if (empty) return json({ rev: rev + 1, srev, sprev: srev });
      const { data: r, error } = await sb.rpc("lw_shared_patch", { p_grp: grp, p_patch: sp });
      if (error) throw error;
      const x = Array.isArray(r) ? r[0] : r;
      return json({ rev: rev + 1, srev: Number(x.srev), sprev: Number(x.sprev) });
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
        const { data: cur } = await sb.from("lw_state").select("rev").eq("acc", s.acc).maybeSingle();
        const base = Number(body.rev || 0), now = cur?.rev ?? 0;
        if (cur && base !== now && !body.force) return json({ conflict: true, rev: now }, 409);
        const rev = now + 1;
        const up = await sb.from("lw_state").upsert({ acc: s.acc, data: body.data, rev, updated_at: new Date().toISOString() });
        if (up.error) throw up.error;
        return json({ rev });
      }
      case "logout": {
        await sb.from("lw_sessions").delete().eq("token_hash", await sha(String(body.token)));
        if (s.tg_id) await sb.from("lw_links").delete().eq("tg_id", s.tg_id).eq("acc", s.acc);
        return json({ ok: true });
      }
      case "group": {
        const a = await account(s.acc);
        if (!a?.grp) return json({ none: true });
        const { data: g } = await sb.from("lw_groups").select("title").eq("grp", a.grp).maybeSingle();
        return json(g ? { title: g.title } : { none: true });
      }
      case "gsend": {
        const a = await account(s.acc);
        if (!a?.grp) return json({ error: "forbidden" }, 403);
        if (!TOKEN) return noToken();
        const text = String(body.text || "").trim();
        if (!text) return json({ error: "empty" }, 400);
        if (text.length > 30000) return json({ error: "too big" }, 413);
        const r = await sendGroup(a.grp, text, String(body.key || "").slice(0, 80));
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
