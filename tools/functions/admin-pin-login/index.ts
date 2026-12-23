// Admin sign-in with only the PIN. Deploy with verify_jwt = false (the PIN is the credential).
// POST {pin}            -> {r:'ok'|'wrong'|'locked'}              (checks the PIN only)
// POST {pin, username}  -> {r:'ok', token_hash} | wrong | locked  (client then calls auth.verifyOtp({token_hash,type:'magiclink'}), then rpc admin_unlock)
// Signed-out tries are counted on their own (admin_attempts, the all-zero uid), apart from tries by listed admins who are signed in.
import { createClient } from "jsr:@supabase/supabase-js@2";

const NAMES = ["ZH_VARSITY_ADMIN", "AB_VARSITY_ADMIN"];
const NIL = "00000000-0000-0000-0000-000000000000";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out({ r: "error" }, 405);
  let body: { pin?: string; username?: string } = {};
  try { body = await req.json(); } catch (_) { return out({ r: "error" }, 400); }
  const pin = String(body.pin ?? "");
  const name = body.username ? String(body.username).trim().toUpperCase() : "";
  if (name && !NAMES.includes(name)) return out({ r: "error" }, 400);

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // admin_pin_try counts and checks in one step, one try at a time: 5 wrong tries per 15 minutes, 10 per day (tools/sql/security_lockdown.sql)
  const { data: r, error: e1 } = await sb.rpc("admin_pin_try", { p_pin: pin, p_who: NIL });
  if (e1) return out({ r: "error" }, 500);
  if (r !== "ok") return out({ r: r === "locked" ? "locked" : "wrong" });
  if (!name) return out({ r: "ok" });

  const email = name.toLowerCase().replace(/_/g, "-") + "@admin.varsity.invalid";
  const pw = crypto.randomUUID() + crypto.randomUUID();
  // the shared admin user almost always exists: make the link first, and create the user only if that fails
  let { data, error } = await sb.auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data?.properties?.hashed_token) {
    await sb.auth.admin.createUser({ email, password: pw, email_confirm: true, user_metadata: { shared_admin: name } }); // already-exists error is fine
    ({ data, error } = await sb.auth.admin.generateLink({ type: "magiclink", email }));
  }
  const th = data?.properties?.hashed_token;
  if (error || !th) return out({ r: "error" }, 500);
  await sb.from("admin_attempts").delete().eq("uid", NIL);
  return out({ r: "ok", token_hash: th });
});
