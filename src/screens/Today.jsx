import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { useSheet, useToast, useExt, useTick, Empty } from '../ui.jsx';
import { PrayerCard } from './blocks.jsx';
import { api } from '../api.js';
import { useToday, refreshToday } from '../today.js';
import { prayerFor, ext, METHOD, searchCity } from '../ext.js';
import { flagOf, countryName } from '../world.js';
import { DAYS, callWindows, hm, prefs, savePrefs, parts, myToday, daysBetween, dmy, hhmm, nextBirthday, first, lsGet, lsSet, MONTHS } from '../util.js';
import { Coins, Phone, MoonStar, CalendarHeart, Newspaper, Gamepad2, ChevronRight, Sparkles, RefreshCw, ExternalLink, Search, X, Plus } from 'lucide-react';

/* Home "At a glance": one row of tiles instead of long cards. Tap to open prayer times, Ramadan,
 * holidays & events, today's briefing, or games. Everything opens in a sheet, so Home stays short. */
const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
function nextPrayer(place) {
  const c = place && prayerFor(place); if (!c) return null;
  const now = parts(place.tz), m = now.h * 60 + now.mi;
  const n = PRAYERS.find(k => { const t = c.t[k].slice(0, 5).split(':'); return (+t[0]) * 60 + (+t[1]) > m; }) || 'Fajr';
  return { n, t: hhmm(c.t[n]) };
}

