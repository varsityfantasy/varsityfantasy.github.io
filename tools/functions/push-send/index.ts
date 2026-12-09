// Varsity phone notifications sender (Supabase Edge Function "push-send"). Deploy with verify_jwt = false: it checks x-push-secret instead.
// Woken by the league trigger (push_wake) the moment something happens, and by pg_cron every minute (see tools/sql/push_league.sql).
// Sends the due rows of push_queue with Web Push, remembers them in push_sent, removes dead phones.
// POST {"dry":true} (with the secret header) lists what would be sent and changes nothing: use it once before going live.
// Function secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, PUSH_SECRET (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are provided by Supabase).
import { createClient } from "jsr:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { pick } from "./plan.mjs";

const env = (k: string) => Deno.env.get(k) ?? "";
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return out({ r: "error" }, 405);
  if (!env("PUSH_SECRET") || req.headers.get("x-push-secret") !== env("PUSH_SECRET")) return out({ r: "forbidden" }, 403);
  if (!env("VAPID_PUBLIC_KEY") || !env("VAPID_PRIVATE_KEY")) return out({ r: "missing VAPID keys" }, 500);
  let dry = false;
  try { dry = !!(await req.json()).dry; } catch (_) { /* empty body */ }
  webpush.setVapidDetails("https://varsityfantasy.github.io/", env("VAPID_PUBLIC_KEY"), env("VAPID_PRIVATE_KEY"));
  const sb = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
  const now = Date.now(), iso = new Date(now).toISOString();

  const rows = (await sb.from("push_queue").select("*").lte("send_after", iso).order("send_after").limit(500)).data ?? [];
  const uids = [...new Set(rows.map((r: { uid: string }) => r.uid))];
  const subs = uids.length ? (await sb.from("push_subs").select("*").in("uid", uids)).data ?? [] : [];
  const keys = [...new Set(rows.map((r: { key: string }) => r.key))];
  const sentRows = keys.length ? (await sb.from("push_sent").select("endpoint,key").in("key", keys)).data ?? [] : [];
  const sent = new Set(sentRows.map((r: { endpoint: string; key: string }) => r.endpoint + "|" + r.key));
  const plan = pick(rows, subs, sent, now);

  if (dry) return out({ dry: true, phones: subs.length, queued: rows.length,
    would_send: plan.send.map(({ sub, row }) => `${row.sport} ${row.cat} -> ${sub.uid}: ${row.title}: ${row.body}`) });

  const done: { endpoint: string; key: string }[] = [], gone: string[] = [];
  for (const { sub, row } of plan.send) {
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({ title: row.title, body: row.body, tag: "vs-" + row.key, url: row.url }), { TTL: 3600, urgency: row.cat === "clock" ? "high" : "normal" });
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
