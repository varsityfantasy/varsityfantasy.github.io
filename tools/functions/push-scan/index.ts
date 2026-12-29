// Varsity "push-scan" (Supabase Edge Function, verify_jwt = false, checks x-push-secret against push_cfg.secret).
// Run by pg_cron every 15 minutes. Reads the live site's public data (games.js for football, basketball.html for basketball)
// and queues alerts in push_queue for people with a saved phone (push_subs):
//   game day (your school plays today), final score (your school), big game (a player at your school, 30+ fantasy pts in basketball),
//   Player of the Week (top 3 of a finished basketball week, to that school and the player), rank change (claimed basketball
//   athletes, once a week, by season fantasy points among the same position), pick 'em results (your pick on a game that just went final).
// push_scan_seen remembers what was already handled; the first run per sport only records, it sends nothing.
import { createClient } from "jsr:@supabase/supabase-js@2";

const SITE = "https://varsityfantasy.github.io/";
const PT = "America/Los_Angeles";
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
type Game = { w: number; d: string; h: string; a: string; hs?: number | null; as?: number | null; t?: string };
type Row = { uid: string; sport: string; key: string; cat: string; title: string; body: string; url: string; send_after: string; expires_at: string };

const ptDay = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: PT }).format(ms);
function ptAt(d: string, hm: string) { // instant of a Pacific wall-clock time
  const g = Date.parse(`${d}T${hm}:00Z`); let ms = g + 8 * 36e5;
  for (let i = 0; i < 2; i++) {
    const o: Record<string, string> = {};
    new Intl.DateTimeFormat("en-CA", { timeZone: PT, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(ms).forEach((x) => (o[x.type] = x.value));
    ms += g - Date.parse(`${o.year}-${o.month}-${o.day}T${o.hour}:${o.minute}:00Z`);
  }
  return ms;
}
const hm12 = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; };
const done = (g: Game) => g.hs != null && g.as != null;
const gid = (g: Game) => `${g.w}|${g.h}|${g.a}`;
const bbPts = (s: number[]) => Math.round(((s[0] || 0) + 1.2 * (s[1] || 0) + 1.5 * (s[2] || 0) + 2 * (s[3] || 0) + 2 * (s[4] || 0) - 2 * (s[5] || 0)) * 10) / 10;
const norm = (s: string) => (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

function grab(text: string, start: string, endTok: string) {
  const i = text.indexOf(start); if (i < 0) return null;
  const j = text.indexOf(endTok, i + start.length); if (j < 0) return null;
  return JSON.parse(text.slice(i + start.length, j).trim().replace(/;$/, ""));
}

// v1304 (launch): the database answers at most 1,000 rows per request, so every list is read in pages
// deno-lint-ignore no-explicit-any
async function every(q: () => any): Promise<any[]> {
  const all: unknown[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await q().range(from, from + 999);
    if (error) throw error;
    all.push(...(data ?? []));
    if (!data || data.length < 1000) return all;
  }
}
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return out({ r: "error" }, 405);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const cfg = (await sb.from("push_cfg").select("secret").eq("id", 1).maybeSingle()).data;
  if (!cfg?.secret || req.headers.get("x-push-secret") !== cfg.secret) return out({ r: "forbidden" }, 403);
  let dry = false; try { dry = !!(await req.json()).dry; } catch (_) { /* empty */ }

  const now = Date.now(), today = ptDay(now), iso = (ms: number) => new Date(ms).toISOString();
  const subs = await every(() => sb.from("push_subs").select("uid,sport,school").order("endpoint"));
  const bySchool: Record<string, Set<string>> = {}; // sport|school -> uids
  for (const s of subs) if (s.school) (bySchool[s.sport + "|" + s.school] ??= new Set()).add(s.uid);
  const hasSub = new Set(subs.map((s) => s.sport + "|" + s.uid));
  const rows: Row[] = [], seenNew: { key: string; v: string | null }[] = [];
  const seen = new Map<string, string | null>();
  for (const r of await every(() => sb.from("push_scan_seen").select("key,v").order("key"))) seen.set(r.key, r.v);
  const q = (uid: string, sport: string, key: string, cat: string, title: string, body: string, after: number, exp: number) =>
    rows.push({ uid, sport, key, cat, title: title.slice(0, 60), body: body.slice(0, 180), url: sport === "bb" ? "basketball.html" : "", send_after: iso(after), expires_at: iso(exp) });

  for (const sport of ["fb", "bb"]) {
    let games: Game[] = [], players: { id: string; n: string; s: string; p: string; w?: Record<string, number[]>; gm?: Record<string, { d: string; o: string; s: number[] }[]> }[] = [];
    try {
      if (sport === "fb") games = (grab(await (await fetch(SITE + "games.js")).text(), "window.VARSITY_GAMES=", "\n") ?? {}).games ?? [];
      else {
        const html = await (await fetch(SITE + "basketball.html")).text();
        games = grab(html, "var G=", ", P=") ?? [];
        players = (grab(html, "window.MAXPREPS=", "</script>") ?? {}).players ?? [];
      }
    } catch (e) { console.error(sport, "data", String(e).slice(0, 120)); continue; }
    if (!games.length) continue;
    const boot = !seen.has("boot|" + sport);
    const mark = (k: string, v: string | null = null) => { if (seen.get(k) !== v || !seen.has(k)) { seen.set(k, v); seenNew.push({ key: k, v }); } };
    const fans = (school: string) => [...(bySchool[sport + "|" + school] ?? [])];

    // game day: today's unplayed games, 5 hours before the start (or now)
    for (const g of games) {
      if (g.d !== today || done(g)) continue;
      const at = ptAt(g.d, g.t || "19:00"); if (at < now) continue;
      for (const [me, opp, home] of [[g.h, g.a, true], [g.a, g.h, false]] as const)
        for (const u of fans(me)) q(u, sport, "gd|" + gid(g), "school", `Game day: ${me} vs ${opp}`, `${sport === "bb" ? "Tip-off" : "Kickoff"} ${hm12(g.t || "19:00")}, ${home ? "at home" : "on the road"}.`, Math.max(now, at - 5 * 36e5), at);
    }
    // finals and pick 'em results
    let bets: { id: string; bets: Record<string, { s?: string }> }[] | null = null;
    const fresh = games.filter((g) => done(g) && !seen.has("f|" + sport + "|" + gid(g)));
    for (const g of fresh) {
      mark("f|" + sport + "|" + gid(g));
      if (boot || g.d < ptDay(now - 3 * 864e5)) continue;
      const win = g.hs! > g.as! ? g.h : g.as! > g.hs! ? g.a : "";
      for (const me of [g.h, g.a]) for (const u of fans(me))
        q(u, sport, "fs|" + gid(g), "school", `${me} ${win === me ? "wins" : win ? "falls" : "ties"} ${Math.max(g.hs!, g.as!)}-${Math.min(g.hs!, g.as!)}`, `Final vs ${me === g.h ? g.a : g.h}.`, now, now + 2 * 864e5);
      if (!bets) bets = (await every(() => sb.from("docs").select("id,bets:data->bets").eq("coll", sport === "bb" ? "bb_picks" : "picks").not("data->bets", "is", null).order("id"))) as { id: string; bets: Record<string, { s?: string }> }[];
      for (const d of bets) {
        const r = { id: d.id, b: (d.bets || {})[gid(g)] };
        if (!r.b || !hasSub.has(sport + "|" + r.id)) continue;
        const mine = r.b.s === "h" ? g.h : g.a, res = !win ? "push" : mine === win ? "won" : "lost";
        q(r.id, sport, "pk|" + gid(g), "picks", `${mine}: your pick ${res === "won" ? "won" : res === "lost" ? "lost" : "pushed"}`,
          `Final: ${g.h} ${g.hs}, ${g.a} ${g.as}.${res === "push" ? " Your tokens are back." : ""}`, now, now + 2 * 864e5);
      }
    }
    if (sport === "bb" && players.length) {
      const W0 = Date.parse("2026-11-09T12:00:00Z"), wkOf = (d: string) => 1 + Math.floor((Date.parse(d + "T12:00:00Z") - W0) / (7 * 864e5));
      // big games
      for (const p of players) for (const [wk, list] of Object.entries(p.gm ?? {})) for (const x of list) {
        const k = `bg|${p.id}|${x.d}`; if (seen.has(k)) continue; mark(k);
        const f = bbPts(x.s); if (boot || f < 30 || x.d < ptDay(now - 3 * 864e5)) continue;
        for (const u of fans(p.s)) q(u, sport, k, "school", `${p.n}: ${f} fantasy pts`, `${x.s[0]} pts, ${x.s[1]} reb, ${x.s[2]} ast for ${p.s} vs ${x.o}.`, now, now + 2 * 864e5);
        void wk;
      }
      // Player of the Week: the latest week whose Sunday has passed
      const cw = wkOf(today), dow = new Date(today + "T12:00:00Z").getUTCDay(), last = dow === 0 ? cw : cw - 1;
      if (last >= 1 && !seen.has("pow|" + last)) {
        mark("pow|" + last);
        const top = players.map((p) => ({ p, v: p.gm?.[String(last)] ? p.gm[String(last)].reduce((a, x) => a + bbPts(x.s), 0) : 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 3);
        if (!boot) top.forEach(({ p, v }, i) => { for (const u of fans(p.s)) q(u, sport, `pow|${last}|${p.id}`, "school", i ? `Week ${last}: ${p.n} is #${i + 1}` : `Player of the Week: ${p.n}`, `${Math.round(v * 10) / 10} fantasy points for ${p.s} in week ${last}${i ? "" : ", the most in San Diego"}.`, now, now + 3 * 864e5); });
      }
      // rank change for athletes who claimed their player (name + school match), once per finished week
      if (last >= 1 && !seen.has("rk|" + last)) {
        mark("rk|" + last);
        const tot = players.map((p) => ({ p, v: Object.values(p.gm ?? {}).flat().reduce((a, x) => a + bbPts(x.s), 0) }));
        const rankOf: Record<string, number> = {};
        for (const pos of new Set(players.map((p) => p.p))) tot.filter((x) => x.p.p === pos && x.v > 0).sort((a, b) => b.v - a.v).forEach((x, i) => (rankOf[x.p.id] = i + 1));
        const idx = new Map(players.map((p) => [norm(p.n) + "|" + norm(p.s), p]));
        const prof = await every(() => sb.from("docs").select("id,data").eq("coll", "profiles").eq("data->>role", "player").order("id"));
        for (const pr of prof as { id: string; data: { name?: string; school?: string; sport?: string } }[]) {
          if (!hasSub.has("bb|" + pr.id)) continue;
          const p = idx.get(norm(pr.data.name ?? "") + "|" + norm(pr.data.school ?? "")); if (!p || !rankOf[p.id]) continue;
          const k = "rkv|" + pr.id, was = seen.has(k) ? Number(seen.get(k)) : 0, r = rankOf[p.id]; mark(k, String(r));
          if (boot || !was || was === r) continue;
          q(pr.id, sport, `rk|${last}|${pr.id}`, "school", r < was ? `Up to #${r}` : `Down to #${r}`,
            `You ${r < was ? "moved up" : "slipped"} from #${was} to #${r} among San Diego ${p.p}s after week ${last}.`, now, now + 3 * 864e5);
        }
      }
    }
    if (boot) mark("boot|" + sport);
  }
  const ok = rows.filter((r) => hasSub.has(r.sport + "|" + r.uid));
  if (dry) return out({ dry: true, would_queue: ok.map((r) => `${r.sport} ${r.cat} -> ${r.uid}: ${r.title}: ${r.body}`), marks: seenNew.length });
  if (ok.length) await sb.from("push_queue").upsert(ok, { onConflict: "uid,sport,key", ignoreDuplicates: true });
  for (let i = 0; i < seenNew.length; i += 500) await sb.from("push_scan_seen").upsert(seenNew.slice(i, i + 500).map((x) => ({ ...x, at: iso(now) })), { onConflict: "key" });
  return out({ queued: ok.length, marks: seenNew.length });
});
