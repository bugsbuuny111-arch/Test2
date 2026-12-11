import { createClient } from "npm:@supabase/supabase-js@2.45.4";

// Lider Work: фото таблиці «Генератор вікенду» → бот надсилає його лідерові магазину в особистий чат.
//  POST {token, b64 (PNG base64), caption?} — лише лідери магазину 1 і 2, які увійшли через Telegram.
// Сесії й акаунти — ті самі, що в функції lider (lw_sessions, lw_accounts); токен бота — секрет LIDER_BOT_TOKEN.

const TOKEN = (Deno.env.get("LIDER_BOT_TOKEN") || "").trim().replace(/^["']|["']$/g, "").replace(/^bot/i, "").trim();
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const SESSION_DAYS = 60;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const body = await req.json().catch(() => ({}));
    const token = String(body.token || "");
    if (token.length < 32) return json({ error: "unauthorized" }, 401);
    const { data: s } = await sb.from("lw_sessions").select("acc, tg_id, last_seen").eq("token_hash", await sha(token)).maybeSingle();
    if (!s || Date.now() - new Date(s.last_seen).getTime() > SESSION_DAYS * 864e5) return json({ error: "unauthorized" }, 401);
    const { data: a } = await sb.from("lw_accounts").select("role").eq("id", s.acc).maybeSingle();
    if (!a || (a.role !== "m1" && a.role !== "m2")) return json({ error: "forbidden" }, 403);
    if (!s.tg_id) return json({ error: "no telegram" }, 400);
    if (!TOKEN) return json({ error: "LIDER_BOT_TOKEN не задано" }, 500);
    const b64 = String(body.b64 || "");
    if (!b64 || b64.length > 12_000_000) return json({ error: "bad image" }, 413);
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const fd = new FormData();
    fd.append("chat_id", String(s.tg_id));
    fd.append("caption", ("🗓 " + String(body.caption || "MAGAZYN weekend")).slice(0, 200));
    fd.append("photo", new Blob([bin], { type: "image/png" }), "weekend.png");
    const r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendPhoto`, { method: "POST", body: fd });
    const j = await r.json().catch(() => ({ ok: false }));
    if (!j.ok) return json({ error: j.description || "sendPhoto failed" }, 502);
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
