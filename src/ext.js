/* Free public data: Open-Meteo (weather + city search), Aladhan (prayer, Hijri), currency-api (rates), news via our Cloud Function */
import { api } from './api.js';
import { lsGet, lsSet, parts } from './util.js';

const cache = lsGet('ext', { wx: {}, fx: null, pr: {}, hijri: null, news: {} });
const listeners = new Set();
export function onExt(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function changed() { lsSet('ext', cache); listeners.forEach(f => f()); }
export const ext = cache;

export const WX = { 0: ['☀️', 'Clear'], 1: ['🌤', 'Mostly clear'], 2: ['⛅', 'Partly cloudy'], 3: ['☁️', 'Cloudy'], 45: ['🌫', 'Fog'], 48: ['🌫', 'Fog'], 51: ['🌦', 'Drizzle'], 53: ['🌦', 'Drizzle'], 55: ['🌦', 'Drizzle'], 56: ['🌧', 'Freezing drizzle'], 57: ['🌧', 'Freezing drizzle'], 61: ['🌧', 'Light rain'], 63: ['🌧', 'Rain'], 65: ['🌧', 'Heavy rain'], 66: ['🌧', 'Freezing rain'], 67: ['🌧', 'Freezing rain'], 71: ['🌨', 'Light snow'], 73: ['🌨', 'Snow'], 75: ['❄️', 'Heavy snow'], 77: ['🌨', 'Snow'], 80: ['🌦', 'Showers'], 81: ['🌧', 'Showers'], 82: ['⛈', 'Heavy showers'], 85: ['🌨', 'Snow showers'], 86: ['❄️', 'Snow showers'], 95: ['⛈', 'Thunderstorm'], 96: ['⛈', 'Thunder & hail'], 99: ['⛈', 'Thunder & hail'] };
export function wxIcon(code, day) { if (!day && (code === 0 || code === 1)) return '🌙'; return (WX[code] || ['🌡'])[0]; }
const key = p => (+p.lat).toFixed(3) + ',' + (+p.lon).toFixed(3);
export const wxFor = p => cache.wx[key(p)];
export const prayerFor = p => cache.pr[key(p)];

const inflight = {};
function once(k, fn) { if (inflight[k]) return; inflight[k] = 1; fn().finally(() => { delete inflight[k]; }); }

export function loadWeather(places) {
  places.forEach(p => {
    const k = key(p), c = cache.wx[k];
    if (c && Date.now() - c.at < 20 * 60000) return;
    once('wx' + k, () => fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=4`)
      .then(r => r.json()).then(j => {
        if (!j.current) return;
        cache.wx[k] = { at: Date.now(), t: j.current.temperature_2m, code: j.current.weather_code, day: j.current.is_day,
          daily: (j.daily && j.daily.time || []).map((d, i) => ({ d, hi: j.daily.temperature_2m_max[i], lo: j.daily.temperature_2m_min[i], code: j.daily.weather_code[i] })) };
        changed();
      }).catch(() => {}));
  });
}

export function loadFx(base) {
  const b = base.toLowerCase(), c = cache.fx;
  if (c && c.base === b && Date.now() - c.at < 6 * 3600000) return;
  once('fx' + b, () => fetch(`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${b}.min.json`)
    .then(r => { if (!r.ok) throw new Error(); return r.json(); })
    .catch(() => fetch(`https://latest.currency-api.pages.dev/v1/currencies/${b}.min.json`).then(r => r.json()))
    .then(j => { if (j && j[b]) { cache.fx = { at: Date.now(), base: b, date: j.date, rates: j[b] }; changed(); } }).catch(() => {}));
}
export function convert(amount, from, to) {
  const fx = cache.fx; if (!fx) return null;
  const r = fx.rates, b = fx.base, f = from.toLowerCase(), t = to.toLowerCase();
  const inBase = f === b ? amount : amount / r[f];
  return t === b ? inBase : inBase * r[t];
}

// Calculation method by country (Aladhan IDs): Karachi 1, ISNA 2, MWL 3, Umm al-Qura 4, Gulf 8, Kuwait 9, Qatar 10, Turkey 13, Moonsighting 15
export const METHOD = { PK: 1, SA: 4, AE: 8, KW: 9, QA: 10, US: 2, CA: 2, GB: 15, TR: 13, IN: 1, BD: 1 };
export function loadPrayer(places) {
  places.forEach(p => {
    const today = parts(p.tz).iso, k = key(p), c = cache.pr[k];
    if (c && c.day === today) return;
    const dd = today.split('-').reverse().join('-');
    once('pr' + k, () => fetch(`https://api.aladhan.com/v1/timings/${dd}?latitude=${p.lat}&longitude=${p.lon}&method=${METHOD[p.cc] || 3}`)
      .then(r => r.json()).then(j => {
        if (!j.data) return;
        const t = j.data.timings, h = j.data.date && j.data.date.hijri;
        cache.pr[k] = { day: today, t: { Fajr: t.Fajr, Sunrise: t.Sunrise, Dhuhr: t.Dhuhr, Asr: t.Asr, Maghrib: t.Maghrib, Isha: t.Isha },
          hijri: h ? { d: +h.day, m: h.month.en, mn: +h.month.number, y: +h.year } : null };
        changed(); loadHijriDates();
      }).catch(() => {}));
  });
}
function loadHijriDates() {
  let any = null;
  Object.values(cache.pr).forEach(c => { if (c.hijri) any = c.hijri; });
  if (!any) return;
  const c = cache.hijri;
  if (c && Date.now() - c.at < 7 * 86400000 && c.fromY === any.y && c.fromM === any.mn) return;
  const targets = [['Ramadan', 1, 9], ['Eid al-Fitr', 1, 10], ['Eid al-Adha', 10, 12]];
  once('hijri', () => Promise.all(targets.map(([n, d, m]) => {
    const yy = (any.mn > m || (any.mn === m && any.d > d)) ? any.y + 1 : any.y;
    return fetch(`https://api.aladhan.com/v1/hToG/${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${yy}`).then(r => r.json())
      .then(j => { const g = j.data && j.data.gregorian && j.data.gregorian.date; return g ? { n, iso: g.split('-').reverse().join('-') } : null; }).catch(() => null);
  })).then(list => { cache.hijri = { at: Date.now(), fromY: any.y, fromM: any.mn, list: list.filter(Boolean) }; changed(); }));
}

export function searchCity(q) {
  return fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`)
    .then(r => r.json()).then(j => (j.results || []).map(r => {
      let country = r.country || '';
      if (r.country_code === 'GB' && /Scotland|England|Wales|Northern Ireland/.test(r.admin1 || '')) country = r.admin1;
      return { city: r.name, region: r.admin1 || '', country, cc: r.country_code, lat: r.latitude, lon: r.longitude, tz: r.timezone };
    }));
}

export function loadNews(place) {
  const c = cache.news[place];
  if (c && Date.now() - c.at < (c.items.length ? 30 * 60000 : 60000)) return;
  once('news' + place, () => api('/api/news?place=' + encodeURIComponent(place)).then(r => { cache.news[place] = { at: Date.now(), items: (r && r.items) || [] }; changed(); })
    .catch(() => { cache.news[place] = { at: Date.now() - 25 * 60000, items: [], error: true }; changed(); }));
}
