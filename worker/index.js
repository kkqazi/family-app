/* Family App — Cloudflare Worker
 * Serves the app, and the /api/* routes: photos (R2), push notifications (Web Push, self-generated VAPID keys),
 * local news, and an hourly cron that sends each person a summary at 08:00 their local time.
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
async function pushAll(env, msg, exceptMemberId, onlyUids, onlyMembers, alsoExcept) {
  const keys = await vapid(env);
  const people = (await allSubs(env)).filter(p => p.memberId !== exceptMemberId && (!alsoExcept || p.memberId !== alsoExcept) && (!onlyUids || onlyUids.includes(p.uid)) && (!onlyMembers || onlyMembers.includes(p.memberId)));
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


/* ---------- Today: AI briefing + quizzes (one edition per UK day, shared by everyone) ----------
 * Needs the secret ANTHROPIC_API_KEY (Cloudflare → Worker → Settings → Variables and Secrets).
 * Optional AI_MODEL to change the model. Without a key, the app gets headlines only. */
const AI_MODEL = 'claude-haiku-5-5';
const TODAY_FEEDS = [['World', 'world news'], ['Technology', 'technology news'], ['Science', 'science discovery'], ['Space', 'space NASA ESA'], ['UK', 'UK news']];
async function headlines() {
  const out = [];
  await Promise.all(TODAY_FEEDS.map(async ([topic, q]) => {
    try { const f = await fetchFeed(`https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&setlang=en-GB`); f.items.slice(0, 7).forEach(x => out.push({ topic, t: x.t, s: x.s, l: x.l, d: x.d })); } catch (e) { /* skip */ }
  }));
  const seen = new Set();
  return out.filter(x => { const k = x.t.toLowerCase().slice(0, 50); if (seen.has(k)) return false; seen.add(k); return true; });
}
export async function claude(env, system, user, maxTokens = 6000) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', signal: AbortSignal.timeout(90000),
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.AI_MODEL || AI_MODEL, max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('AI ' + r.status + ': ' + ((j.error && j.error.message) || '').slice(0, 200));
  return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
}
const SYSTEM = `You write the daily edition of a private family app used by adults and young children (ages 4 to 7) in the UK, Canada, the USA, Pakistan and the Middle East.
Accuracy matters more than anything. You are given today's news headlines only (no article text). Never invent numbers, names, quotes, dates or details that are not in a headline; if a headline is unclear, leave it out. You may add well-established background knowledge.
Be neutral and calm on politics and conflict. Use British spelling. Reply with one JSON object only, no markdown.`;
const str = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
function cleanQuiz(arr, nOpts, max) {
  return (Array.isArray(arr) ? arr : []).map(q => {
    const o = (Array.isArray(q.o) ? q.o : []).map(x => str(x, 120)).filter(Boolean);
    const a = +q.a;
    if (!q.q || o.length !== nOpts || !(a >= 0 && a < nOpts) || new Set(o).size !== nOpts) return null;
    const order = o.map((_, k) => k).sort(() => Math.random() - .5);   // the AI tends to put answers first: mix them
    return { topic: str(q.topic, 30), q: str(q.q, 240), o: order.map(k => o[k]), a: order.indexOf(a), why: str(q.why, 300) };
  }).filter(Boolean).slice(0, max);
}
async function makeToday(env, date) {
  const heads = (await headlines()).slice(0, 34);
  const base = { date, at: Date.now(), headlines: heads.map(h => ({ topic: h.topic, title: h.t, source: h.s, link: h.l })) };
  if (!env.ANTHROPIC_API_KEY) return { ...base, ai: false, brief: [], kids: [], quiz: [], kidsQuiz: [] };
  const list = heads.map((h, i) => `${i}. [${h.topic}] ${h.t} (${h.s})`).join('\n');
  const user = `Today is ${date.split('-').reverse().join('-')}. Headlines:\n${list}\n\nReturn JSON with exactly these keys:
"brief": 8 items for grown-ups covering world, technology, science and space (skip celebrity gossip and crime): {"topic": "World|Technology|Science|Space|UK|Business|Health", "title": short neutral headline, "summary": 2 sentences saying what happened and why it matters, using only what the headline says plus well-known background, "ref": headline number}.
"kids": 4 or 5 stories a 4–7 year old would love and that are suitable for children — space, science, animals, nature, inventions, sport, record-breakers. Never war, crime, disasters, illness, death or politics. If none fit, use fewer. {"topic": one word, "title": short and fun, "text": 3 or 4 short simple sentences, "think": a question to talk about, "ref": headline number}.
"quiz": 10 multiple-choice questions for clever adults: 3 about today's technology or science headlines (answerable from the headline), 7 general knowledge on science, space, geography, history, technology and nature. Only well-established facts with one clearly correct answer. {"topic": one word, "q": question, "o": [4 options], "a": index of the correct option, "why": one sentence explaining}.
"kidsQuiz": 8 questions for a very bright 4 to 7 year old who loves space, black holes, dinosaurs, flags and maths: {"topic", "q", "o": [3 short options], "a", "why": one simple sentence}.`;
  const text = await claude(env, SYSTEM, user);
  const m = text.match(/\{[\s\S]*\}/); let j = {};
  try { j = JSON.parse(m ? m[0] : text); } catch (e) { throw new Error('AI reply was not JSON'); }
  const link = r => (heads[+r] || {}).l || '', src = r => (heads[+r] || {}).s || '';
  return { ...base, ai: true, model: env.AI_MODEL || AI_MODEL,
    brief: (j.brief || []).slice(0, 10).map(x => ({ topic: str(x.topic, 20), title: str(x.title, 140), summary: str(x.summary, 500), link: link(x.ref), source: src(x.ref) })).filter(x => x.title),
    kids: (j.kids || []).slice(0, 6).map(x => ({ topic: str(x.topic, 20), title: str(x.title, 120), text: str(x.text, 600), think: str(x.think, 200), link: link(x.ref) })).filter(x => x.title),
    quiz: cleanQuiz(j.quiz, 4, 10), kidsQuiz: cleanQuiz(j.kidsQuiz, 3, 8) };
}
async function today(env, force) {
  const date = ymd(TZ, new Date()).iso, key = `ai/today/${date}.json`;
  if (!force) { const o = await env.BUCKET.get(key); if (o) return o.json(); }
  const lock = await env.BUCKET.head('ai/lock/' + date);
  if (lock && Date.now() - (+(lock.customMetadata || {}).at || 0) < 150000) {
    const prev = await env.BUCKET.list({ prefix: 'ai/today/' }); const last = prev.objects.sort((a, b) => a.key < b.key ? 1 : -1)[0];
    const o = last && await env.BUCKET.get(last.key); return { ...(o ? await o.json() : { date, brief: [], kids: [], quiz: [], kidsQuiz: [] }), pending: true };
  }
  const fail = await env.BUCKET.head('ai/err/' + date);   // after a failure, wait 30 minutes before paying for another try
  if (!force && fail && Date.now() - (+(fail.customMetadata || {}).at || 0) < 1800000) return { date, ai: true, error: (fail.customMetadata || {}).msg || 'AI unavailable', brief: [], kids: [], quiz: [], kidsQuiz: [], headlines: [] };
  await env.BUCKET.put('ai/lock/' + date, '1', { customMetadata: { at: String(Date.now()) } });
  try {
    const d = await makeToday(env, date);
    if (d.ai === false || d.brief.length || d.quiz.length) await env.BUCKET.put(key, JSON.stringify(d), { httpMetadata: { contentType: 'application/json' } });
    return d;
  } catch (e) {
    const msg = String(e.message || e).slice(0, 200);
    await env.BUCKET.put('ai/err/' + date, '1', { customMetadata: { at: String(Date.now()), msg } });
    return { date, ai: true, error: msg, brief: [], kids: [], quiz: [], kidsQuiz: [], headlines: [] };
  } finally { await env.BUCKET.delete('ai/lock/' + date); }
}

