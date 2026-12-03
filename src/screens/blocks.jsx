import React, { useState } from 'react';
import { useStore } from '../store.jsx';
import { Avatar, Card, Empty, useSheet, useToast, useExt } from '../ui.jsx';
import { EventForm } from './forms.jsx';
import { isTrip, openTrip } from './Trip.jsx';
import { dmy, flag, first, myToday, daysBetween, EVENT_TYPES, timeIn, dayShift, relDay, MY_TZ, ago, tsMs, REACTIONS, parts, hhmm, CURRENCIES, prefs } from '../util.js';
import { prayerFor, ext, convert } from '../ext.js';

export function BirthdayRow({ b }) {
  const { wishes } = useStore();
  const n = wishes.filter(w => w.for === b.m.id && w.day === b.iso).length;
  const lbl = b.days === 0 ? <span className="pill hot">Today 🎉</span> : b.days === 1 ? <span className="pill gold">Tomorrow</span> : <span className="pill">{b.days} days</span>;
  return <button className="row btnrow" onClick={() => window.dispatchEvent(new CustomEvent('fam:go', { detail: { tab: 'plans', view: 'bday:' + b.m.id } }))}><Avatar m={b.m} /><div className="grow"><div className="nm">{b.m.name}</div><div className="ds">{dmy(b.iso).slice(0, 5)}{b.age ? ' · turns ' + b.age : ''} · {flag(b.m)} {b.m.city}{n ? ' · 🎁 ' + n : ''}</div></div>{lbl}</button>;
}

export function EventRow({ e }) {
  const { members, tripItems } = useStore(); const { open } = useSheet();
  const trip = isTrip(e), n = trip ? tripItems.filter(x => x.trip === e.id && x.kind === 'place').length : 0;
  const t = myToday(), d = daysBetween(t, e.start), on = e.start <= t, ic = (EVENT_TYPES[e.type] || EVENT_TYPES.other)[0];
  const who = (e.who || []).map(id => members.find(m => m.id === id)).filter(Boolean).map(m => first(m.name)).join(', ');
  return <button className="row btnrow" onClick={() => trip ? openTrip(e.id) : open(<EventForm event={e} />)}>
    <span className="av ic">{ic}</span>
    <div className="grow"><div className="nm">{e.title}</div><div className="ds">{dmy(e.start)}{e.end && e.end !== e.start ? ' → ' + dmy(e.end) : ''}{e.place ? ' · ' + e.place : ''}{who ? ' · ' + who : ''}</div>{trip && <div className="ds" style={{ color: 'var(--teal2)', fontWeight: 800 }}>🗺 {n ? n + (n === 1 ? ' place' : ' places') + ' · open planner' : 'Plan places & days'} ›</div>}</div>
    {on ? <span className="pill hot">Now</span> : <span className="pill">{d === 1 ? 'Tomorrow' : d + ' days'}</span>}
  </button>;
}

export function Slot({ w, places }) {
  const lines = places.filter(p => w.tzs.includes(p.tz));
  return <div className="slot">
    <b>{relDay(w.from)} {timeIn(MY_TZ, w.from)}–{timeIn(MY_TZ, w.to)}</b> <span className="sm muted">your time</span>
    <div className="ts">{lines.map(p => { const s = dayShift(p.tz, w.from); return <div key={p.key}>{flag(p)} {p.city} {timeIn(p.tz, w.from)}–{timeIn(p.tz, w.to)}{s ? ' (' + s + ')' : ''}</div>; })}</div>
  </div>;
}

