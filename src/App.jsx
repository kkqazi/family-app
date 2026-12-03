import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from './store.jsx';
import { Avatar, WorldStrip, useExt, useSheet } from './ui.jsx';
import WeatherSheet from './screens/Weather.jsx';
import { House, ListChecks, CalendarDays, Images, MessageCircle, LayoutGrid, Gamepad2 } from 'lucide-react';
import Todo from './screens/Todo.jsx';
import Hub from './screens/Hub.jsx';
import Kids from './kids/Kids.jsx';
import Games from './screens/Games.jsx';
import Auth from './screens/Auth.jsx';
import Join from './screens/Join.jsx';
import { Home, Family, Plans, Photos, Wall } from './screens/Main.jsx';
import More from './screens/More.jsx';
import { placesOf, DAYS, dmy, isoOf, first, prefs, baseCurrency, isStandalone } from './util.js';
import { loadWeather, loadPrayer, loadFx, prayerFor } from './ext.js';
import { apiJSON } from './api.js';

const TABS = [['home', House, 'Home'], ['todo', ListChecks, 'To-do'], ['plans', CalendarDays, 'Plans'], ['photos', Images, 'Photos'], ['games', Gamepad2, 'Games'], ['wall', MessageCircle, 'Wall'], ['more', LayoutGrid, 'More']];
// links shared into the app (Android share sheet) or opened from a notification
const START = (() => {
  const q = new URLSearchParams(location.search);
  // invite links carry the family code (?join=) and where to land afterwards (?go=bday:<id>); kept until used
  try { if (q.get('join')) localStorage.setItem('fam_join', q.get('join').toUpperCase().slice(0, 20)); if (q.get('go')) localStorage.setItem('fam_go', q.get('go').slice(0, 60)); } catch (e) { /* private mode */ }
  const share = (q.get('url') || q.get('text')) ? { title: q.get('title') || '', text: q.get('text') || '', url: q.get('url') || '' } : null;
  const tab = share ? 'todo' : (q.get('tab') || '');
  if (location.search) history.replaceState(null, '', '/');
  return { share, tab };
})();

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
  const { me, members, events, family, actions, access, todos, photos } = useStore(); const { open } = useSheet();
  const [tab, setTab] = useState(TABS.some(t => t[0] === START.tab) ? START.tab : 'home'); const [share, setShare] = useState(START.share);
  const [hub, setHub] = useState(localStorage.getItem('fam_hub') === '1');
  const [kids, setKids] = useState(localStorage.getItem('fam_kids') === '1');
  const setKidsMode = on => { localStorage.setItem('fam_kids', on ? '1' : '0'); if (!on) { localStorage.removeItem('fam_kid'); localStorage.removeItem('fam_kid_limit'); } else localStorage.setItem('fam_kid_start', String(Date.now())); setKids(on); window.scrollTo(0, 0); };
  useEffect(() => { const h = () => setKidsMode(true); window.addEventListener('fam:kids', h); return () => window.removeEventListener('fam:kids', h); }, []);
  const setHubMode = on => { localStorage.setItem('fam_hub', on ? '1' : '0'); setHub(on); window.scrollTo(0, 0); if (on && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); }; const [sub, setSub] = useState(''); const [plansView, setPlansView] = useState('events');
  const [, force] = useState(0); const refresh = () => force(x => x + 1);
  const places = useMemo(() => placesOf(members), [members]);
  const placeKey = places.map(p => p.key).join(';');

  useEffect(() => { loadWeather(places); if (prefs.prayer) loadPrayer(places); }, [placeKey, prefs.prayer]);
  useEffect(() => { loadFx(baseCurrency(me)); }, [me && me.cc, prefs.base]);
  // keep the server's copy of birthdays + plans fresh for the 07:00 digest notification
  const openTodos = todos.filter(t => !t.done && t.due).map(t => ({ title: t.title, due: t.due, assignee: t.assignee || '', who: (members.find(m => m.id === t.assignee) || {}).name ? first(members.find(m => m.id === t.assignee).name) : '' }));
  const thisYear = new Date().getFullYear() + '';
  const memories = photos.reduce((a, p) => { if (p.takenAt && p.takenAt.slice(0, 4) < thisYear) { const k = p.takenAt.slice(5); a[k] = (a[k] || 0) + 1; } return a; }, {});
  const stateSig = JSON.stringify([members.map(m => [m.id, m.name, m.birthday, m.tz, m.city]), events.map(e => [e.title, e.start]), openTodos, memories]);
  useEffect(() => {
    if (!members.length) return;
    const t = setTimeout(() => {
      if (localStorage.getItem('fam_stateSig') === stateSig) return;
      apiJSON('/api/state', { members: members.map(m => ({ id: m.id, name: m.name, birthday: m.birthday, tz: m.tz, city: m.city })), events: events.map(e => ({ title: e.title, start: e.start })), todos: openTodos, memories })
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
  // invite / notification links: ?go=bday:<id> opens that person's birthday page
  useEffect(() => {
    if (!me) return;
    let g = ''; try { g = localStorage.getItem('fam_go') || ''; localStorage.removeItem('fam_go'); } catch (e) { /* */ }
    if (/^bday:[\w-]+$/.test(g)) setTimeout(() => go('plans', g), 300);
  }, [me && me.id]);
  // other screens can jump here, e.g. a holiday row opens its trip planner
  useEffect(() => {
    const h = e => go(e.detail.tab, e.detail.view);
    window.addEventListener('fam:go', h);
    const sw = e => { const d = e.data || {}; if (d.go && /^bday:[\w-]+$/.test(d.go)) go('plans', d.go); else if (d.tab) go(d.tab); };
    if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', sw);
    return () => { window.removeEventListener('fam:go', h); if (navigator.serviceWorker) navigator.serviceWorker.removeEventListener('message', sw); };
  }, []);

  const go = (t, x) => { setTab(t); if (t === 'more') setSub(x || ''); if (t === 'plans' && x) setPlansView(x); window.scrollTo(0, 0); };
  const d = new Date();
  const myPlace = me && places.find(p => p.tz === me.tz && p.city === me.city);
  const hj = prefs.prayer && myPlace && prayerFor(myPlace);

  if (kids) return <Kids onExit={() => setKidsMode(false)} />;
  if (hub) return <Hub places={places} onExit={() => setHubMode(false)} />;
  return <>
    <header className="top">
      <div className="wrap">
        <div className="hd">
          <div className="hdl"><div className="fam">{(family && family.name) || 'Our Family'}</div><div className="sub">{DAYS[d.getDay()]} {dmy(isoOf(d))}{hj && hj.hijri ? ' · ' + hj.hijri.d + ' ' + hj.hijri.m + ' ' + hj.hijri.y : ''}</div></div>
          <button className="me" onClick={() => go('more', 'settings')} aria-label="Your settings">{me ? first(me.name) : ''}<Avatar m={me} size={30} /></button>
        </div>
        <WorldStrip places={places} onOpen={p => open(<WeatherSheet place={p} />)} />
      </div>
    </header>
    <main><div className="wrap">
      {tab === 'home' && <Home places={places} go={go} />}
      {tab === 'todo' && <Todo share={share} clearShare={() => setShare(null)} />}
      {tab === 'plans' && <Plans view={plansView} setView={setPlansView} />}
      {tab === 'photos' && <Photos />}
      {tab === 'wall' && <Wall />}
      {tab === 'games' && <Games />}
      {tab === 'more' && <More sub={sub} setSub={setSub} places={places} refresh={refresh} onHub={() => setHubMode(true)} family={<Family places={places} />} />}
    </div></main>
    <nav className="bn"><div className="brand"><img src="/icon-192.png" alt="" />Family</div>{TABS.map(t => <button key={t[0]} className={tab === t[0] ? 'on' : ''} onClick={() => tab === t[0] && t[0] === 'plans' && plansView.startsWith('trip:') ? go('plans', 'events') : go(t[0])}><span className="i">{React.createElement(t[1], { className: 'ico', 'aria-hidden': true })}</span>{t[2]}</button>)}</nav>
  </>;
}
