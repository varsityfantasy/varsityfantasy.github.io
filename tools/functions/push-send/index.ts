// Varsity phone notifications sender (Supabase Edge Function "push-send"). Deploy with verify_jwt = false: it checks x-push-secret instead.
// Woken by the league trigger (push_wake) the moment something happens, and by pg_cron every minute (see tools/sql/push_league.sql).
// Sends the due rows of push_queue with Web Push (App Store app: Apple push, apns.mjs, secrets APNS_KEY_P8 / APNS_KEY_ID / APNS_TEAM_ID), remembers them in push_sent, removes dead phones.
// POST {"dry":true} (with the secret header) lists what would be sent and changes nothing: use it once before going live.
// Keys live in the private table push_cfg (row 1: secret, vapid_pub, vapid_priv; no policies, only the service role reads it), so no
// dashboard secrets are needed. SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { pick } from "./plan.mjs";
import { apnsJwt, apnsSend, isApns, jwtFresh } from "./apns.mjs";

const env = (k: string) => Deno.env.get(k) ?? "";
// v1030 look: the school logo as the icon when the alert names a school, one button per kind, the draft clock buzzes and stays up
const SITE = "https://varsityfantasy.github.io/";
let logos: [string, string][] | null = null;
async function logoMap() {
  if (logos) return logos;
  try { const t = await (await fetch(SITE + "logos.js")).text(); const i = t.indexOf("{"), j = t.indexOf("};", i);
    logos = Object.entries(JSON.parse(t.slice(i, j + 1)) as Record<string, string>).sort((a, b) => b[0].length - a[0].length); }
  catch (_) { logos = []; }
  return logos;
}
function iconFor(text: string, map: [string, string][]) {
  let best: [number, string] | null = null;
  for (const [n, f] of map) { const k = text.indexOf(n); if (k >= 0 && (!best || k < best[0])) best = [k, f]; }
  return best ? SITE + best[1] : undefined;
}
const BTN: Record<string, string> = { clock: "Open draft", trade: "Review trade", waiver: "See roster", wager: "See wager", picks: "Make picks", cards: "Open Locker", school: "See scores", league: "Open league", chat: "Reply", admin: "Review" };
// Apple's sign-in token is kept in push_cfg and reused for 45 minutes: Apple refuses senders that make new ones too often
// deno-lint-ignore no-explicit-any
async function apnsToken(sb: any, now: number): Promise<string> {
  const p8 = env("APNS_KEY_P8"), kid = env("APNS_KEY_ID").trim(), team = env("APNS_TEAM_ID").trim();
  if (!p8 || !kid || !team) { console.error("apns: secrets missing, App Store phones skipped"); return ""; }
  try {
    const old = (await sb.from("push_cfg").select("apns_jwt").eq("id", 1).maybeSingle()).data?.apns_jwt;
    if (jwtFresh(old, kid, team, now)) return old;
    const jwt = await apnsJwt(p8, kid, team, now);
    await sb.from("push_cfg").update({ apns_jwt: jwt }).eq("id", 1);
    return jwt;
  } catch (e) { console.error("apns: bad key", String((e as Error).message).slice(0, 120)); return ""; }
}
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return out({ r: "error" }, 405);
  const sb = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
  const cfg = (await sb.from("push_cfg").select("secret,vapid_pub,vapid_priv").eq("id", 1).maybeSingle()).data;
  if (!cfg?.secret || req.headers.get("x-push-secret") !== cfg.secret) return out({ r: "forbidden" }, 403);
  if (!cfg.vapid_pub || !cfg.vapid_priv) {   // first run: make the key pair and keep it in push_cfg (the app reads the public half via push_vapid)
    const k = webpush.generateVAPIDKeys(); cfg.vapid_pub = k.publicKey; cfg.vapid_priv = k.privateKey;
    await sb.from("push_cfg").update({ vapid_pub: k.publicKey, vapid_priv: k.privateKey }).eq("id", 1).is("vapid_pub", null);
    const again = (await sb.from("push_cfg").select("vapid_pub,vapid_priv").eq("id", 1).maybeSingle()).data;
    if (again?.vapid_pub) { cfg.vapid_pub = again.vapid_pub; cfg.vapid_priv = again.vapid_priv; }
  }
  let dry = false;
  try { dry = !!(await req.json()).dry; } catch (_) { /* empty body */ }
  webpush.setVapidDetails("https://varsityfantasy.github.io/", cfg.vapid_pub, cfg.vapid_priv);
  const now = Date.now(), iso = new Date(now).toISOString();

  const rows = (await sb.from("push_queue").select("*").lte("send_after", iso).order("send_after").limit(500)).data ?? [];
  const uids = [...new Set(rows.map((r: { uid: string }) => r.uid))];
  const subs = uids.length ? (await sb.from("push_subs").select("*").in("uid", uids)).data ?? [] : [];
  const keys = [...new Set(rows.map((r: { key: string }) => r.key))];
  const sentRows = keys.length ? (await sb.from("push_sent").select("endpoint,key").in("key", keys)).data ?? [] : [];
  const sent = new Set(sentRows.map((r: { endpoint: string; key: string }) => r.endpoint + "|" + r.key));
  const plan = pick(rows, subs, sent, now);

  if (dry) return out({ dry: true, phones: subs.length, queued: rows.length, apple_key: (await apnsToken(sb, now)) ? "ok" : "missing or bad",
    would_send: plan.send.map(({ sub, row }) => `${row.sport} ${row.cat} -> ${sub.uid}: ${row.title}: ${row.body}`) });

  const map = plan.send.length ? await logoMap() : [];
  const jwt = plan.send.some(({ sub }) => isApns(sub)) ? await apnsToken(sb, now) : "";
  const done: { endpoint: string; key: string }[] = [], gone: string[] = [];
  for (const { sub, row } of plan.send) {
    if (isApns(sub)) {
      if (!jwt) continue;
      try {
        const r = await apnsSend(sub, row, jwt, now);
        if (r.ok) done.push({ endpoint: sub.endpoint, key: row.key });
        else if (r.gone) gone.push(sub.endpoint);
        else console.error("apns failed", r.status, r.reason);
      } catch (e) { console.error("apns failed", String((e as Error).message).slice(0, 120)); }
      continue;
    }
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({ title: row.title, body: row.body, tag: "vs-" + row.key, url: row.url, ts: Date.parse(row.send_after) || now,
          icon: ["school", "picks"].includes(row.cat) ? iconFor(row.title + " " + row.body, map) : undefined,
          actions: BTN[row.cat] ? [{ t: BTN[row.cat] }] : [], loud: row.cat === "clock" }), { TTL: 3600, urgency: row.cat === "clock" ? "high" : "normal" });
      done.push({ endpoint: sub.endpoint, key: row.key });
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) gone.push(sub.endpoint);
      else console.error("send failed", code ?? "", String((e as Error).message).slice(0, 120));
    }
  }
  if (done.length) await sb.from("push_sent").upsert(done, { onConflict: "endpoint,key", ignoreDuplicates: true });
  if (plan.done.length) await sb.from("push_queue").delete().in("id", plan.done);
  for (const ep of new Set(gone)) await sb.from("push_subs").delete().eq("endpoint", ep);
  await sb.from("push_sent").delete().lt("at", new Date(now - 10 * 864e5).toISOString());
  await sb.from("push_state").upsert({ id: 1, last_run: iso, sent: done.length });
  return out({ sent: done.length, removed: new Set(gone).size });
});
