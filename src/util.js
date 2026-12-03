/* ---------- local preferences (per device) ---------- */
const PREF_KEY = 'family_prefs';
export const prefs = Object.assign(
  { unit: 'C', h24: true, prayer: true, base: '', awakeFrom: 8, awakeTo: 22 },
  safeJSON(localStorage.getItem(PREF_KEY), {})
);
export function savePrefs(p) { Object.assign(prefs, p); localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); }
export function safeJSON(s, d) { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }
export function lsGet(k, d) { return safeJSON(localStorage.getItem('fam_' + k), d); }
export function lsSet(k, v) { try { localStorage.setItem('fam_' + k, JSON.stringify(v)); } catch (e) { /* full */ } }

/* ---------- dates & time zones (all display dates dd-mm-yyyy) ---------- */
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const pad = n => (n < 10 ? '0' : '') + n;
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export function dmy(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  return m[3] + '-' + m[2] + (m[1] === '0000' ? '' : '-' + m[1]);
}
export const isoOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export function parseISO(s) { const p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
export const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
export const MY_TZ = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/London'; } catch (e) { return 'Europe/London'; } })();

const fmtCache = {};
export function parts(tz, date) {
  let f = fmtCache[tz];
  if (!f) {
    const o = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false };
    try { f = fmtCache[tz] = new Intl.DateTimeFormat('en-GB', { ...o, timeZone: tz }); } catch (e) { f = fmtCache[tz] = new Intl.DateTimeFormat('en-GB', o); }
  }
  const o = {};
  f.formatToParts(date || new Date()).forEach(p => { o[p.type] = p.value; });
  return { y: +o.year, m: +o.month, d: +o.day, h: (+o.hour) % 24, mi: +o.minute, wd: o.weekday, iso: o.year + '-' + o.month + '-' + o.day };
}
export function hm(h, mi) { return prefs.h24 ? pad(h) + ':' + pad(mi) : ((h % 12) || 12) + ':' + pad(mi) + (h < 12 ? 'am' : 'pm'); }
export function timeIn(tz, date) { const p = parts(tz, date); return hm(p.h, p.mi); }
export function hhmm(str) { const t = String(str || '').slice(0, 5).split(':'); return hm(+t[0], +t[1]); }
export const myToday = () => parts(MY_TZ).iso;
export function offsetMin(tz) { const p = parts(tz), now = Date.now(); return Math.round((Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi) - now) / 900000) * 15; }
export function dayShift(tz, date) {
  const a = parts(MY_TZ, date).iso, b = parts(tz, date).iso;
  if (a === b) return '';
  return b > a ? '+1 day' : '−1 day';
}
export function relDay(date) {
  const d = daysBetween(myToday(), parts(MY_TZ, date).iso);
  return d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : DAYS[date.getDay()];
}
export function ago(ms) {
  const s = (Date.now() - ms) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s / 60) + ' min ago';
  if (s < 86400) return Math.floor(s / 3600) + ' h ago';
  if (s < 7 * 86400) return Math.floor(s / 86400) + ' d ago';
  return dmy(isoOf(new Date(ms)));
}
export function greeting() { const h = parts(MY_TZ).h; return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; }
export function tsMs(t) { if (!t) return 0; if (typeof t === 'number') return t; if (t.toMillis) return t.toMillis(); if (t.seconds) return t.seconds * 1000; return +new Date(t) || 0; }

