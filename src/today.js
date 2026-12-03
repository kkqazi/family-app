import { useEffect, useState } from 'react';
import { api } from './api.js';
import { lsGet, lsSet } from './util.js';

/* "Today" from the server: a world, technology and science briefing, a kids' version,
 * a grown-up quiz and a children's quiz. Written fresh each day by Claude (when the AI key
 * is set in Cloudflare) from that morning's news headlines; otherwise headlines only. */
let mem = null, inflight = null;
const subs = new Set();
const todayKey = () => new Date().toISOString().slice(0, 10);

export function loadToday(force) {
  const c = mem || lsGet('today', null);
  if (!force && c && c.date === todayKey() && Date.now() - (c.at || 0) < 2 * 3600000 && !c.pending) { mem = c; return Promise.resolve(c); }
  if (inflight) return inflight;
  inflight = api('/api/today').then(d => { mem = { ...d, at: Date.now() }; lsSet('today', mem); subs.forEach(f => f(mem)); return mem; })
    .catch(e => { if (c) return c; throw e; }).finally(() => { inflight = null; });
  return inflight;
}
export async function refreshToday() {
  const d = await api('/api/today/refresh', { method: 'POST' });
  mem = { ...d, at: Date.now() }; lsSet('today', mem); subs.forEach(f => f(mem)); return mem;
}
export function useToday() {
  const [d, setD] = useState(() => mem || lsGet('today', null));
  const [err, setErr] = useState('');
  useEffect(() => {
    subs.add(setD);
    loadToday().then(setD).catch(e => setErr(e.message || 'Could not load'));
    // the server may still be writing today's edition: look again shortly
    const t = setInterval(() => { if (mem && mem.pending) loadToday(true).then(setD).catch(() => {}); }, 20000);
    return () => { subs.delete(setD); clearInterval(t); };
  }, []);
  return { today: d, err };
}
