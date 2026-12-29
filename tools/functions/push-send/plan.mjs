/* Varsity push: which queued league alerts go to which phone now. Pure (no network): index.ts sends, tools/push/test.mjs checks it.
   Categories match the app's PUSH_CATS (js/33-player-sheet-push-gate.js): clock, trade, waiver, results, lineup, photo... */
const PT = 'America/Los_Angeles';
export const hourIn = (ms, tz) => {
  try { return +new Intl.DateTimeFormat('en-US', { timeZone: tz || PT, hour: '2-digit', hourCycle: 'h23' }).format(new Date(ms)); }
  catch (_) { return hourIn(ms, PT); }
};
export function inQuiet(sub, ms) {
  const q = sub.quiet || {}; if (q.on === false) return false;
  const from = q.from == null ? 21 : +q.from, to = q.to == null ? 8 : +q.to; if (from === to) return false;
  const h = hourIn(ms, sub.tz); return from > to ? (h >= from || h < to) : (h >= from && h < to);
}
export const catOn = (sub, c) => (sub.cats || {})[c] !== false;

/* rows: push_queue rows that are due (send_after <= now); subs: push_subs rows of those people; sent: Set('endpoint|key')
   returns { send: [{ sub, row }], done: [row ids to delete], quiet: [row ids held only by quiet hours] }. A row stays queued while one
   of its phones is in quiet hours (or over the 3-per-run cap) and is dropped once it expires, so a stale "you're on the clock" never
   arrives late. index.ts moves the quiet ones back a few minutes, so a night of held alerts never blocks the draft alerts behind them. */
export function pick(rows, subs, sent, now) {
  const send = [], done = [], quiet = [], per = {};
  const by = {}; for (const s of subs) (by[s.uid + '|' + s.sport] = by[s.uid + '|' + s.sport] || []).push(s);
  for (const r of [...rows].sort((a, b) => Date.parse(a.send_after) - Date.parse(b.send_after))) {
    if (Date.parse(r.expires_at) <= now) { done.push(r.id); continue; }
    let wait = false, capped = false;
    for (const s of by[r.uid + '|' + r.sport] || []) {
      if (!catOn(s, r.cat) || sent.has(s.endpoint + '|' + r.key)) continue;
      if (r.cat !== 'clock' && inQuiet(s, now)) { wait = true; continue; }   /* draft alerts (on the clock) ignore quiet hours: a night draft would be useless otherwise */
      if ((per[s.endpoint] || 0) >= 3) { wait = capped = true; continue; }
      per[s.endpoint] = (per[s.endpoint] || 0) + 1;
      send.push({ sub: s, row: r });
    }
    if (!wait) done.push(r.id);
    else if (!capped) quiet.push(r.id);
  }
  return { send, done, quiet };
}