/* ---------- people ---------- */
export const COLORS = ['#EE6C4D', '#0F8B8D', '#6C5CE7', '#E1A325', '#2E86DE', '#C2185B', '#2E7D32', '#8E5B3E', '#D35400', '#16A085'];
export function initials(n) { const p = String(n || '?').trim().split(/\s+/); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); }
export const first = n => String(n || '').split(' ')[0];
export function flag(m) {
  const c = String(m.country || '').toLowerCase();
  if (c === 'scotland') return '🏴󠁧󠁢󠁳󠁣󠁴󠁿';
  if (c === 'england') return '🏴󠁧󠁢󠁥󠁮󠁧󠁿';
  if (c === 'wales') return '🏴󠁧󠁢󠁷󠁬󠁳󠁿';
  const cc = String(m.cc || '').toUpperCase();
  if (cc.length !== 2) return '🌍';
  return String.fromCodePoint(127397 + cc.charCodeAt(0), 127397 + cc.charCodeAt(1));
}
export function placesOf(members) {
  const seen = {}, out = [];
  members.forEach(m => {
    if (!m.tz) return;
    const k = (m.city || '?') + '|' + m.tz;
    if (!seen[k]) { seen[k] = { key: k, city: m.city, country: m.country, cc: m.cc, lat: +m.lat, lon: +m.lon, tz: m.tz, members: [] }; out.push(seen[k]); }
    seen[k].members.push(m);
  });
  return out.sort((a, b) => offsetMin(b.tz) - offsetMin(a.tz));
}
export function nextBirthday(m) {
  if (!m.birthday) return null;
  const b = m.birthday.split('-'), today = parts(m.tz || MY_TZ).iso, ty = +today.slice(0, 4);
  const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  let cand = ty + '-' + b[1] + '-' + b[2];
  if (cand < today) cand = (ty + 1) + '-' + b[1] + '-' + b[2];
  if (b[1] === '02' && b[2] === '29' && !leap(+cand.slice(0, 4))) cand = cand.slice(0, 4) + '-02-28';
  return { m, iso: cand, days: daysBetween(today, cand), age: b[0] !== '0000' ? (+cand.slice(0, 4)) - (+b[0]) : null };
}
export function callWindows(members, hours) {
  const tzs = [...new Set(members.map(m => m.tz).filter(Boolean))];
  if (!tzs.length) return [];
  const start = new Date(); start.setMinutes(start.getMinutes() < 30 ? 30 : 60, 0, 0);
  const out = []; let cur = null;
  for (let i = 0; i < (hours || 48) * 2; i++) {
    const t = new Date(start.getTime() + i * 1800000);
    const ok = tzs.every(z => { const p = parts(z, t), h = p.h + p.mi / 60; return h >= prefs.awakeFrom && h < prefs.awakeTo; });
    if (ok) { if (!cur) { cur = { from: t, to: t, tzs }; out.push(cur); } cur.to = new Date(t.getTime() + 1800000); } else cur = null;
  }
  return out;
}
export function temp(c) { if (c == null || c === '') return ''; return prefs.unit === 'F' ? Math.round(c * 9 / 5 + 32) + '°F' : Math.round(c) + '°C'; }
export const CURRENCIES = ['GBP', 'CAD', 'USD', 'PKR', 'SAR', 'AED', 'EUR'];
export function baseCurrency(me) {
  if (prefs.base) return prefs.base;
  const map = { GB: 'GBP', CA: 'CAD', US: 'USD', PK: 'PKR', SA: 'SAR', AE: 'AED' };
  return (me && map[me.cc]) || 'GBP';
}
export const EVENT_TYPES = {
  holiday: ['✈️', 'Holiday'], visit: ['🏠', 'Visit'], wedding: ['💍', 'Wedding'], celebration: ['🎉', 'Celebration'],
  religious: ['🌙', 'Eid / religious'], exam: ['📚', 'Exam / school'], other: ['📌', 'Other']
};
export const IDEA_CATS = { gift: '🎁 Gift', trip: '✈️ Trip', reunion: '🏡 Reunion', food: '🍲 Food', other: '💡 Other' };
export const REACTIONS = ['❤️', '😂', '👏', '🤲', '🎉'];
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/* ---------- photos: shrink to 1600px JPEG before upload ---------- */
// One canvas reused for every photo and emptied afterwards: iPhone Safari has a small total canvas
// memory limit, and making a new full-size canvas per photo makes bulk uploads fail after a few.
let RZ = null;
export async function resize(file, M = 1600) {
  const img = await new Promise((res, rej) => {
    const u = URL.createObjectURL(file), i = new Image();
    i.onload = () => { URL.revokeObjectURL(u); res(i); };
    i.onerror = () => { URL.revokeObjectURL(u); rej(new Error('This photo could not be opened')); };
    i.decoding = 'async'; i.src = u;
  });
  const s = Math.min(1, M / Math.max(img.naturalWidth, img.naturalHeight));
  const c = RZ || (RZ = document.createElement('canvas'));
  c.width = Math.max(1, Math.round(img.naturalWidth * s)); c.height = Math.max(1, Math.round(img.naturalHeight * s));
  const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height);
  img.src = '';
  try {
    const b = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.84));
    if (!b) throw new Error('The phone ran out of memory for this photo');
    return b;
  } finally { c.width = 1; c.height = 1; }   // hand the memory back straight away
}
