// Varsity "photo-mod" (Supabase Edge Function, verify_jwt = false, checks x-push-secret against push_cfg.secret).
// Woken by public.photo_mod_wake() (a trigger on each upload, and pg_cron every minute) while photo_queue has pending photos.
// Each pending photo goes to OpenAI's free moderation check (omni-moderation-latest). Clean: it goes live (photo_auto_ok).
// Anything flagged, unclear or that fails 3 times stays in the queue as 'flagged' for an admin. Nothing else is stored.
// Needs the edge secret OPENAI_API_KEY. Without it, pending photos go straight to the admins.
import { createClient } from "jsr:@supabase/supabase-js@2";

const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
// Strict limits: these are photos of high school students. A score at or over a limit holds the photo for an admin.
const LIMITS: Record<string, number> = { "sexual": 0.05, "violence": 0.4, "violence/graphic": 0.2, "self-harm": 0.1, "self-harm/intent": 0.1, "self-harm/instructions": 0.1 };
const LABEL: Record<string, string> = { "sexual": "sexual content", "violence": "violence", "violence/graphic": "graphic violence", "self-harm": "self-harm", "self-harm/intent": "self-harm", "self-harm/instructions": "self-harm" };
const IMG = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

async function check(key: string, photo: string): Promise<{ ok: boolean; reason?: string }> {
  const r = await fetch("https://api.openai.com/v1/moderations", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: "omni-moderation-latest", input: [{ type: "image_url", image_url: { url: photo } }] }),
  });
  if (!r.ok) throw new Error(`moderation ${r.status}`);
  const res = (await r.json())?.results?.[0];
  if (!res?.category_scores) throw new Error("moderation: no result");
  const hits = new Set<string>();
  for (const [cat, lim] of Object.entries(LIMITS)) if ((res.category_scores[cat] ?? 0) >= lim || res.categories?.[cat]) hits.add(LABEL[cat]);
  if (res.flagged && !hits.size) hits.add("flagged by the automatic check");
  return hits.size ? { ok: false, reason: "Possible " + [...hits].join(", ") } : { ok: true };
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return out({ r: "error" }, 405);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const cfg = (await sb.from("push_cfg").select("secret").eq("id", 1).maybeSingle()).data;
  if (!cfg?.secret || req.headers.get("x-push-secret") !== cfg.secret) return out({ r: "forbidden" }, 403);
  const key = Deno.env.get("OPENAI_API_KEY") ?? "";
  const rows = (await sb.from("photo_queue").select("uid,photo,tries").eq("status", "pending").order("created_at").limit(25)).data ?? [];
  const tally = { approved: 0, flagged: 0, retry: 0 };
  const flag = async (uid: string, photo: string, reason: string) => {
    await sb.from("photo_queue").update({ status: "flagged", reason, checked_at: new Date().toISOString() }).eq("uid", uid).eq("photo", photo);
    tally.flagged++;
  };
  for (const q of rows as { uid: string; photo: string; tries: number }[]) {
    if (!key) { await flag(q.uid, q.photo, "Automatic check is not set up"); continue; }
    if (!IMG.test(q.photo)) { await flag(q.uid, q.photo, "Not a readable picture"); continue; }
    try {
      const v = await check(key, q.photo);
      if (!v.ok) { await flag(q.uid, q.photo, v.reason!); continue; }
      const { data, error } = await sb.rpc("photo_auto_ok", { p_uid: q.uid, p_photo: q.photo });
      if (error) throw new Error("approve: " + error.message);
      if (data) tally.approved++;
    } catch (e) {
      console.error("photo-mod", String(e).slice(0, 160));
      if (q.tries + 1 >= 3) await flag(q.uid, q.photo, "The automatic check did not finish");
      else { await sb.from("photo_queue").update({ tries: q.tries + 1 }).eq("uid", q.uid).eq("photo", q.photo); tally.retry++; }
    }
  }
  return out(tally);
});
