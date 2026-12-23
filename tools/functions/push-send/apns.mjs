/* Apple push for the App Store app (push_subs rows whose endpoint is 'apns:<device token>'). index.ts calls it; tools/push/test.mjs checks it.
   Apple only speaks HTTP/2: Deno's fetch negotiates that by itself (Node's fetch does not, so this can't really send from Node). */
const TOPIC = 'com.varsityfantasy.app', LIVE = 'https://api.push.apple.com', TEST = 'https://api.sandbox.push.apple.com';
export const isApns = sub => String(sub.endpoint).startsWith('apns:');
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const enc = s => new TextEncoder().encode(s);

/* the sign-in token Apple wants: ES256, signed with the .p8 key */
export async function apnsJwt(p8, kid, team, now) {
  const der = Uint8Array.from(atob(p8.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64u(enc(JSON.stringify({ alg: 'ES256', kid }))) + '.' + b64u(enc(JSON.stringify({ iss: team, iat: Math.floor(now / 1000) })));
  return head + '.' + b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc(head)));
}
/* can a saved token be used again? Same key and team, under 45 minutes old (Apple accepts them for an hour) */
export function jwtFresh(jwt, kid, team, now) {
  try {
    const [h, c] = jwt.split('.').slice(0, 2).map(x => JSON.parse(atob(x.replace(/-/g, '+').replace(/_/g, '/'))));
    return h.kid === kid && c.iss === team && now / 1000 - c.iat < 45 * 60;
  } catch (_) { return false; }
}

/* the App Store app has no token betting, so a matchup result leaves out how a website wager went */
export const appBody = t => String(t || '').replace(/ (You (won|lost) the [\d.,]+-token wager|Wager returned)\.$/, '');

/* one alert to one phone. gone = the token is dead, delete the row. Tokens from Xcode builds only work on Apple's test server, so
   BadDeviceToken from the live one is tried there before giving up. */
export async function apnsSend(sub, row, jwt, now, doFetch = fetch) {
  const id = b64u(await crypto.subtle.digest('SHA-256', enc(row.key)));   /* like the web tag: a repeat replaces the old one (64 bytes max, keys can be longer) */
  const send = async host => {
    const r = await doFetch(host + '/3/device/' + sub.endpoint.slice(5), {
      method: 'POST',
      headers: { authorization: 'bearer ' + jwt, 'apns-topic': TOPIC, 'apns-push-type': 'alert', 'apns-priority': '10',
        'apns-expiration': String(Math.floor(now / 1000) + 3600), 'apns-collapse-id': id, 'content-type': 'application/json' },
      body: JSON.stringify({ aps: { alert: { title: row.title, body: appBody(row.body) }, sound: 'default', 'thread-id': row.cat }, url: row.url }),
    });
    const t = await r.text(); let reason = ''; try { reason = JSON.parse(t).reason || ''; } catch (_) { /* success has no body */ }
    return { ok: r.status === 200, status: r.status, reason, gone: r.status === 410 || reason === 'BadDeviceToken' };
  };
  const a = await send(LIVE);
  return a.reason === 'BadDeviceToken' ? send(TEST) : a;
}
