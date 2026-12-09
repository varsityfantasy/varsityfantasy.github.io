/* node tools/push/test.mjs : checks the league push planner (tools/functions/push-send/plan.mjs) with made-up phones and queue rows */
import assert from 'node:assert/strict';
import { pick, inQuiet } from '../functions/push-send/plan.mjs';
const T = iso => Date.parse(iso);
const sub = (o = {}) => Object.assign({ endpoint: 'https://push.example/' + Math.random().toString(36).slice(2), uid: 'u1', sport: 'fb', tz: 'America/Los_Angeles', cats: {}, quiet: {} }, o);
let id = 0;
const row = (o = {}) => Object.assign({ id: ++id, uid: 'u1', sport: 'fb', key: 'oc|g1|' + id, cat: 'clock', title: 'You’re on the clock', body: 'Ballers, round 2. Make your pick.', url: '#groups',
  send_after: '2026-12-08T22:00:00Z', expires_at: '2026-12-08T22:10:00Z' }, o);
const now = T('2026-12-08T22:01:00Z');   // 2:01 PM Pacific
// sends to the right person and sport, and deletes the row
let s = sub(), r = row(), p = pick([r], [s, sub({ uid: 'u2' }), sub({ sport: 'bb' })], new Set(), now);
assert.equal(p.send.length, 1); assert.equal(p.send[0].sub, s); assert.deepEqual(p.done, [r.id]);
// expired (stale on-the-clock) is dropped, never sent
p = pick([row({ expires_at: '2026-12-08T22:00:30Z' })], [s], new Set(), now); assert.equal(p.send.length, 0); assert.equal(p.done.length, 1);
// category switched off: not sent, row removed
p = pick([row({ cat: 'trade' })], [sub({ cats: { trade: false } })], new Set(), now); assert.equal(p.send.length, 0); assert.equal(p.done.length, 1);
// already sent to that phone: skipped
r = row(); p = pick([r], [s], new Set([s.endpoint + '|' + r.key]), now); assert.equal(p.send.length, 0);
// quiet hours (default 9 PM - 8 AM): held, row kept until it ends; quiet hours off: sent
const night = T('2026-12-09T06:00:00Z');   // 10 PM Pacific
assert.ok(inQuiet(s, night)); assert.ok(!inQuiet(s, now));
r = row({ cat: 'results', expires_at: '2026-12-10T00:00:00Z' });
p = pick([r], [s], new Set(), night); assert.equal(p.send.length, 0); assert.equal(p.done.length, 0);
p = pick([r], [sub({ quiet: { on: false } })], new Set(), night); assert.equal(p.send.length, 1);
// at most 3 per phone per run; the rest wait for the next run
const many = [1, 2, 3, 4, 5].map(() => row({ expires_at: '2026-12-09T00:00:00Z' }));
p = pick(many, [s], new Set(), now); assert.equal(p.send.length, 3); assert.equal(p.done.length, 3);
// two phones for one person both get it
p = pick([row()], [s, sub()], new Set(), now); assert.equal(p.send.length, 2);
console.log('push planner: all checks passed');
