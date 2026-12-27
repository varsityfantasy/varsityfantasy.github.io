// Varsity "photo-mod" (Supabase Edge Function, verify_jwt = false, checks x-push-secret against push_cfg.secret).
// Woken by public.photo_mod_wake() (a trigger on each upload, and pg_cron every minute) while photo_queue has pending photos.
// Each pending photo goes through two open-source image models that run right here (check.ts), with no outside account.
// Owner's rule (Dec 26): it goes live (photo_auto_ok) only if it shows a football uniform (a football helmet in view) and nothing
// explicit. Everything else (a plain face photo, anything possibly explicit, unreadable, or a check that fails 3 times) is only
// flagged for an admin: this function never rejects a photo. Nothing is sent anywhere else and nothing extra is stored.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { classify, load, NSFW } from "./check.ts";

const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
// Strict limits: these are photos of high school students. Over a limit = held for an admin, never rejected.
// (Football photos with bold graphics score up to ~0.1 on "Hentai", so its limit sits above that.)
const LIMITS: [string, number, string][] = [["Porn", 0.1, "nudity"], ["Hentai", 0.25, "explicit drawing"], ["Sexy", 0.25, "revealing photo"]];
// ImageNet "football helmet" (class 560): 0.57-0.93 on sample football photos, 0 on sample face photos. A jersey alone can't be told
// from a T-shirt, so a uniform with no helmet in view is flagged for an admin.
const HELMET = 560, HELMET_MIN = 0.2;
const IMG = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const MAX = 3; // photos per run, to stay inside the edge function's CPU budget; the rest wait a minute for the next run

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return out({ r: "error" }, 405);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const cfg = (await sb.from("push_cfg").select("secret").eq("id", 1).maybeSingle()).data;
  if (!cfg?.secret || req.headers.get("x-push-secret") !== cfg.secret) return out({ r: "forbidden" }, 403);
  const rows = (await sb.from("photo_queue").select("uid,photo,tries").eq("status", "pending").order("created_at").limit(MAX)).data ?? [];
  const tally = { approved: 0, flagged: 0, retry: 0 };
  if (!rows.length) return out(tally);
  const flag = async (uid: string, photo: string, reason: string) => {
    await sb.from("photo_queue").update({ status: "flagged", reason, checked_at: new Date().toISOString() }).eq("uid", uid).eq("photo", photo);
    tally.flagged++;
  };
  const retry = async (q: { uid: string; photo: string; tries: number }, e: unknown) => {
    console.error("photo-mod", String(e).slice(0, 160));
    if (q.tries + 1 >= 3) await flag(q.uid, q.photo, "The automatic check did not finish");
    else { await sb.from("photo_queue").update({ tries: q.tries + 1 }).eq("uid", q.uid).eq("photo", q.photo); tally.retry++; }
  };
  try { await load(); } catch (e) { for (const q of rows) await retry(q, e); return out(tally); }
  for (const q of rows as { uid: string; photo: string; tries: number }[]) {
    if (!IMG.test(q.photo)) { await flag(q.uid, q.photo, "Not a readable picture"); continue; }
    let p: { nsfw: number[]; imagenet: number[] };
    try { p = classify(q.photo); } catch (_) { await flag(q.uid, q.photo, "Not a readable picture"); continue; }
    const s = Object.fromEntries(NSFW.map((c, i) => [c, p.nsfw[i] ?? 0]));
    const hits = LIMITS.filter(([c, lim]) => s[c] >= lim).map(([, , label]) => label);
    if (hits.length) { await flag(q.uid, q.photo, "Possible " + hits.join(", ")); continue; }
    if ((p.imagenet[HELMET] ?? 0) < HELMET_MIN) { await flag(q.uid, q.photo, "No football uniform seen"); continue; }
    try {
      const { data, error } = await sb.rpc("photo_auto_ok", { p_uid: q.uid, p_photo: q.photo });
      if (error) throw new Error("approve: " + error.message);
      if (data) tally.approved++;
    } catch (e) { await retry(q, e); }
  }
  return out(tally);
});
