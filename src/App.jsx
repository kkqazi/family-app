import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from './store.jsx';
import { Avatar, WorldStrip, useExt, useSheet } from './ui.jsx';
import WeatherSheet from './screens/Weather.jsx';
import Auth from './screens/Auth.jsx';
import Join from './screens/Join.jsx';
import { Home, Family, Plans, Photos, Wall } from './screens/Main.jsx';
import More from './screens/More.jsx';
import { placesOf, DAYS, dmy, isoOf, first, prefs, baseCurrency, isStandalone } from './util.js';
import { loadWeather, loadPrayer, loadFx, prayerFor } from './ext.js';
import { apiJSON } from './api.js';

const TABS = [['home', '🏠', 'Home'], ['family', '👨‍👩‍👧', 'Family'], ['plans', '📅', 'Plans'], ['photos', '📸', 'Photos'], ['wall', '💬', 'Wall'], ['more', '✨', 'More']];

export default function App() {
  const s = useStore();
  if (s.user === undefined) return <div className="center"><div className="spin" /></div>;
  if (!s.user) return <Auth />;
  if (!s.access || !s.access.memberId) return <Join />;
  return <Shell />;
}

function deviceName() {
  const ua = navigator.userAgent;
  const kind = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows PC' : 'Computer';
  return kind + (isStandalone() ? ' · app' : ' · browser');
}

function Shell() {
  useExt();
  const { me, members, events, family, actions, access } = useStore(); const { open } = useSheet();
  const [tab, setTab] = useState('home'); const [sub, setSub] = useState(''); const [plansView, setPlansView] = useState('events');
  const [, force] = useState(0); const refresh = () => force(x => x + 1);
  const places = useMemo(() => placesOf(members), [members]);
  const placeKey = places.map(p => p.key).join(';');

  useEffect(() => { loadWeather(places); if (prefs.prayer) loadPrayer(places); }, [placeKey, prefs.prayer]);
  useEffect(() => { loadFx(baseCurrency(me)); }, [me && me.cc, prefs.base]);
  // keep the server's copy of birthdays + plans fresh for the 07:00 digest notification
  const stateSig = JSON.stringify([members.map(m => [m.name, m.birthday, m.tz, m.city]), events.map(e => [e.title, e.start])]);
  useEffect(() => {
    if (!members.length) return;
    const t = setTimeout(() => {
      if (localStorage.getItem('fam_stateSig') === stateSig) return;
      apiJSON('/api/state', { members: members.map(m => ({ name: m.name, birthday: m.birthday, tz: m.tz, city: m.city })), events: events.map(e => ({ title: e.title, start: e.start })) })
        .then(() => localStorage.setItem('fam_stateSig', stateSig)).catch(() => {});
    }, 4000);
    return () => clearTimeout(t);
  }, [stateSig]);
  useEffect(() => {
    const t = setInterval(() => { loadWeather(places); if (prefs.prayer) loadPrayer(places); loadFx(baseCurrency(me)); }, 15 * 60000);
    const v = () => { if (!document.hidden) { loadWeather(places); refresh(); } };
    document.addEventListener('visibilitychange', v);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); };
  }, [placeKey]);

  // activity log: record each time the app is opened (at most once every 15 minutes per device)
  useEffect(() => {
    if (!me) return;
    const log = () => {
      if (document.hidden) return;
      const k = 'fam_lastVisit_' + me.id, last = +localStorage.getItem(k) || 0;
      if (Date.now() - last < 15 * 60000) return;
      localStorage.setItem(k, String(Date.now()));
      actions.logVisit(deviceName()).catch(() => localStorage.removeItem(k));
      if (access && access.locOn) actions.refreshLocation(access.locPrec || 'city').catch(() => {});
    };
    log(); document.addEventListener('visibilitychange', log);
    return () => document.removeEventListener('visibilitychange', log);
  }, [me && me.id, access && access.locOn]);
  // other screens can jump here, e.g. a holiday row opens its trip planner
  useEffect(() => {
    const h = e => go(e.detail.tab, e.detail.view);
    window.addEventListener('fam:go', h); return () => window.removeEventListener('fam:go', h);
  }, []);

  const go = (t, x) => { setTab(t); if (t === 'more') setSub(x || ''); if (t === 'plans' && x) setPlansView(x); window.scrollTo(0, 0); };
  const d = new Date();
  const myPlace = me && places.find(p => p.tz === me.tz && p.city === me.city);
  const hj = prefs.prayer && myPlace && prayerFor(myPlace);

  return <>
    <header className="top">
      <div className="wrap">
        <div className="hd">
          <div className="hdl"><div className="fam">{(family && family.name) || 'Our Family'}</div><div className="sub">{DAYS[d.getDay()]} {dmy(isoOf(d))}{hj && hj.hijri ? ' · ' + hj.hijri.d + ' ' + hj.hijri.m + ' ' + hj.hijri.y : ''}</div></div>
          <button className="me" onClick={() => go('more', 'settings')}><Avatar m={me} size={30} ring />{me ? first(me.name) : ''}</button>
        </div>
        <WorldStrip places={places} onOpen={p => open(<WeatherSheet place={p} />)} />
      </div>
    </header>
    <main><div className="wrap">
      {tab === 'home' && <Home places={places} go={go} />}
      {tab === 'family' && <Family places={places} />}
      {tab === 'plans' && <Plans view={plansView} setView={setPlansView} />}
      {tab === 'photos' && <Photos />}
      {tab === 'wall' && <Wall />}
      {tab === 'more' && <More sub={sub} setSub={setSub} places={places} refresh={refresh} />}
    </div></main>
    <nav className="bn">{TABS.map(t => <button key={t[0]} className={tab === t[0] ? 'on' : ''} onClick={() => go(t[0])}><span className="i">{t[1]}</span>{t[2]}</button>)}</nav>
  </>;
}