/* ---------- Holidays: public holidays (Nager.Date) + Islamic dates (AlAdhan), cached in R2 ---------- */
async function cachedJSON(env, key, maxAgeMs, make) {
  const o = await env.BUCKET.get(key);
  if (o && Date.now() - (+(o.customMetadata || {}).at || 0) < maxAgeMs) return o.json();
  try { const v = await make(); await env.BUCKET.put(key, JSON.stringify(v), { customMetadata: { at: String(Date.now()) } }); return v; }
  catch (e) { if (o) return o.json(); throw e; }
}
async function publicHolidays(env, year, cc) {
  return cachedJSON(env, `hol/${year}/${cc}.json`, 20 * 86400000, async () => {
    const r = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${cc}`, { signal: AbortSignal.timeout(8000) });
    if (r.status === 204 || r.status === 404) return [];
    if (!r.ok) throw new Error('nager ' + r.status);
    return (await r.json()).map(h => ({ date: h.date, name: h.name, local: h.localName, global: h.global !== false, counties: h.counties || null, types: h.types || [] }));
  });
}
const ISLAMIC = [['Islamic New Year', 1, 1], ['Ashura', 10, 1], ['Ramadan begins', 1, 9], ['Laylat al-Qadr (27th night, expected)', 27, 9], ['Eid al-Fitr', 1, 10], ['Day of Arafah', 9, 12], ['Eid al-Adha', 10, 12]];
async function islamicDates(env, hy) {
  return cachedJSON(env, `hol/islamic/${hy}.json`, 60 * 86400000, async () => {
    const out = [];
    for (const [name, d, m] of ISLAMIC) {
      const r = await fetch(`https://api.aladhan.com/v1/hToG/${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${hy}`, { signal: AbortSignal.timeout(8000) });
      const j = await r.json(); const g = j.data && j.data.gregorian && j.data.gregorian.date;
      if (g) out.push({ date: g.split('-').reverse().join('-'), name });
    }
    if (!out.length) throw new Error('aladhan');
    return out;
  });
}
async function holidays(env, ccs) {
  const now = ymd(TZ, new Date()).iso, y = +now.slice(0, 4), until = (y + 1) + now.slice(4);
  const items = [];
  await Promise.all(ccs.flatMap(cc => [y, y + 1].map(async yr => {
    try { (await publicHolidays(env, yr, cc)).forEach(h => items.push({ ...h, cc, kind: 'public' })); } catch (e) { /* source down: skip */ }
  })));
  let hy = 0;
  try { const r = await fetch(`https://api.aladhan.com/v1/gToH/${now.split('-').reverse().join('-')}`, { signal: AbortSignal.timeout(8000) }); hy = +(await r.json()).data.hijri.year; } catch (e) { /* */ }
  if (hy) for (const yy of [hy, hy + 1]) { try { (await islamicDates(env, yy)).forEach(h => items.push({ ...h, kind: 'islamic', global: true })); } catch (e) { /* */ } }
  return { from: now, items: items.filter(h => h.date >= now && h.date <= until).sort((a, b) => a.date < b.date ? -1 : 1), unsupported: [] };
}
async function isAdmin(env, me) { const fam = fields(await fsGet(env, me.token, 'families/main')); return (fam.admins || []).includes(me.uid); }


