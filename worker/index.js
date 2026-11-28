/* Family App — Cloudflare Worker
 * Serves the app, and the /api/* routes: photos (R2), push notifications (Web Push, self-generated VAPID keys),
 * local news (Google News RSS), and an hourly cron that sends the 07:00 UK birthday digest.
 * Sign-in is Firebase Auth: every /api call carries the user's Firebase ID token, checked here.
 */
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { buildPushPayload } from '@block65/webcrypto-web-push';

const JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const TZ = 'Europe/London';
const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', ...extra } });
const err = (status, message) => json({ error: message }, status);

/* ---------- auth ---------- */
const memberCache = new Map(); // uid -> { memberId, at }
async function authed(req, env, needMember = true) {
  const h = req.headers.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) throw new HttpError(401, 'Sign in first');
  let payload;
  try {
    ({ payload } = await jwtVerify(token, JWKS, { issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT}`, audience: env.FIREBASE_PROJECT }));
  } catch (e) { throw new HttpError(401, 'Sign-in expired'); }
  const uid = payload.sub;
  if (!needMember) return { uid, token };
  const c = memberCache.get(uid);
  if (c && Date.now() - c.at < 10 * 60000) return { uid, token, memberId: c.memberId };
  const doc = await fsGet(env, token, `families/main/access/${uid}`);
  if (!doc) throw new HttpError(403, 'Join the family first');
  const memberId = val(doc.fields && doc.fields.memberId) || '';
  if (memberId) memberCache.set(uid, { memberId, at: Date.now() });
  return { uid, token, memberId };
}
class HttpError extends Error { constructor(s, m) { super(m); this.status = s; } }

/* ---------- Firestore REST (reads as the signed-in user, so the security rules still apply) ---------- */
async function fsGet(env, token, path) {
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT}/databases/(default)/documents/${path}`, { headers: { authorization: 'Bearer ' + token } });
  if (r.status === 404 || r.status === 403) return null;
  if (!r.ok) throw new HttpError(502, 'Database not reachable');
  return r.json();
}
function val(v) {
  if (!v) return undefined;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
  if ('mapValue' in v) { const o = {}; Object.entries(v.mapValue.fields || {}).forEach(([k, x]) => { o[k] = val(x); }); return o; }
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  return null;
}
const fields = doc => { const o = {}; Object.entries((doc && doc.fields) || {}).forEach(([k, v]) => { o[k] = val(v); }); return o; };

/* ---------- web push (keys made once and kept in R2 — nobody has to handle a secret) ---------- */
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function vapid(env, origin) {
  const o = await env.BUCKET.get('config/vapid.json');
  if (o) return o.json();
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  const raw = await crypto.subtle.exportKey('raw', kp.publicKey);
  const keys = { publicKey: b64u(raw), privateKey: jwk.d, subject: origin || 'mailto:family@example.com' };
  await env.BUCKET.put('config/vapid.json', JSON.stringify(keys));
  return keys;
}
async function allSubs(env) {
  const out = []; let cursor;
  do {
    const page = await env.BUCKET.list({ prefix: 'subs/', cursor });
    for (const o of page.objects) { const r = await env.BUCKET.get(o.key); if (r) out.push({ key: o.key, ...(await r.json()) }); }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return out;
}
async function pushAll(env, msg, exceptMemberId, onlyUids, onlyMembers) {
  const keys = await vapid(env);
  const people = (await allSubs(env)).filter(p => p.memberId !== exceptMemberId && (!onlyUids || onlyUids.includes(p.uid)) && (!onlyMembers || onlyMembers.includes(p.memberId)));
  let sent = 0;
  for (const p of people) {
    const keep = [];
    for (const sub of p.subs || []) {
      try {
        const payload = await buildPushPayload({ data: msg, options: { ttl: 86400, urgency: 'normal' } }, sub, keys);
        const r = await fetch(sub.endpoint, payload);
        if (r.status === 404 || r.status === 410) continue; // phone unsubscribed — drop it
        keep.push(sub); if (r.ok) sent++;
      } catch (e) { keep.push(sub); }
    }
    if (keep.length !== (p.subs || []).length) await env.BUCKET.put(p.key, JSON.stringify({ uid: p.uid, memberId: p.memberId, subs: keep }));
  }
  return sent;
}

/* ---------- news ---------- */
const decode = s => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
export function parseRss(xml, max = 8) {
  const items = []; const re = /<item>([\s\S]*?)<\/item>/g; let m;
  while ((m = re.exec(xml)) && items.length < max) {
    const get = tag => { const r = m[1].match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`)); return r ? decode(r[1]) : ''; };
    const src = get('source') || get('News:Source'); let t = get('title');
    if (src && t.endsWith(' - ' + src)) t = t.slice(0, -(src.length + 3));
    const d = Date.parse(get('pubDate'));
    items.push({ t, s: src, l: get('link'), d: isNaN(d) ? 0 : d });
  }
  return items;
}
// Several free sources, tried in turn. Google sends EU/UK servers to a cookie-consent page,
// and returns 503 to Cloudflare servers, so Bing News RSS is first and Google is the backup.
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const NEWS_SOURCES = place => {
  const q = encodeURIComponent(place), ed = 'hl=en-GB&gl=GB&ceid=GB:en';
  return [
    ['bing', `https://www.bing.com/news/search?q=${q}&format=rss&setlang=en-GB`],
    ['google-search', `https://news.google.com/rss/search?q=${encodeURIComponent(place + ' when:3d')}&${ed}`],
    ['google-geo', `https://news.google.com/rss/headlines/section/geo/${q}?${ed}`],
  ];
};
async function fetchFeed(u) {
  const r = await fetch(u, { signal: AbortSignal.timeout(6000), headers: { 'user-agent': UA, 'accept': 'application/rss+xml, application/xml, text/xml, */*', 'accept-language': 'en-GB,en;q=0.9', 'cookie': 'CONSENT=YES+cb; SOCS=CAESEwgDEgk0ODE3Nzk3MjQaAmVuIAEaBgiA_LyaBg' }, redirect: 'follow' });
  const text = r.ok ? await r.text() : '';
  return { status: r.status, final: r.url, items: text ? parseRss(text) : [] };
}
async function news(place, ctx, debug) {
  const cache = caches.default, key = new Request('https://cache.family/news2/' + encodeURIComponent(place.toLowerCase()));
  if (!debug) { const hit = await cache.match(key); if (hit) return hit.json(); }
  let items = [], tried = [];
  for (const [name, u] of NEWS_SOURCES(place)) {
    try { const f = await fetchFeed(u); tried.push({ name, status: f.status, n: f.items.length, final: f.final.slice(0, 80) }); items = f.items; }
    catch (e) { tried.push({ name, error: String(e).slice(0, 120) }); }
    if (items.length) break;
  }
  items.sort((a, b) => b.d - a.d);
  const body = debug ? { items, tried } : { items };
  if (items.length) ctx.waitUntil(cache.put(key, new Response(JSON.stringify({ items }), { headers: { 'cache-control': 'public, max-age=1800' } })));
  return body;
}

/* ---------- link previews ---------- */
export async function linkInfo(link, ctx) {
  const cache = caches.default, key = new Request('https://cache.family/link/' + encodeURIComponent(link));
  const hit = await cache.match(key); if (hit) return hit.json();
  const site = new URL(link).hostname.replace(/^www\./, '');
  let out = { title: '', image: '', site };
  try {
    const r = await fetch(link, { headers: { 'user-agent': UA, 'accept': 'text/html', 'accept-language': 'en-GB,en;q=0.9' }, redirect: 'follow', signal: AbortSignal.timeout(7000) });
    if (r.ok && (r.headers.get('content-type') || '').includes('html')) {
      const html = (await r.text()).slice(0, 400000);
      const meta = n => { const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*content=["']([^"']+)["']`, 'i')) || html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${n}["']`, 'i')); return m ? decode(m[1]) : ''; };
      const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      out.title = (meta('og:title') || meta('twitter:title') || (t ? decode(t[1]) : '')).replace(/\s+/g, ' ').trim().slice(0, 160);
      let img = meta('og:image') || meta('twitter:image');
      if (!img) { const a = html.match(/id=["']landingImage["'][^>]*data-old-hires=["']([^"']+)["']/i) || html.match(/data-old-hires=["']([^"']+)["']/i); if (a) img = a[1]; }
      if (img) { try { out.image = new URL(img, r.url || link).toString(); } catch (e) { /* ignore */ } }
      if (/^(amazon\.[a-z.]+|robot check)$/i.test(out.title)) out.title = '';
    }
  } catch (e) { /* site blocked or slow — fall back to the domain name */ }
  ctx.waitUntil(cache.put(key, new Response(JSON.stringify(out), { headers: { 'cache-control': 'public, max-age=86400' } })));
  return out;
}

/* ---------- daily digest (cron runs hourly; sends once, at 07:00 UK) ---------- */
function ymd(tz, d) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hour12: false }).formatToParts(d).map(x => [x.type, x.value]));
  return { iso: `${p.year}-${p.month}-${p.day}`, h: (+p.hour) % 24 };
}
async function digest(env, force) {
  const now = new Date(), uk = ymd(TZ, now);
  if (!force && uk.h !== 7) return 'not 7am';
  const mark = `digest/${uk.iso}`;
  if (!force && await env.BUCKET.head(mark)) return 'already sent';
  const s = await env.BUCKET.get('state/family.json');
  if (!s) return 'no state yet';
  const { members = [], events = [], todos = [] } = await s.json();
  const tom = new Date(now.getTime() + 86400000), lines = [];
  members.forEach(m => {
    if (!m.birthday) return;
    const md = m.birthday.slice(5), tz = m.tz || TZ;
    if (md === ymd(tz, now).iso.slice(5)) lines.push(`🎂 Today: ${m.name}'s birthday${m.city ? ' (' + m.city + ')' : ''}`);
    else if (md === ymd(tz, tom).iso.slice(5)) lines.push(`🎁 Tomorrow: ${m.name}'s birthday`);
  });
  const t1 = ymd(TZ, tom).iso;
  events.forEach(e => { if (e.start === uk.iso) lines.push(`📅 Today: ${e.title}`); else if (e.start === t1) lines.push(`📅 Tomorrow: ${e.title}`); });
  todos.forEach(t => { if (t.due && t.due <= uk.iso) lines.push(`📝 ${t.due < uk.iso ? 'Overdue' : 'Due today'}: ${t.title}${t.who ? ' (' + t.who + ')' : ''}`); });
  await env.BUCKET.put(mark, '1');
  if (!lines.length) return 'nothing today';
  await pushAll(env, { title: 'Family today', body: lines.join('\n'), url: '/' });
  return lines;
}

/* ---------- routes ---------- */
async function api(req, env, ctx, url) {
  const p = url.pathname, m = req.method;

  // public: photos are served by unguessable id (like Google Photos share links)
  let mm = p.match(/^\/api\/photo\/([A-Za-z0-9_-]{10,40})$/);
  if (mm && m === 'GET') {
    const o = await env.BUCKET.get('photos/' + mm[1] + '.jpg');
    if (!o) return new Response('Not found', { status: 404 });
    return new Response(o.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
  }
  // public health check for the news sources (fixed place, no family data)
  if (p === '/api/news-check' && m === 'GET') {
    const r = await news((url.searchParams.get('place') || 'Milton Keynes').slice(0, 60), ctx, true);
    return json({ ok: r.items.length > 0, count: r.items.length, tried: r.tried, first: r.items[0]?.t || null });
  }
  if (p === '/api/config' && m === 'GET') {
    const k = await vapid(env, url.origin);
    return json({ vapidPublicKey: k.publicKey });
  }

  const me = await authed(req, env, p !== '/api/whoami');
  if (p === '/api/whoami') return json({ uid: me.uid });

  if (p === '/api/photos' && m === 'POST') {
    const len = +(req.headers.get('content-length') || 0);
    if (len > 10 * 1024 * 1024) return err(413, 'Photo too large');
    const ct = req.headers.get('content-type') || '';
    if (!ct.startsWith('image/')) return err(415, 'Not an image');
    const id = b64u(crypto.getRandomValues(new Uint8Array(16)));
    await env.BUCKET.put('photos/' + id + '.jpg', req.body, { httpMetadata: { contentType: 'image/jpeg' }, customMetadata: { uid: me.uid, by: me.memberId } });
    return json({ id, url: '/api/photo/' + id });
  }
  if (mm && m === 'DELETE') { await env.BUCKET.delete('photos/' + mm[1] + '.jpg'); return json({ ok: true }); }

  if (p === '/api/news' && m === 'GET') {
    const place = (url.searchParams.get('place') || '').trim().slice(0, 60);
    if (!place) return err(400, 'No place');
    return json(await news(place, ctx));
  }

  if (p === '/api/push/subscribe' && m === 'POST') {
    const { sub } = await req.json();
    if (!sub || !sub.endpoint || !/^https:\/\//.test(sub.endpoint)) return err(400, 'Bad subscription');
    const key = 'subs/' + me.uid + '.json', cur = await env.BUCKET.get(key);
    const rec = cur ? await cur.json() : { uid: me.uid, memberId: me.memberId, subs: [] };
    rec.memberId = me.memberId;
    rec.subs = rec.subs.filter(s => s.endpoint !== sub.endpoint).concat([sub]).slice(-5);
    await env.BUCKET.put(key, JSON.stringify(rec));
    return json({ ok: true });
  }
  if (p === '/api/push/unsubscribe' && m === 'POST') {
    const { endpoint } = await req.json();
    const key = 'subs/' + me.uid + '.json', cur = await env.BUCKET.get(key);
    if (cur) { const rec = await cur.json(); rec.subs = rec.subs.filter(s => s.endpoint !== endpoint); await env.BUCKET.put(key, JSON.stringify(rec)); }
    return json({ ok: true });
  }
  if (p === '/api/push/test' && m === 'POST') {
    const n = await pushAll(env, { title: 'Family 👋', body: 'Notifications are working on this phone.', url: '/' }, '__nobody__');
    return json({ sent: n });
  }

  // Something new was added: read it from the database (as the caller) and tell everyone else
  if (p === '/api/notify' && m === 'POST') {
    const { c, id, assigned } = await req.json();
    if (!['posts', 'photos', 'events', 'ideas', 'tripItems', 'todos'].includes(c) || !/^[A-Za-z0-9_-]{4,60}$/.test(id || '')) return err(400, 'Bad request');
    const doc = await fsGet(env, me.token, `families/main/${c}/${id}`);
    if (!doc) return err(404, 'Not found');
    const d = fields(doc);
    if (d.by !== me.memberId) return err(403, 'Only the author can announce this');
    const who = String(fields(await fsGet(env, me.token, `families/main/members/${d.by}`)).name || 'Someone').split(' ')[0];
    const dmy = iso => { const x = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return x ? `${x[3]}-${x[2]}-${x[1]}` : ''; };
    if (c === 'todos') {
      const lists = { shop: 'Shopping', gift: 'Gifts', home: 'Home', travel: 'Travel', other: 'the to-do list' };
      const due = d.due ? ' · by ' + dmy(d.due) : '';
      if (d.assignee && d.assignee !== me.memberId) ctx.waitUntil(pushAll(env, { title: `📌 ${who} asked you`, body: String(d.title).slice(0, 160) + due, url: '/?tab=todo' }, me.memberId, null, [d.assignee]));
      else if (!assigned) ctx.waitUntil(pushAll(env, { title: `📝 ${who} added to ${lists[d.list] || lists.other}`, body: String(d.title).slice(0, 160) + due, url: '/?tab=todo' }, me.memberId));
      return json({ ok: true });
    }
    const msg = c === 'posts' ? { title: `📣 ${who} posted`, body: String(d.text || '').slice(0, 180) }
      : c === 'photos' ? { title: `📸 ${who} added a photo`, body: d.caption || 'New photo in the family album' }
      : c === 'events' ? { title: `📅 New plan: ${d.title}`, body: [dmy(d.start), d.end ? '→ ' + dmy(d.end) : '', d.place || '', '· added by ' + who].join(' ').trim() }
      : c === 'tripItems' ? await (async () => {
          const trip = String(fields(await fsGet(env, me.token, `families/main/events/${d.trip}`)).title || 'the trip');
          return d.kind === 'place' ? { title: `🗺 ${trip}`, body: `${who} added a place: ${d.title}` } : { title: `📝 ${trip}`, body: `${who} added to the board: ${String(d.note || d.title || 'a note').slice(0, 140)}` };
        })()
      : { title: `💡 New idea from ${who}`, body: String(d.text || '').slice(0, 180) };
    ctx.waitUntil(pushAll(env, { ...msg, url: '/' }, me.memberId));
    return json({ ok: true });
  }

  // A to-do was ticked off: tell the person who added it
  if (p === '/api/notify-done' && m === 'POST') {
    const { id } = await req.json();
    if (!/^[A-Za-z0-9_-]{4,60}$/.test(id || '')) return err(400, 'Bad request');
    const d = fields(await fsGet(env, me.token, `families/main/todos/${id}`));
    if (!d.done || d.doneBy !== me.memberId || !d.by || d.by === me.memberId) return json({ ok: true, skipped: true });
    const who = String(fields(await fsGet(env, me.token, `families/main/members/${me.memberId}`)).name || 'Someone').split(' ')[0];
    ctx.waitUntil(pushAll(env, { title: `✅ ${who} did it`, body: String(d.title || '').slice(0, 160), url: '/?tab=todo' }, me.memberId, null, [d.by]));
    return json({ ok: true });
  }

  // Title + picture for a pasted link (Amazon, any shop or website) so the to-do shows a preview
  if (p === '/api/linkinfo' && m === 'GET') {
    let u; try { u = new URL(url.searchParams.get('url') || ''); } catch (e) { return err(400, 'Bad link'); }
    if (!/^https?:$/.test(u.protocol) || /^(localhost|\d+\.\d+\.\d+\.\d+|\[)/.test(u.hostname)) return err(400, 'Bad link');
    return json(await linkInfo(u.toString(), ctx));
  }

  // Someone has just joined and picked their name: tell the admins (once per person)
  if (p === '/api/joined' && m === 'POST') {
    if (!me.memberId) return err(400, 'Pick your name first');
    const mark = 'joined/' + me.uid;
    if (await env.BUCKET.head(mark)) return json({ ok: true, already: true });
    await env.BUCKET.put(mark, String(Date.now()));
    const fam = fields(await fsGet(env, me.token, 'families/main'));
    const name = String(fields(await fsGet(env, me.token, `families/main/members/${me.memberId}`)).name || 'Someone');
    const admins = (fam.admins || []).filter(u => u !== me.uid);
    ctx.waitUntil(pushAll(env, { title: '👋 New in the family app', body: `${name} just joined`, url: '/' }, me.memberId, admins));
    return json({ ok: true });
  }

  // The app keeps a small copy of names, birthdays and plans here for the 07:00 digest
  if (p === '/api/state' && m === 'POST') {
    const body = await req.json();
    const members = (body.members || []).slice(0, 500).map(x => ({ name: String(x.name || '').slice(0, 80), birthday: String(x.birthday || '').slice(0, 10), tz: String(x.tz || ''), city: String(x.city || '').slice(0, 60) }));
    const events = (body.events || []).slice(0, 500).map(x => ({ title: String(x.title || '').slice(0, 120), start: String(x.start || '').slice(0, 10) }));
    const todos = (body.todos || []).slice(0, 300).map(x => ({ title: String(x.title || '').slice(0, 120), due: String(x.due || '').slice(0, 10), who: String(x.who || '').slice(0, 40) }));
    await env.BUCKET.put('state/family.json', JSON.stringify({ members, events, todos, at: Date.now() }));
    return json({ ok: true });
  }
  if (p === '/api/digest/test' && m === 'POST') return json({ result: await digest(env, true) });

  return err(404, 'Unknown route');
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      try { return await api(req, env, ctx, url); }
      catch (e) { return err(e.status || 500, e.status ? e.message : 'Something went wrong'); }
    }
    return env.ASSETS.fetch(req);
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(digest(env, false)); }
};
