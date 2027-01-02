/* node tools/push/test.mjs : checks the league push planner (tools/functions/push-send/plan.mjs) with made-up phones and queue rows */
import assert from 'node:assert/strict';
import { pick, inQuiet } from '../functions/push-send/plan.mjs';
import { apnsJwt, apnsSend, appBody, isApns, jwtFresh } from '../functions/push-send/apns.mjs';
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
// held by quiet hours: listed in quiet (moved back by index.ts); held by the 3-per-run cap: not listed (tried again next minute)
r = row({ cat: 'results', expires_at: '2026-12-10T00:00:00Z' });
p = pick([r], [s], new Set(), night); assert.deepEqual(p.quiet, [r.id]);
p = pick(many.map(x => Object.assign({}, x)), [s], new Set(), now); assert.equal(p.quiet.length, 0);
// two phones for one person both get it
p = pick([row()], [s, sub()], new Set(), now); assert.equal(p.send.length, 2);
console.log('push planner: all checks passed');

// ---- App Store phones (apns.mjs), with a throwaway key and a pretend Apple server
const b64 = b => Buffer.from(b).toString('base64'), un = t => JSON.parse(Buffer.from(t, 'base64url').toString());
const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const p8 = '-----BEGIN PRIVATE KEY-----\n' + b64(await crypto.subtle.exportKey('pkcs8', kp.privateKey)).replace(/(.{64})/g, '$1\n') + '\n-----END PRIVATE KEY-----\n';
const jwt = await apnsJwt(p8, 'KEY1234567', 'TEAM123456', now), [h, c, sig] = jwt.split('.');
assert.deepEqual(un(h), { alg: 'ES256', kid: 'KEY1234567' }); assert.deepEqual(un(c), { iss: 'TEAM123456', iat: Math.floor(now / 1000) });
assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, kp.publicKey, Buffer.from(sig, 'base64url'), new TextEncoder().encode(h + '.' + c)));
await apnsJwt(p8.replace(/\n/g, '\\n'), 'K', 'T', now);   // a secret pasted with written-out \n still works
assert.ok(jwtFresh(jwt, 'KEY1234567', 'TEAM123456', now + 30 * 6e4)); assert.ok(!jwtFresh(jwt, 'KEY1234567', 'TEAM123456', now + 50 * 6e4));
assert.ok(!jwtFresh(jwt, 'NEWKEY', 'TEAM123456', now)); assert.ok(!jwtFresh(null, 'K', 'T', now));
const phone = sub({ endpoint: 'apns:' + 'ab'.repeat(32) }); assert.ok(isApns(phone)); assert.ok(!isApns(s));
let calls = [];
const apple = (...res) => { calls = []; return async (url, o) => { calls.push([url, o]); const [st, reason] = res[calls.length - 1]; return new Response(reason ? JSON.stringify({ reason }) : null, { status: st }); }; };
r = row({ key: 'oc|' + 'x'.repeat(150) });
let a = await apnsSend(phone, r, jwt, now, apple([200])); assert.ok(a.ok); assert.equal(calls.length, 1);
assert.equal(calls[0][0], 'https://api.push.apple.com/3/device/' + 'ab'.repeat(32));
assert.equal(calls[0][1].headers['apns-topic'], 'com.varsityfantasy.app'); assert.ok(calls[0][1].headers['apns-collapse-id'].length <= 64);
assert.deepEqual(JSON.parse(calls[0][1].body), { aps: { alert: { title: r.title, body: r.body }, sound: 'default', 'thread-id': 'clock' }, url: '#groups' });
a = await apnsSend(phone, r, jwt, now, apple([400, 'BadDeviceToken'], [200])); assert.ok(a.ok); assert.match(calls[1][0], /^https:\/\/api\.sandbox\.push\.apple\.com\//);
a = await apnsSend(phone, r, jwt, now, apple([400, 'BadDeviceToken'], [400, 'BadDeviceToken'])); assert.ok(!a.ok && a.gone);
a = await apnsSend(phone, r, jwt, now, apple([410, 'Unregistered'])); assert.ok(a.gone); assert.equal(calls.length, 1);
a = await apnsSend(phone, r, jwt, now, apple([400, 'BadDeviceToken'], [403, 'BadEnvironmentKeyInToken'])); assert.ok(!a.ok && !a.gone);   // our setup is wrong, not the phone
a = await apnsSend(phone, r, jwt, now, apple([403, 'InvalidProviderToken'])); assert.ok(!a.ok && !a.gone);
assert.equal(appBody('Week 3 in Ballers: you beat Al, 90 to 80. You won the 50-token wager.'), 'Week 3 in Ballers: you beat Al, 90 to 80.');
assert.equal(appBody('Week 3: you tied Al, 9 to 9. Wager returned.'), 'Week 3: you tied Al, 9 to 9.'); assert.equal(appBody('You won.'), 'You won.');
// an admin alert (new report, photo to approve) goes to an admin's phone like any other
p = pick([row({ cat: 'mod', key: 'mod-report-1' })], [phone], new Set(), now); assert.equal(p.send.length, 1);
console.log('apple push: all checks passed');