export function Glance({ places, myPlace, go }) {
  useExt(); useTick(60000);
  const { open } = useSheet(); const { today } = useToday();
  const hol = useHolidays(); const t = myToday();
  const np = prefs.prayer && nextPrayer(myPlace);
  const ram = ext.hijri && ext.hijri.list && ext.hijri.list.find(e => e.n === 'Ramadan');
  const ramDays = ram ? daysBetween(t, ram.iso) : null;
  const nextHol = hol.items && hol.items.find(h => h.date >= t);
  const tiles = [
    np && { k: 'prayer', I: MoonStar, title: 'Prayer times', line: `${np.n} ${np.t}`, onClick: () => open(<PrayerSheet places={places} myPlace={myPlace} />) },
    prefs.prayer !== false && { k: 'ramadan', I: MoonStar, title: 'Ramadan', line: ramDays === null ? 'Fasting timetable' : ramDays > 0 ? `Starts in ${ramDays} days` : 'Timetable', onClick: () => open(<RamadanSheet places={places} myPlace={myPlace} />, { full: true }) },
    { k: 'hol', I: CalendarHeart, title: 'Holidays & events', line: nextHol ? `${nextHol.name.replace(/ \(.*\)$/, '')} · ${relDays(daysBetween(t, nextHol.date))}` : 'Coming up', onClick: () => open(<HolidaySheet places={places} />, { full: true }) },
    { k: 'brief', I: Newspaper, title: 'Today’s briefing', line: today && today.brief && today.brief.length ? `${today.brief.length} stories · world & tech` : 'World, tech & science', onClick: () => open(<BriefingSheet />, { full: true }) },
    { k: 'games', I: Gamepad2, title: 'Games', line: 'Sudoku, flags, quiz, Kids Corner', onClick: () => go('games') },
    { k: 'money', I: Coins, title: 'Money', line: fxLine(), onClick: () => go('more', 'money') },
    { k: 'call', I: Phone, title: 'Best time to call', line: callLine(places), onClick: () => go('more', 'call') },
  ].filter(Boolean);
  return <div className="glance">{tiles.map(x => <button key={x.k} className={'gl gl-' + x.k} onClick={x.onClick}><span className="gl-i"><x.I /></span><span className="gl-t"><b>{x.title}</b><small>{x.line}</small></span></button>)}</div>;
}
function fxLine() {
  const fx = ext.fx; if (!fx || !fx.rates) return 'Rates and converter';
  const base = fx.base.toUpperCase(), list = (Array.isArray(prefs.fx) ? prefs.fx : ['CZK', 'EUR', 'PKR', 'CAD']).filter(c => c !== base);
  const c = list[0]; const r = c && fx.rates[c.toLowerCase()];
  return r ? `1 ${base} = ${r >= 100 ? r.toFixed(0) : r.toFixed(2)} ${c}` : 'Rates and converter';
}
function callLine(places) {
  const win = callWindows(places.flatMap(p => p.members), 48)[0];
  if (!win) return 'Planner';
  const d = win.from, now = new Date();
  const when = d.toDateString() === now.toDateString() ? 'today' : d.getDate() === new Date(now.getTime() + 864e5).getDate() ? 'tomorrow' : DAYS[d.getDay()];
  return `${when} ${hm(d.getHours(), d.getMinutes())}`;
}
const relDays = d => d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`;

/* ---------------- Prayer times (all family cities) ---------------- */
function PrayerSheet({ places, myPlace }) {
  const { open } = useSheet();
  const list = [myPlace, ...places.filter(p => p !== myPlace)].filter(Boolean);
  return <div className="sheet-wide"><h2>Prayer times</h2>
    <div className="grid two">{list.map(p => <PrayerCard key={p.key} place={p} />)}</div>
    <button className="btn ghost block" style={{ marginTop: 12 }} onClick={() => open(<RamadanSheet places={places} myPlace={myPlace} />, { full: true })}>Ramadan fasting timetable</button>
  </div>;
}

/* ---------------- Ramadan timetable: any city, recalculated every year ---------------- */
const AL = 'https://api.aladhan.com/v1';
const toIso = dmyStr => dmyStr.split('-').reverse().join('-');
const clean = t => String(t || '').slice(0, 5);
async function hToG(d, m, y) { const j = await fetch(`${AL}/hToG/${d}-${m}-${y}`).then(r => r.json()); return toIso(j.data.gregorian.date); }
export async function ramadan(place, method) {
  const t = parts(place.tz).iso;
  const h = await fetch(`${AL}/gToH/${t.split('-').reverse().join('-')}`).then(r => r.json());
  const hy = +h.data.hijri.year, hm = +h.data.hijri.month.number;
  const Y = hm <= 9 ? hy : hy + 1;                         // this year's Ramadan, or next year's once it has passed
  const key = `ram_${(+place.lat).toFixed(2)}_${(+place.lon).toFixed(2)}_${method}_${Y}`;
  const c = lsGet(key, null); if (c && c.v === 2) return c;
  const [start, eid, adha] = await Promise.all([hToG('01', '09', Y), hToG('01', '10', Y), hToG('10', '12', Y)]);
  const months = []; let d = new Date(start + 'T12:00:00Z'); const end = new Date(eid + 'T12:00:00Z');
  while (d <= end) { const k = [d.getUTCFullYear(), d.getUTCMonth() + 1]; if (!months.some(x => x[0] === k[0] && x[1] === k[1])) months.push(k); d = new Date(d.getTime() + 86400000); }
  const days = [];
  for (const [yy, mm] of months) {
    const j = await fetch(`${AL}/calendar?latitude=${place.lat}&longitude=${place.lon}&method=${method}&month=${mm}&year=${yy}`).then(r => r.json());
    (j.data || []).forEach(x => { const iso = toIso(x.date.gregorian.date); if (iso >= start && iso < eid) days.push({ iso, fajr: clean(x.timings.Fajr), sunrise: clean(x.timings.Sunrise), maghrib: clean(x.timings.Maghrib) }); });
  }
  const out = { v: 2, Y, start, eid, adha, days, city: place.city, tz: place.tz };
  if (days.length) lsSet(key, out);
  return out;
}
const METHODS = [[15, 'Moonsighting Committee (UK default)'], [3, 'Muslim World League'], [2, 'ISNA (North America)'], [1, 'Karachi (Pakistan, India)'], [4, 'Umm al-Qura (Makkah)'], [8, 'Gulf region'], [5, 'Egyptian'], [13, 'Turkey']];
const mins = (a, b) => { const [h1, m1] = a.split(':').map(Number), [h2, m2] = b.split(':').map(Number); return h2 * 60 + m2 - (h1 * 60 + m1); };

export function RamadanSheet({ places, myPlace }) {
  const { close } = useSheet();
  const [place, setPlace] = useState(() => lsGet('ramPlace', null) || myPlace || places[0]);
  const [method, setMethod] = useState(() => +(lsGet('ramMethod', 0)) || (place && METHOD[String(place.cc || '').toUpperCase()]) || 3);
  const [r, setR] = useState(null); const [err, setErr] = useState('');
  const [q, setQ] = useState(''); const [found, setFound] = useState([]);
  useEffect(() => { if (!place) return; setR(null); setErr(''); ramadan(place, method).then(setR).catch(() => setErr('Could not reach the prayer-times service. Check your connection and try again.')); }, [place && place.lat, place && place.lon, method]);
  const pick = p => { setPlace(p); lsSet('ramPlace', p); setFound([]); setQ(''); const m = METHOD[String(p.cc || '').toUpperCase()]; if (m && !lsGet('ramMethod', 0)) setMethod(m); };
  const t = myToday(), toStart = r ? daysBetween(t, r.start) : 0;
  return <div className="full-page">
    <div className="fp-head"><h2>Ramadan timetable</h2><button className="x" onClick={close} aria-label="Close"><X /></button></div>
    <div className="fp-body">
      <div className="ram-loc">
        <label className="l">City</label>
        <div className="chips">{places.map(p => <button key={p.key} className={'chip' + (place && p.city === place.city ? ' on' : '')} onClick={() => pick(p)}>{p.city}</button>)}</div>
        <div className="row-in"><input className="f" placeholder="Another city or country…" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && searchCity(q).then(setFound)} /><button className="btn ghost" onClick={() => searchCity(q).then(setFound)}><Search className="ico" /></button></div>
        {found.length > 0 && <div className="list">{found.map(f => <button key={f.lat + ',' + f.lon} className="row left" onClick={() => pick({ ...f, key: f.city + f.lat })}>{f.city}<span className="muted sm"> · {[f.region, f.country].filter(Boolean).join(', ')}</span></button>)}</div>}
        <label className="l" style={{ marginTop: 10 }}>Calculation method</label>
        <select className="f" value={method} onChange={e => { setMethod(+e.target.value); lsSet('ramMethod', +e.target.value); }}>{METHODS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
      </div>
      {err && <div className="err">{err}</div>}
      {!r && !err && <p className="muted">Working out the timetable for {place ? place.city : ''}…</p>}
      {r && <>
        <div className="ram-sum">
          <div><small>Ramadan {r.Y} AH</small><b>{dmy(r.start)}</b><span>{toStart > 0 ? `starts in ${toStart} days` : 'has started'}</span></div>
          <div><small>Eid al-Fitr</small><b>{dmy(r.eid)}</b><span>{relDays(daysBetween(t, r.eid))}</span></div>
          <div><small>Eid al-Adha</small><b>{dmy(r.adha)}</b><span>{relDays(daysBetween(t, r.adha))}</span></div>
        </div>
        <table className="tbl ram"><thead><tr><th>Day</th><th>Date</th><th>Suhoor ends</th><th>Iftar</th><th>Fast</th></tr></thead>
          <tbody>{r.days.map((d, k) => { const f = mins(d.fajr, d.maghrib); return <tr key={d.iso} className={d.iso === t ? 'nx' : ''}><td>{k + 1}</td><td>{dmy(d.iso)}</td><td>{hhmm(d.fajr)}</td><td>{hhmm(d.maghrib)}</td><td>{Math.floor(f / 60)}h {String(f % 60).padStart(2, '0')}m</td></tr>; })}</tbody></table>
        <p className="muted sm">Times for {r.city}. Suhoor ends at Fajr; iftar is at Maghrib. These are calculated times — follow your local mosque, which may differ by a few minutes. Ramadan and Eid can start a day earlier or later depending on the moon sighting. The timetable recalculates itself each year.</p>
      </>}
    </div>
  </div>;
}

/* ---------------- Holidays & events ---------------- */
let holMem = null;
function useHolidays() {
  const { members } = useStore();
  const ccs = useMemo(() => holCountries(members), [members, prefs.holCC]);
  const [d, setD] = useState(() => holMem && holMem.key === ccs.join() ? holMem : lsGet('hol_' + ccs.join(), { items: [] }));
  useEffect(() => {
    if (d && d.at && Date.now() - d.at < 12 * 3600000 && d.key === ccs.join()) return;
    api('/api/holidays?cc=' + ccs.join(',')).then(x => { const v = { ...x, key: ccs.join(), at: Date.now() }; holMem = v; lsSet('hol_' + ccs.join(), v); setD(v); }).catch(() => {});
  }, [ccs.join()]);
  return d || { items: [] };
}
export function holCountries(members) {
  if (Array.isArray(prefs.holCC) && prefs.holCC.length) return prefs.holCC;
  const fam = [...new Set(members.map(m => String(m.cc || '').toUpperCase()).filter(c => /^[A-Z]{2}$/.test(c)))];
  return fam.length ? fam.slice(0, 10) : ['GB'];
}
const SUBDIV = { 'GB-SCT': 'Scotland', 'GB-ENG': 'England', 'GB-WLS': 'Wales', 'GB-NIR': 'Northern Ireland', 'CA-ON': 'Ontario' };

function HolidaySheet({ places }) {
  const { members, events } = useStore(); const { close } = useSheet();
  const [, force] = useState(0);
  const hol = useHolidays(); const t = myToday();
  const [show, setShow] = useState(() => lsGet('holShow', { public: true, islamic: true, family: true }));
  const [adding, setAdding] = useState(false);
  const ccs = holCountries(members);
  const setCC = list => { savePrefs({ holCC: list }); force(x => x + 1); };
  const fam = [
    ...members.map(nextBirthday).filter(b => b && b.days <= 366).map(b => ({ date: b.iso, name: `${first(b.m.name)}’s birthday${b.age ? ' (' + b.age + ')' : ''}`, kind: 'family' })),
    ...events.filter(e => (e.end || e.start) >= t).map(e => ({ date: e.start, name: e.title, kind: 'family' })),
  ];
  // the same holiday in several countries becomes one row with several flags
  const merged = {};
  (hol.items || []).forEach(h => {
    if (h.kind === 'public' && !h.global && !(h.counties || []).some(c => SUBDIV[c])) return;
    const k = h.date + '|' + h.name;
    const where = h.kind === 'public' ? (h.global ? h.cc : (h.counties || []).filter(c => SUBDIV[c]).map(c => c).join(',')) : '';
    if (!merged[k]) merged[k] = { ...h, where: where ? [where] : [] }; else if (where) merged[k].where.push(where);
  });
  const all = [...Object.values(merged), ...fam].filter(h => show[h.kind]).filter(h => h.date >= t).sort((a, b) => a.date < b.date ? -1 : 1);
  const byMonth = {}; all.forEach(h => { const m = h.date.slice(0, 7); (byMonth[m] = byMonth[m] || []).push(h); });
  const label = w => w.split(',').map(c => SUBDIV[c] ? SUBDIV[c] : flagOf(c)).join(' ');
  return <div className="full-page">
    <div className="fp-head"><h2>Holidays & events</h2><button className="x" onClick={close} aria-label="Close"><X /></button></div>
    <div className="fp-body">
      <div className="chips">{[['public', 'Public holidays'], ['islamic', 'Islamic dates'], ['family', 'Family']].map(([k, n]) => <button key={k} className={'chip' + (show[k] ? ' on' : '')} onClick={() => { const v = { ...show, [k]: !show[k] }; setShow(v); lsSet('holShow', v); }}>{n}</button>)}</div>
      <div className="chips" style={{ marginTop: 8 }}>{ccs.map(c => <span key={c} className="chip on">{flagOf(c)} {countryName(c)}<button aria-label={'Remove ' + countryName(c)} onClick={() => setCC(ccs.filter(x => x !== c))}><X className="ico" /></button></span>)}
        <button className="chip" onClick={() => setAdding(!adding)}><Plus className="ico" /> Country</button></div>
      {adding && <select className="f" style={{ marginTop: 8 }} value="" onChange={e => { if (e.target.value) setCC([...ccs, e.target.value]); setAdding(false); }}><option value="">Add a country…</option>{['GB', 'CA', 'US', 'PK', 'SA', 'AE', 'CZ', 'FR', 'DE', 'ES', 'IT', 'NL', 'IE', 'TR', 'EG', 'MA', 'ZA', 'NG', 'KE', 'IN', 'AU', 'NZ', 'BR', 'MX', 'AR', 'JP'].filter(c => !ccs.includes(c)).map(c => <option key={c} value={c}>{countryName(c)}</option>)}</select>}
      {!hol.at && <p className="muted">Loading…</p>}
      {Object.entries(byMonth).map(([m, list]) => <div key={m} className="hol-m"><h3>{MONTHS[+m.slice(5) - 1]} {m.slice(0, 4)}</h3>
        {list.map((h, k) => <div key={k} className={'hol-r k-' + h.kind}><span className="hol-d"><b>{h.date.slice(8)}</b><small>{relDays(daysBetween(t, h.date))}</small></span><span className="grow"><b>{h.name}</b>{h.where && h.where.length > 0 && <small> {label(h.where.join(','))}</small>}{h.types && h.types.includes('Observance') && <small className="muted"> · observance</small>}</span></div>)}
      </div>)}
      <p className="muted sm">Public holidays come from Nager.Date, which covers about 120 countries (not yet Pakistan, Saudi Arabia or the UAE). Islamic dates are calculated by AlAdhan and can move a day with the moon sighting. Everything updates itself each year.</p>
    </div>
  </div>;
}

/* ---------------- Today's briefing (AI) ---------------- */
function BriefingSheet() {
  const { today, err } = useToday(); const { close } = useSheet(); const toast = useToast(); const { family, me } = useStore();
  const [busy, setBusy] = useState(false); const [topic, setTopic] = useState('All');
  const admin = family && me && (family.admins || []).includes(me.uid);
  const items = (today && today.brief) || [];
  const topics = ['All', ...new Set(items.map(x => x.topic))];
  const refresh = async () => { setBusy(true); try { await refreshToday(); toast('Updated'); } catch (e) { toast(e.message || 'Could not update'); } setBusy(false); };
  return <div className="full-page">
    <div className="fp-head"><h2>Today’s briefing</h2><button className="x" onClick={close} aria-label="Close"><X /></button></div>
    <div className="fp-body">
      {!today && <p className="muted">{err || 'Loading…'}</p>}
      {today && today.ai === false && <div className="tip"><Sparkles className="ico" /><div className="grow"><b>AI summaries are not switched on yet</b><div className="sm">Below are today’s headlines. Once the Claude API key is added in Cloudflare, this page gets written summaries, a children’s edition and daily quizzes.</div></div></div>}
      {today && today.error && <div className="err">The AI could not write today’s edition ({today.error}). Showing headlines.</div>}
      {items.length > 0 && <div className="seg wrap">{topics.map(x => <button key={x} className={topic === x ? 'on' : ''} onClick={() => setTopic(x)}>{x}</button>)}</div>}
      <div className="brief">{items.filter(x => topic === 'All' || x.topic === topic).map((x, k) => <article key={k} className="brief-i"><span className="pill">{x.topic}</span><h3>{x.title}</h3><p>{x.summary}</p>{x.link && <a className="lk sm" href={x.link} target="_blank" rel="noopener">{x.source || 'Read more'} <ExternalLink className="ico" /></a>}</article>)}</div>
      {today && !items.length && (today.headlines || []).length > 0 && <div className="list">{today.headlines.map((h, k) => <a key={k} className="row left" href={h.link} target="_blank" rel="noopener"><span className="pill">{h.topic}</span><span className="grow">{h.title}<span className="muted sm"> · {h.source}</span></span></a>)}</div>}
      {items.length > 0 && <p className="muted sm"><Sparkles className="ico" /> Summarised by AI from this morning’s headlines ({today.date ? dmy(today.date) : ''}). Tap a source to read the full story.</p>}
      {admin && <button className="btn ghost sm" disabled={busy} onClick={refresh}><RefreshCw className="ico" /> {busy ? 'Writing a fresh edition…' : 'Refresh now (admins)'}</button>}
    </div>
  </div>;
}