export function Post({ p }) {
  const { members, me, isAdmin, actions } = useStore(); const toast = useToast(); const [conf, setConf] = useState(false);
  const a = members.find(m => m.id === p.by) || { name: 'Family' }, r = p.reactions || {};
  const mine = me && p.by === me.id;
  return <div className="post">
    <div className="hdr"><Avatar m={a} size={36} /><div className="grow"><div className="nm">{a.name}</div><div className="sm muted">{ago(tsMs(p.createdAt) || Date.now())}{a.city ? ' · ' + flag(a) + ' ' + a.city : ''}</div></div>
      {(mine || isAdmin) && <button className="sm muted" onClick={async () => { if (!conf) return setConf(true); await actions.deletePost(p.id); }}>{conf ? 'Tap to delete' : '⋯'}</button>}</div>
    <div className="tx">{p.text}</div>
    <div className="reacts">{REACTIONS.map(e => { const l = r[e] || []; return <button key={e} className={'re' + (me && l.includes(me.id) ? ' on' : '')} onClick={() => actions.react(p, e).catch(() => toast('Could not react — check connection'))}>{e}{l.length ? ' ' + l.length : ''}</button>; })}</div>
  </div>;
}

const PRAYERS = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
export function PrayerCard({ place, compact, onMore }) {
  useExt();
  if (!place) return null;
  const c = prayerFor(place);
  const card = (body) => <Card title={'🕌 Prayer times · ' + place.city} action={compact ? 'All cities' : null} onAction={onMore}>{body}</Card>;
  if (!c) return card(<Empty>Loading…</Empty>);
  const now = parts(place.tz), nowM = now.h * 60 + now.mi;
  let next = PRAYERS.find(n => { if (n === 'Sunrise') return false; const t = c.t[n].slice(0, 5).split(':'); return (+t[0]) * 60 + (+t[1]) > nowM; }) || 'Fajr';
  const ev = ext.hijri && ext.hijri.list;
  return card(<>
    {compact ? <><div className="muted sm">Next prayer</div><div className="big">{next} {hhmm(c.t[next])}</div>
      <div className="sm muted" style={{ marginTop: 4 }}>{PRAYERS.filter(n => n !== 'Sunrise').map(n => n + ' ' + hhmm(c.t[n])).join(' · ')}</div></>
      : <table className="tbl"><tbody>{PRAYERS.map(n => <tr key={n} className={n === next ? 'nx' : ''}><td>{n}</td><td>{hhmm(c.t[n])}</td></tr>)}</tbody></table>}
    {c.hijri && <div className="sm muted" style={{ marginTop: 8 }}>{c.hijri.d} {c.hijri.m} {c.hijri.y}</div>}
    {ev && ev.length > 0 && <div className="chips" style={{ marginTop: 8 }}>{ev.map(e => { const d = daysBetween(myToday(), e.iso); return <span key={e.n} className="chip">{e.n === 'Ramadan' ? '🌙' : '🎉'} {e.n} · {d > 0 ? d + ' days' : 'now'}</span>; })}</div>}
    {!compact && <div className="sm muted" style={{ marginTop: 8 }}>Calculated times — your local mosque may differ by a few minutes. Ramadan and Eid dates can move a day or two with moon sighting.</div>}
  </>);
}

export function MoneyCard({ base, onMore }) {
  useExt();
  const fx = ext.fx;
  if (!fx || fx.base !== base.toLowerCase()) return <Card title="💱 Money" action="Convert" onAction={onMore}><Empty>Loading rates…</Empty></Card>;
  const fmt = r => r >= 100 ? r.toFixed(1) : r.toFixed(r >= 10 ? 2 : 3);
  return <Card title="💱 Money" action={onMore ? 'Convert' : null} onAction={onMore}>
    <table className="tbl"><tbody><tr><th>1 {base} =</th><th /></tr>{CURRENCIES.filter(c => c !== base).map(c => { const r = convert(1, base, c); return <tr key={c}><td>{c}</td><td><b>{r ? fmt(r) : '–'}</b></td></tr>; })}</tbody></table>
    <div className="sm muted" style={{ marginTop: 6 }}>Daily reference rates ({dmy(fx.date)}) — not what a transfer service will give you.</div>
  </Card>;
}
export { prefs };