/* ---------- Eli's Explorer: public, cached look-ups (no sign-in; no personal data) ----------
 * Wikipedia text + pictures, NASA image/video library, and CC BY 4.0 planet textures from Solar System Scope. */
const TEX = ['sun', 'mercury', 'venus_atmosphere', 'earth_daymap', 'earth_clouds', 'moon', 'mars', 'jupiter', 'saturn', 'saturn_ring_alpha', 'uranus', 'neptune', 'stars_milky_way'];
const WIKI_UA = { 'user-agent': 'QaziFamilyApp/1.0 (private family learning app)', accept: 'application/json' };
const fixUrl = u => !u ? '' : u.startsWith('//') ? 'https:' + u : u;
async function wikiInfo(env, title) {
  const key = 'pub/wiki5/' + title.toLowerCase().replace(/[^a-z0-9]+/g, '_') + '.json';
  const o = await env.BUCKET.get(key);
  if (o) { const v = await o.json(); const age = Date.now() - (+(o.customMetadata || {}).at || 0); if (age < (v.partial ? 3600000 : 30 * 86400000)) return v; }
  const v = await (async () => {
    const t = encodeURIComponent(title.replace(/ /g, '_'));
    const s = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${t}`, { headers: WIKI_UA, signal: AbortSignal.timeout(8000) }).then(r => r.ok ? r.json() : null);
    if (!s) throw new Error('wiki ' + title);
    let art = null, partial = false;
    try {
      const getML = () => fetch(`https://en.wikipedia.org/api/rest_v1/page/media-list/${t}`, { headers: WIKI_UA, signal: AbortSignal.timeout(10000) }).then(r => r.ok ? r.json() : null).catch(() => null);
      let ml = await getML();
      if (!ml) { await new Promise(r => setTimeout(r, 700)); ml = await getML(); }
      if (!ml) partial = true;
      const imgs = ((ml && ml.items) || []).filter(x => x.type === 'image' && x.srcset && x.srcset.length && !/\.svg$/i.test(x.title || ''));
      const BAD = /skelet|skull|mount|cast\b|bone|holotype|specimen|diagram|size|vertebra|excavat|outdated|jaw|tooth|teeth|fossil|map|cladogram|footprint|track|egg|femur|humerus|museum|exhibit|replica|statue|sculpture|model|\b1[89]\d\d\b/i;
      const score = x => { const t = x.title + ' ' + ((x.caption && x.caption.text) || ''); let v = 0; if (/life restoration|life reconstruction|restoration of|life appearance/i.test(t)) v += 6; else if (/restoration|reconstruction|depiction|illustration/i.test(t)) v += 3; if (BAD.test(t)) v -= 10; if (/juvenile|speculative|outline/i.test(t)) v -= 4; if (/tails?\b|comparison|compared|versus|\bvs\b|phylogen|evolution of/i.test(t)) v -= 10; return v; };
      const ranked = imgs.map(x => [score(x), x]).filter(z => z[0] > 0).sort((p1, p2) => p2[0] - p1[0]);
      const pick = ranked.length ? ranked[0][1] : null;
      const best = x => fixUrl((x.srcset.find(z => z.scale === '2x') || x.srcset[x.srcset.length - 1]).src);
      if (pick) art = { src: best(pick), caption: (pick.caption && pick.caption.text || '').slice(0, 200), file: pick.title };
      var gallery = imgs.slice(0, 8).map(x => ({ src: best(x), caption: (x.caption && x.caption.text || '').slice(0, 160), file: x.title }));
    } catch (e) { partial = true; }
    return { title: s.title, extract: s.extract, page: s.content_urls && s.content_urls.desktop && s.content_urls.desktop.page,
      lead: s.originalimage ? fixUrl(s.originalimage.width > 1600 && s.thumbnail && /\/thumb\//.test(s.thumbnail.source) ? s.thumbnail.source.replace(/\/\d+px-/, '/1280px-') : s.originalimage.source) : '', leadFull: s.originalimage ? fixUrl(s.originalimage.source) : '',
      art, gallery: gallery || [], partial };
  })();
  await env.BUCKET.put(key, JSON.stringify(v), { customMetadata: { at: String(Date.now()) } });   // a partial answer is retried after an hour
  return v;
}
async function wikiCard(env, title, q) {
  const key = 'pub/card2/' + (title + '|' + q).toLowerCase().replace(/[^a-z0-9|]+/g, '_').slice(0, 180) + '.json';
  const o = await env.BUCKET.get(key);
  if (o) { const v = await o.json(); if (Date.now() - (+(o.customMetadata || {}).at || 0) < (v.miss ? 3 * 86400000 : 30 * 86400000)) return v; }
  // Wikipedia rate-limits busy servers: retry, and never store a failure as "no page"
  const get = async u => { for (let k = 0; k < 3; k++) { const r = await fetch(u, { headers: WIKI_UA, signal: AbortSignal.timeout(8000) }).catch(() => null); if (r && r.ok) return r.json(); if (r && r.status === 404) return null; await new Promise(z => setTimeout(z, 600 * (k + 1))); } throw new Error('wiki busy'); };
  const sum = (host, t) => get(`https://${host}/api/rest_v1/page/summary/${encodeURIComponent(t.replace(/ /g, '_'))}`);
  const ok = s => s && s.type !== 'disambiguation' && s.extract;
  const search = async (host, text) => { const j = await get(`https://${host}/w/api.php?action=query&list=search&srlimit=1&format=json&srsearch=${encodeURIComponent(text)}`); return j && j.query && j.query.search[0] && j.query.search[0].title; };
  let en = await sum('en.wikipedia.org', title);
  if (!ok(en) && q) { const f = await search('en.wikipedia.org', q); en = f ? await sum('en.wikipedia.org', f) : null; }
  let simple = await sum('simple.wikipedia.org', ok(en) ? en.title : title).catch(() => null);
  if (!ok(simple)) simple = null;
  const pick = s => s && { title: s.title, extract: s.extract, page: s.content_urls && s.content_urls.desktop && s.content_urls.desktop.page };
  const img = s => s && s.originalimage ? fixUrl(s.originalimage.width > 1600 && s.thumbnail && /\/thumb\//.test(s.thumbnail.source) ? s.thumbnail.source.replace(/\/\d+px-/, '/1280px-') : s.originalimage.source) : '';
  const v = ok(en) || simple ? { simple: pick(simple), en: ok(en) ? pick(en) : null, img: img(ok(en) ? en : null) || img(simple) } : { miss: true, partial: true };
  await env.BUCKET.put(key, JSON.stringify(v), { customMetadata: { at: String(Date.now()) } });
  return v;
}
const NASA_JUNK = /briefing|keynote|symposium|press site|patch|hangout|crew|rollout|social media|testing|conference|interview|portrait of|award|ceremony|KSC-\d|illustration|artist|concept/i;
async function nasaFind(env, q, type, id, must) {
  const key = 'pub/nasa2/' + type + '_' + (id || q).toLowerCase().replace(/[^a-z0-9]+/g, '_') + '.json';
  return cachedJSON(env, key, 30 * 86400000, async () => {
    const search = async u => (((await fetch(u, { signal: AbortSignal.timeout(9000) }).then(r => r.ok ? r.json() : {})).collection || {}).items || []);
    let items = id ? (await search(`https://images-api.nasa.gov/search?nasa_id=${encodeURIComponent(id)}`)).filter(it => ((it.data || [])[0] || {}).nasa_id === id) : [];
    if (!items.length && q) {
      const mustRx = must ? new RegExp(must, 'i') : null;
      items = (await search(`https://images-api.nasa.gov/search?q=${encodeURIComponent(q)}&media_type=${type}&page_size=20`)).filter(it => { const d = (it.data || [])[0] || {}; const t = (d.title || '') + ' ' + (d.description || '').slice(0, 300); return !NASA_JUNK.test(d.title || '') && (!mustRx || mustRx.test(t)); });
    }
    const out = [];
    for (const it of items.slice(0, 5)) {
      const d = (it.data || [])[0] || {}; if (!d.nasa_id) continue;
      let files = [];
      try { files = (((await fetch(`https://images-api.nasa.gov/asset/${encodeURIComponent(d.nasa_id)}`, { signal: AbortSignal.timeout(8000) }).then(x => x.json())).collection || {}).items || []).map(x => x.href); } catch (e) { continue; }
      const pickF = res => res.map(rx => files.find(f => rx.test(f))).find(Boolean);
      const src = type === 'video' ? pickF([/~mobile\.mp4$/i, /~medium\.mp4$/i, /~small\.mp4$/i, /~orig\.mp4$/i, /\.mp4$/i]) : pickF([/~large\.jpe?g$/i, /~medium\.jpe?g$/i, /~orig\.jpe?g$/i, /\.jpe?g$/i, /~large\.png$/i]);
      if (!src) continue;
      out.push({ id: d.nasa_id, title: d.title, description: String(d.description || '').replace(/<[^>]+>/g, '').slice(0, 400), src: src.replace(/^http:/, 'https:'), poster: type === 'video' ? (pickF([/~thumb\.jpe?g$/i, /~preview\.jpe?g$/i, /\.jpe?g$/i, /\.png$/i]) || '').replace(/^http:/, 'https:') : '', credit: d.center ? 'NASA ' + d.center : 'NASA' });
      if (out.length >= 3) break;
    }
    if (!out.length) throw new Error('nasa none');
    return out;
  });
}
async function publicRoute(env, p, url) {
  if (p === '/api/pub/wiki') {
    const t = (url.searchParams.get('t') || '').trim();
    if (!/^[\p{L}0-9 _()'’,.\-–]{2,80}$/u.test(t)) return err(400, 'Bad title');
    const v = await wikiInfo(env, t);
    return json(v, 200, { 'cache-control': v.partial ? 'no-store' : 'public, max-age=86400' });
  }
  if (p === '/api/pub/card') {   // encyclopedia card: Simple English Wikipedia first (written for children), then English; search if the title is not a page
    const t = (url.searchParams.get('t') || '').trim(), q = (url.searchParams.get('q') || '').trim().slice(0, 80);
    if (!/^[\p{L}0-9 _()'’ʻ,.+\/\-–−*]{2,80}$/u.test(t)) return err(400, 'Bad title');
    return json(await wikiCard(env, t, q), 200, { 'cache-control': 'public, max-age=86400' });
  }
  if (p === '/api/pub/nasa') {
    const q = (url.searchParams.get('q') || '').trim().slice(0, 80), type = url.searchParams.get('type') === 'video' ? 'video' : 'image';
    const id = (url.searchParams.get('id') || '').trim().slice(0, 120), must = (url.searchParams.get('must') || '').replace(/[^\w |]/g, '').slice(0, 60);
    if (q.length < 2 && !id) return err(400, 'Bad query');
    return json(await nasaFind(env, q, type, id, must), 200, { 'cache-control': 'public, max-age=86400' });
  }
  const tm = p.match(/^\/api\/pub\/tex\/([a-z_]+)$/);
  if (tm && TEX.includes(tm[1])) {
    const key = 'pub/tex/' + tm[1];
    let o = await env.BUCKET.get(key);
    if (!o) {
      const ext = tm[1] === 'saturn_ring_alpha' ? 'png' : 'jpg';
      const r = await fetch(`https://www.solarsystemscope.com/textures/download/2k_${tm[1]}.${ext}`, { signal: AbortSignal.timeout(15000) });
      if (!r.ok) return err(502, 'Texture unavailable');
      await env.BUCKET.put(key, await r.arrayBuffer(), { httpMetadata: { contentType: ext === 'png' ? 'image/png' : 'image/jpeg' } });
      o = await env.BUCKET.get(key);
    }
    return new Response(o.body, { headers: { 'content-type': o.httpMetadata && o.httpMetadata.contentType || 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable', 'access-control-allow-origin': '*' } });
  }
  return null;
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
// Each person gets their summary at 08:00 in their own time zone (not 07:00 UK, which is 02:00 in Toronto)
async function digest(env, force, onlyUid) {
  const s = await env.BUCKET.get('state/family.json');
  if (!s) return 'no state yet';
  const st = await s.json(), now = new Date(), out = [];
  const people = (await allSubs(env)).filter(p => !onlyUid || p.uid === onlyUid);
  for (const p of people) {
    const me = (st.members || []).find(x => x.id === p.memberId) || {};
    const tz = me.tz || TZ, loc = ymd(tz, now);
    if (!force && loc.h !== 8) continue;
    const mark = `digest/${p.uid}/${loc.iso}`;
    if (!force && await env.BUCKET.head(mark)) continue;
    if (!force) await env.BUCKET.put(mark, '1');
    const lines = dayLines(st, me, tz, now);
    if (lines.length) { await pushAll(env, { title: 'Family today', body: lines.join('\n'), url: '/' }, null, [p.uid]); out.push({ who: me.name || p.uid, lines }); }
  }
  return out.length ? out : 'nothing to send';
}
export function dayLines(st, me, tz, now) {
  const { members = [], events = [], todos = [], memories = {} } = st;
  const day = d => ymd(tz, new Date(now.getTime() + d * 86400000)).iso;
  const today = day(0), tom = day(1), in3 = day(3), lines = [];
  members.forEach(m => {
    if (!m.birthday) return;
    const md = m.birthday.slice(5), mine = m.id && m.id === me.id, nm = m.name.split(' ')[0];
    if (md === today.slice(5)) lines.push(mine ? '🎂 Happy birthday! Your family has left you wishes — open the app 🎁' : `🎂 Today is ${nm}'s birthday — open the wishes 🎉`);
    else if (!mine && md === tom.slice(5)) lines.push(`🎁 ${nm}'s birthday is tomorrow — add your wish`);
    else if (!mine && md === in3.slice(5)) lines.push(`🎁 ${nm}'s birthday is in 3 days — add your wish`);
  });
  events.forEach(e => { if (e.start === today) lines.push(`📅 Today: ${e.title}`); else if (e.start === tom) lines.push(`📅 Tomorrow: ${e.title}`); });
  todos.forEach(t => { if (t.due && t.due <= today && (!t.assignee || t.assignee === me.id)) lines.push(`📝 ${t.due < today ? 'Overdue' : 'Due today'}: ${t.title}${t.who ? ' (' + t.who + ')' : ''}`); });
  const n = memories[today.slice(5)];
  if (n) lines.push(`📸 ${n} family ${n === 1 ? 'photo' : 'photos'} taken on this day in past years`);
  return lines;
}

async function mayDelete(env, me, key) {
  const h = await env.BUCKET.head(key);
  if (!h) return true;
  if ((h.customMetadata || {}).uid === me.uid) return true;
  const fam = fields(await fsGet(env, me.token, 'families/main'));
  return (fam.admins || []).includes(me.uid);
}

async function serveMedia(env, req, key) {
  const head = await env.BUCKET.head(key);
  if (!head) return new Response('Not found', { status: 404 });
  const size = head.size, type = (head.httpMetadata && head.httpMetadata.contentType) || 'video/mp4';
  const base = { 'content-type': type, 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=31536000, immutable' };
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || '');
  if (r && (r[1] || r[2])) {
    let start, end;
    if (r[1] === '') { start = Math.max(0, size - +r[2]); end = size - 1; }
    else { start = +r[1]; end = r[2] ? Math.min(+r[2], size - 1) : size - 1; }
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
    const o = req.method === 'HEAD' ? null : await env.BUCKET.get(key, { range: { offset: start, length: end - start + 1 } });
    return new Response(o ? o.body : null, { status: 206, headers: { ...base, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(end - start + 1) } });
  }
  const o = req.method === 'HEAD' ? null : await env.BUCKET.get(key);
  return new Response(o ? o.body : null, { status: 200, headers: { ...base, 'content-length': String(size) } });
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
  // public: wish videos, served by unguessable id with byte-range support (Safari needs it to play video)
  let vm = p.match(/^\/api\/media\/([A-Za-z0-9_-]{10,40})$/);
  if (vm && (m === 'GET' || m === 'HEAD')) return serveMedia(env, req, 'media/' + vm[1]);
  // public health check for the news sources (fixed place, no family data)
  if (p.startsWith('/api/pub/') && m === 'GET') { try { const r = await publicRoute(env, p, url); if (r) return r; } catch (e) { return err(502, 'Source unavailable'); } return err(404, 'Not found'); }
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
  if (mm && m === 'DELETE') { if (!(await mayDelete(env, me, 'photos/' + mm[1] + '.jpg'))) return err(403, 'Only the person who added it or an admin'); await env.BUCKET.delete('photos/' + mm[1] + '.jpg'); return json({ ok: true }); }
  if (p === '/api/media' && m === 'POST') {
    const len = +(req.headers.get('content-length') || 0);
    if (!len) return err(411, 'Size unknown');
    if (len > 95 * 1024 * 1024) return err(413, 'Video too large — keep it under about a minute');
    const ct = (req.headers.get('content-type') || '').split(';')[0];
    if (!/^(video|audio)\//.test(ct)) return err(415, 'Not a video');
    const id = b64u(crypto.getRandomValues(new Uint8Array(16)));
    await env.BUCKET.put('media/' + id, req.body, { httpMetadata: { contentType: ct }, customMetadata: { uid: me.uid, by: me.memberId } });
    return json({ id, url: '/api/media/' + id, type: ct });
  }
  if (vm && m === 'DELETE') { if (!(await mayDelete(env, me, 'media/' + vm[1]))) return err(403, 'Only the person who added it or an admin'); await env.BUCKET.delete('media/' + vm[1]); return json({ ok: true }); }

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
    const { c, id, assigned, n } = await req.json();
    if (!['posts', 'photos', 'events', 'ideas', 'tripItems', 'todos', 'wishes'].includes(c) || !/^[A-Za-z0-9_-]{4,60}$/.test(id || '')) return err(400, 'Bad request');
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
    if (c === 'wishes') {
      // keep the surprise: never tell the birthday person, never show the message itself
      const f = fields(await fsGet(env, me.token, `families/main/members/${d.for}`)), name = String(f.name || 'the birthday').split(' ')[0];
      ctx.waitUntil(pushAll(env, { title: `🎁 ${who} left a birthday wish for ${name}`, body: `Add yours before ${dmy(d.day)} — it stays secret until the day`, url: '/?go=bday:' + d.for }, me.memberId, null, null, null, d.for));
      return json({ ok: true });
    }
    const many = Math.min(+n || 1, 500);
    const msg = c === 'posts' ? { title: `📣 ${who} posted`, body: String(d.text || '').slice(0, 180) }
      : c === 'photos' ? (many > 1 ? { title: `📸 ${who} shared ${many} photos`, body: 'New photos in the family album' } : { title: `📸 ${who} added a photo`, body: d.caption || 'New photo in the family album' })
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
    const members = (body.members || []).slice(0, 500).map(x => ({ id: String(x.id || '').slice(0, 40), name: String(x.name || '').slice(0, 80), birthday: String(x.birthday || '').slice(0, 10), tz: String(x.tz || ''), city: String(x.city || '').slice(0, 60) }));
    const memories = {}; Object.entries(body.memories || {}).slice(0, 400).forEach(([k, v]) => { if (/^\d{2}-\d{2}$/.test(k)) memories[k] = Math.min(+v || 0, 9999); });
    const events = (body.events || []).slice(0, 500).map(x => ({ title: String(x.title || '').slice(0, 120), start: String(x.start || '').slice(0, 10) }));
    const todos = (body.todos || []).slice(0, 300).map(x => ({ title: String(x.title || '').slice(0, 120), due: String(x.due || '').slice(0, 10), who: String(x.who || '').slice(0, 40), assignee: String(x.assignee || '').slice(0, 40) }));
    await env.BUCKET.put('state/family.json', JSON.stringify({ members, events, todos, memories, at: Date.now() }));
    return json({ ok: true });
  }
  // Today's edition (AI briefing, kids' stories, quizzes) and public/Islamic holidays
  if (p === '/api/today' && m === 'GET') return json(await today(env, false));
  if (p === '/api/today/refresh' && m === 'POST') { if (!(await isAdmin(env, me))) return err(403, 'Admins only'); return json(await today(env, true)); }
  if (p === '/api/holidays' && m === 'GET') {
    const ccs = [...new Set((url.searchParams.get('cc') || 'GB').toUpperCase().split(',').filter(c => /^[A-Z]{2}$/.test(c)))].slice(0, 12);
    return json(await holidays(env, ccs));
  }
  if (p === '/api/digest/test' && m === 'POST') return json({ result: await digest(env, true, me.uid) });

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
  async scheduled(event, env, ctx) { ctx.waitUntil(digest(env, false)); ctx.waitUntil(today(env, false).catch(() => {})); }
};
