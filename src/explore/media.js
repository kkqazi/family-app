import { useEffect, useState } from 'react';
import { IMG } from './data.js';

/* Live pictures and videos through our own server, which caches them for a month:
 *   /api/pub/wiki?t=Title      → Wikipedia summary + lead picture + an artist's restoration if there is one
 *   /api/pub/nasa?q=…&type=…   → NASA image and video library (public domain)
 *   /api/pub/tex/<name>        → planet textures (Solar System Scope, CC BY 4.0) */
const mem = new Map();
const LS = 'fam_explore_media_v2';
let store = {};
try { store = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { store = {}; }
const save = () => { try { localStorage.setItem(LS, JSON.stringify(store)); } catch (e) { store = {}; } };

export function fetchJSON(url) {
  if (mem.has(url)) return mem.get(url);
  const hit = store[url];
  if (hit && Date.now() - hit.at < 7 * 86400000) { const p = Promise.resolve(hit.v); mem.set(url, p); return p; }
  const p = fetch(url).then(r => r.ok ? r.json() : Promise.reject(new Error(r.status))).then(v => { if (!v.partial) { store[url] = { v, at: Date.now() }; save(); } return v; });
  p.catch(() => mem.delete(url));
  mem.set(url, p); return p;
}
export const wikiUrl = t => '/api/pub/wiki?v=4&t=' + encodeURIComponent(t);
// spec: a search string, or { q, id: exact NASA ID, must: words the title must contain }
export const nasaUrl = (spec, type = 'image') => { const o = typeof spec === 'string' ? { q: spec } : spec; return `/api/pub/nasa?v=3&type=${type}&q=${encodeURIComponent(o.q || '')}` + (o.id ? '&id=' + encodeURIComponent(o.id) : '') + (o.must ? '&must=' + encodeURIComponent(o.must) : ''); };
export const tex = n => '/api/pub/tex/' + n;

export function useJSON(url) {
  const [s, setS] = useState({ data: null, err: null });
  useEffect(() => { let live = true; if (!url) return; setS({ data: null, err: null }); fetchJSON(url).then(d => live && setS({ data: d, err: null })).catch(e => live && setS({ data: null, err: e })); return () => { live = false; }; }, [url]);
  return s;
}
export const useWiki = t => useJSON(t ? wikiUrl(t) : null);
export const useNasa = (spec, type) => useJSON(spec ? nasaUrl(spec, type) : null);

// Pick the best picture: an artist's restoration when asked for ("how it looked"), else the lead picture
// Hand-picked pictures first (always right, instant); the live look-up is only a fallback
export function dinoPic(wiki, prefer, data) {
  const h = IMG[wiki];
  if (h) { const src = prefer === 'fossil' ? h.fossil || h.art : h.art || h.fossil; return { src, credit: 'Wikimedia Commons', page: 'https://en.wikipedia.org/wiki/' + wiki }; }
  return wikiPic(data, prefer);
}
export function wikiPic(d, prefer) {
  if (!d) return null;
  if (prefer === 'art' && d.art) return { src: d.art.src, credit: 'Wikimedia Commons', caption: d.art.caption, page: d.page };
  if (d.lead) return { src: d.lead, credit: 'Wikipedia', caption: '', page: d.page };
  if (d.art) return { src: d.art.src, credit: 'Wikimedia Commons', caption: d.art.caption, page: d.page };
  return null;
}
// Resolve any film/scene source to a picture
export function useSrc(src) {
  const hand = src && src.wiki && IMG[src.wiki];
  const w = useWiki(src && src.wiki && !hand ? src.wiki : null), n = useNasa(src && src.nasa ? { q: src.nasa, id: src.id, must: src.must } : null, 'image');
  if (!src || src.art) return { pic: null, loading: false };
  if (src.img) return { pic: { src: src.img, credit: 'Wikimedia Commons' }, loading: false };
  if (hand) return { pic: dinoPic(src.wiki, src.prefer === 'art' ? 'art' : 'fossil'), loading: false };
  if (src.wiki) return { pic: wikiPic(w.data, src.prefer), loading: !w.data && !w.err, err: w.err };
  const it = n.data && n.data[0];
  return { pic: it ? { src: it.src, credit: it.credit, caption: it.title } : null, loading: !n.data && !n.err, err: n.err };
}

// Stars and the explorer passport (kept on this device)
const PK = 'fam_explore_passport';
export function passport() { try { return JSON.parse(localStorage.getItem(PK) || '{"stars":0,"seen":[]}'); } catch (e) { return { stars: 0, seen: [] }; } }
export function addStars(n) { const p = passport(); p.stars += n; localStorage.setItem(PK, JSON.stringify(p)); window.dispatchEvent(new Event('explore:stars')); return p.stars; }
export function markSeen(id) { const p = passport(); if (!p.seen.includes(id)) { p.seen.push(id); p.stars += 1; localStorage.setItem(PK, JSON.stringify(p)); window.dispatchEvent(new Event('explore:stars')); } }
export function useStars() {
  const [s, setS] = useState(passport().stars);
  useEffect(() => { const f = () => setS(passport().stars); window.addEventListener('explore:stars', f); return () => window.removeEventListener('explore:stars', f); }, []);
  return s;
}

// The narrator: plays the natural recorded voice (see voice.js); the family can switch it off.
// Speaker buttons always read aloud when tapped.
import { playText } from './voice.js';
export const narrating = () => localStorage.getItem('ex_narrate') !== '0';   // on by default — it is the natural recorded voice
export function setNarrating(on) { localStorage.setItem('ex_narrate', on ? '1' : '0'); window.dispatchEvent(new Event('explore:narrate')); }
export function auto(text, rate, onEnd) { if (narrating()) playText(text, onEnd); }   // never the robotic device voice
export function useNarrating() {
  const [on, setOn] = useState(narrating());
  useEffect(() => { const f = () => setOn(narrating()); window.addEventListener('explore:narrate', f); return () => window.removeEventListener('explore:narrate', f); }, []);
  return on;
}
