import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { Avatar, WorldStrip, Empty, useTick, useExt, useSheet } from '../ui.jsx';
import WeatherSheet from './Weather.jsx';
import { TodoRow, TodoForm } from './Todo.jsx';
import { DAYS, MONTHS, dmy, isoOf, first, myToday, nextBirthday, tsMs, temp, prefs, parts, hhmm, daysBetween, EVENT_TYPES } from '../util.js';
import { wxFor, wxIcon, WX, prayerFor } from '../ext.js';

/* Always-on tablet view: big clock, weather, world clocks, family to-dos, photo slideshow, what's coming up.
 * Keeps the screen awake where the browser allows it and dims itself at night. */
const NIGHT_FROM = 23, NIGHT_TO = 6;
const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export default function Hub({ places, onExit }) {
  useTick(15000); useExt();
  const { me, members, events, photos, todos } = useStore(); const { open } = useSheet();
  const [awakeLock, setAwakeLock] = useState('');
  const [wakeUntil, setWakeUntil] = useState(0);
  const [slide, setSlide] = useState(0);

  // keep the screen on (Safari 16.4+, Chrome); re-ask whenever the page comes back
  useEffect(() => {
    let lock = null, dead = false;
    const ask = async () => {
      if (!('wakeLock' in navigator) || document.hidden) { if (!('wakeLock' in navigator)) setAwakeLock('no'); return; }
      try { lock = await navigator.wakeLock.request('screen'); setAwakeLock('yes'); lock.addEventListener('release', () => !dead && setAwakeLock('')); } catch (e) { setAwakeLock('no'); }
    };
    ask(); const v = () => !document.hidden && ask();
    document.addEventListener('visibilitychange', v);
    // reload once a night to pick up app updates and stay fresh
    const t = setInterval(() => { const d = new Date(); if (d.getHours() === 3 && d.getMinutes() < 1) location.reload(); }, 60000);
    return () => { dead = true; document.removeEventListener('visibilitychange', v); clearInterval(t); try { lock && lock.release(); } catch (e) { /* */ } };
  }, []);

  const pics = useMemo(() => photos.slice().sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt)).slice(0, 60), [photos.length]);
  useEffect(() => { if (pics.length < 2) return; const t = setInterval(() => setSlide(x => (x + 1) % pics.length), 12000); return () => clearInterval(t); }, [pics.length]);

  const now = new Date(), h = now.getHours();
  const night = (h >= NIGHT_FROM || h < NIGHT_TO) && Date.now() > wakeUntil;
  const myPlace = (me && places.find(p => p.tz === me.tz && p.city === me.city)) || places[0];
  const w = myPlace && wxFor(myPlace), pr = myPlace && prefs.prayer && prayerFor(myPlace);
  const t0 = myToday();
  const bds = members.map(nextBirthday).filter(Boolean).sort((a, b) => a.days - b.days).slice(0, 4);
  const up = events.filter(e => (e.end || e.start) >= t0).sort((a, b) => a.start < b.start ? -1 : 1).slice(0, 4);
  const open_ = todos.filter(t => !t.done).sort((a, b) => (a.due || '9999') < (b.due || '9999') ? -1 : 1);
  let nextPr = null;
  if (pr) { const p = parts(myPlace.tz), nowM = p.h * 60 + p.mi; nextPr = PRAYERS.find(n => { const x = pr.t[n].slice(0, 5).split(':'); return +x[0] * 60 + +x[1] > nowM; }) || 'Fajr'; }
  const pic = pics[slide % (pics.length || 1)];
  const hh = String(h).padStart(2, '0'), mm = String(now.getMinutes()).padStart(2, '0');

  return <div className="hub">
    <div className="hub-top">
      <div className="hub-clock">{prefs.h24 ? hh : ((h % 12) || 12)}<span className="blink">:</span>{mm}</div>
      <div className="hub-date"><b>{DAYS[now.getDay()]}</b><div>{dmy(isoOf(now))}</div>{pr && pr.hijri && <div className="sm">{pr.hijri.d} {pr.hijri.m} {pr.hijri.y}</div>}</div>
      {w && <button className="hub-wx" onClick={() => open(<WeatherSheet place={myPlace} />)}><span className="e">{wxIcon(w.code, w.day)}</span><span><b>{temp(w.t)}</b><small>{(WX[w.code] || ['', ''])[1]} · {myPlace.city}</small>{w.daily && w.daily[0] ? <small>↑{temp(w.daily[0].hi)} ↓{temp(w.daily[0].lo)}</small> : null}</span></button>}
      <button className="hub-exit" onClick={onExit} title="Leave tablet mode">✕</button>
    </div>
    <WorldStrip places={places} onOpen={p => open(<WeatherSheet place={p} />)} />
    <div className="hub-grid">
      <section className="hub-card">
        <div className="ch"><h3>✅ To-do{open_.length ? ' · ' + open_.length : ''}</h3><button className="btn sm" onClick={() => open(<TodoForm />)}>+ Add</button></div>
        <div className="hub-scroll">{open_.slice(0, 12).map(t => <TodoRow key={t.id} t={t} big />)}{!open_.length && <Empty>All done 🎉</Empty>}</div>
      </section>
      <section className="hub-card hub-photo">
        {pic ? <><img key={pic.id} src={pic.url} alt="" />{pic.caption && <div className="cap">{pic.caption}</div>}</> : <Empty>Family photos will play here 📸</Empty>}
      </section>
      <section className="hub-card">
        {nextPr && <div className="hub-pr">🕌 Next: <b>{nextPr} {hhmm(pr.t[nextPr])}</b><div className="sm muted">{PRAYERS.map(n => n + ' ' + hhmm(pr.t[n])).join(' · ')}</div></div>}
        <h3>🎂 Birthdays</h3>
        {bds.map(b => <div className="row" key={b.m.id}><Avatar m={b.m} size={34} /><div className="grow"><div className="nm">{first(b.m.name)}</div><div className="ds">{dmy(b.iso).slice(0, 5)}</div></div><span className={'pill' + (b.days === 0 ? ' hot' : '')}>{b.days === 0 ? 'Today 🎉' : b.days === 1 ? 'Tomorrow' : b.days + ' days'}</span></div>)}
        <h3 style={{ marginTop: 12 }}>📅 Coming up</h3>
        {up.map(e => { const d = daysBetween(t0, e.start); return <div className="row" key={e.id}><span className="av ic" style={{ width: 34, height: 34 }}>{(EVENT_TYPES[e.type] || EVENT_TYPES.other)[0]}</span><div className="grow"><div className="nm">{e.title}</div><div className="ds">{dmy(e.start)}</div></div><span className="pill">{d <= 0 ? 'Now' : d === 1 ? 'Tomorrow' : d + ' days'}</span></div>; })}
        {!up.length && <div className="sm muted">Nothing planned yet</div>}
      </section>
    </div>
    {awakeLock === 'no' && <div className="hub-note">Screen may sleep: on iPad set Settings → Display & Brightness → Auto-Lock → Never.</div>}
    {night && <button className="hub-night" onClick={() => setWakeUntil(Date.now() + 2 * 60000)}><div className="hub-clock">{hh}:{mm}</div><div className="sm">Tap to wake</div></button>}
  </div>;
}
