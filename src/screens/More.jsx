import React, { useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../fb.js';
import { api } from '../api.js';
import { useStore } from '../store.jsx';
import { Avatar, Card, Empty, useExt, useToast, useSheet } from '../ui.jsx';
import { Slot, PrayerCard } from './blocks.jsx';
import { MoneyCard, CurrencyPicker, CheatSheet, useCurrencyPrefs, FX_POPULAR, curFlag, money } from '../money.jsx';
import { PicEditor } from './forms.jsx';
import { Users, Monitor, Newspaper, Lightbulb, Phone, Coins, MoonStar, Settings as SettingsIcon, ChevronRight, Sparkles } from 'lucide-react';
import { InviteButton } from './Invite.jsx';
import { mapLink } from '../location.js';
import { first, flag, ago, callWindows, prefs, savePrefs, baseCurrency, CURRENCIES, IDEA_CATS, tsMs, isStandalone, isIOS, lsGet, lsSet } from '../util.js';
import { ext, loadNews, convert, loadFx } from '../ext.js';

const TILES = [['kids', Sparkles, 'Kids Corner', 'Planets, dinosaurs, Sudoku and more — locked for children'], ['family', Users, 'Family', 'Everyone by city, invites'], ['hub', Monitor, 'Tablet mode', 'Always-on screen for the kitchen'], ['news', Newspaper, 'News', 'Headlines near each family city'], ['ideas', Lightbulb, 'Ideas', 'Gifts, trips and reunions to vote on'], ['call', Phone, 'Call planner', 'When everyone is awake'],
  ['money', Coins, 'Money', 'Your currencies and converter'], ['prayer', MoonStar, 'Prayer times', 'Every family city'], ['settings', SettingsIcon, 'Settings', 'You, notifications, family admin']];

export default function More({ sub, setSub, places, refresh, onHub, family }) {
  const back = <button className="back" onClick={() => setSub('')}>‹ More</button>;
  if (sub === 'kids') { setTimeout(() => { setSub(''); window.dispatchEvent(new CustomEvent('fam:kids')); }, 0); return null; }
  if (sub === 'family') return <>{back}{family}</>;
  if (sub === 'hub') return <>{back}<HubSetup onHub={onHub} /></>;
  if (sub === 'news') return <>{back}<News places={places} /></>;
  if (sub === 'ideas') return <>{back}<Ideas /></>;
  if (sub === 'call') return <>{back}<Call places={places} /></>;
  if (sub === 'money') return <>{back}<Money /></>;
  if (sub === 'prayer') return <>{back}<Prayer places={places} refresh={refresh} /></>;
  if (sub === 'settings') return <>{back}<Settings refresh={refresh} /></>;
  return <><div className="h1" style={{ marginBottom: 12 }}>More</div><div className="tiles">{TILES.map(t => <button key={t[0]} className="mt" onClick={() => setSub(t[0])}><span className="e">{React.createElement(t[1], { className: 'ico' })}</span><span><b>{t[2]}</b><span className="d">{t[3]}</span></span><ChevronRight className="ico chev" /></button>)}</div></>;
}

function News({ places }) {
  useExt();
  const [place, setPlace] = useState(places[0] && places[0].city);
  useEffect(() => { if (place) loadNews(place); }, [place]);
  const c = ext.news[place];
  return <>
    <div className="h1">News</div>
    <div className="chips" style={{ margin: '8px 0 12px' }}>{places.map(p => <button key={p.key} className={'chip' + (place === p.city ? ' on' : '')} onClick={() => setPlace(p.city)}>{flag(p)} {p.city}</button>)}</div>
    <Card className="news">
      {!c && <Empty>Loading headlines…</Empty>}
      {c && c.items.map((n, i) => <a key={i} href={n.l} target="_blank" rel="noopener"><b>{n.t}</b><span className="sm muted">{n.s}{n.d ? ' · ' + ago(n.d) : ''}</span></a>)}
      {c && !c.items.length && <Empty>{c.error ? 'News is not available right now.' : 'No headlines found'}</Empty>}
    </Card>
    <div className="sm muted" style={{ marginTop: 8 }}>From Bing News. Tapping opens the original article.</div>
  </>;
}

function Ideas() {
  const { ideas, members, me, isAdmin, actions } = useStore(); const toast = useToast();
  const [text, setText] = useState(''); const [cat, setCat] = useState('trip');
  const list = ideas.slice().sort((a, b) => (b.votes || []).length - (a.votes || []).length || tsMs(b.createdAt) - tsMs(a.createdAt));
  return <>
    <div className="h1">Ideas</div>
    <Card style={{ margin: '10px 0 14px' }}>
      <textarea value={text} onChange={e => setText(e.target.value)} maxLength={300} placeholder="e.g. Family reunion in Lahore next summer?" />
      <div className="acts"><select className="f" style={{ width: 'auto' }} value={cat} onChange={e => setCat(e.target.value)}>{Object.keys(IDEA_CATS).map(k => <option key={k} value={k}>{IDEA_CATS[k]}</option>)}</select><span className="sp" />
        <button className="btn" disabled={!text.trim()} onClick={async () => { try { await actions.addIdea(text.trim(), cat); setText(''); } catch (e) { toast('Could not save'); } }}>Add idea</button></div>
    </Card>
    <Card>{list.map(i => { const a = members.find(m => m.id === i.by), v = i.votes || [], mine = me && v.includes(me.id);
      return <div className="row" key={i.id}><div className="grow"><div className="nm">{i.text}</div><div className="ds">{IDEA_CATS[i.cat] || IDEA_CATS.other} · {a ? first(a.name) : 'Family'}{((me && i.by === me.id) || isAdmin) && <> · <button className="inl" onClick={() => actions.deleteIdea(i.id)}>delete</button></>}</div>
        {v.length > 0 && <div className="voters">{v.map(id => members.find(m => m.id === id)).filter(Boolean).slice(0, 8).map(m => <Avatar key={m.id} m={m} size={20} />)}</div>}</div>
        <button className={'re big' + (mine ? ' on' : '')} onClick={() => actions.vote(i)}>👍 {v.length}</button></div>; })}
      {!list.length && <Empty>No ideas yet — start one!</Empty>}</Card>
  </>;
}

function Call({ places }) {
  const { members, me } = useStore();
  const [sel, setSel] = useState(() => members.filter(m => !me || m.id !== me.id).map(m => m.id));
  const chosen = members.filter(m => sel.includes(m.id) || (me && m.id === me.id));
  const wins = callWindows(chosen, 72);
  return <>
    <div className="h1">Call planner</div>
    <div className="muted" style={{ marginBottom: 10 }}>Pick who’s joining. Shows times when everyone is awake ({prefs.awakeFrom}:00–{prefs.awakeTo}:00 their time).</div>
    <div className="chips" style={{ marginBottom: 12 }}>{members.filter(m => !me || m.id !== me.id).map(m => { const on = sel.includes(m.id); return <button key={m.id} className={'chip' + (on ? ' on' : '')} onClick={() => setSel(on ? sel.filter(x => x !== m.id) : [...sel, m.id])}><Avatar m={m} size={20} />{first(m.name)}</button>; })}</div>
    <Card>{wins.slice(0, 6).map((w, i) => <Slot key={i} w={w} places={places} />)}{!wins.length && <Empty>No shared awake time in the next 3 days. Try fewer people.</Empty>}</Card>
  </>;
}

function Money() {
  useExt();
  const { base, list, refresh } = useCurrencyPrefs(); const { open } = useSheet();
  const opts = [...new Set([base, ...list, ...FX_POPULAR])];
  const [amt, setAmt] = useState('100'); const [pick, setFrom] = useState(null); const [to, setTo] = useState(base); const from = pick || list[0] || 'EUR';
  const v = convert(+amt || 0, from, to);
  return <>
    <div className="ch"><div className="h1">Money</div><button className="btn sm ghost" onClick={() => open(<CurrencyPicker onChange={refresh} />)}>Edit list</button></div>
    <Card style={{ margin: '10px 0 14px' }}>
      <div className="three"><input className="f" type="number" inputMode="decimal" value={amt} onChange={e => setAmt(e.target.value)} />
        <select className="f" value={from} onChange={e => setFrom(e.target.value)}>{opts.map(c => <option key={c} value={c}>{curFlag(c)} {c}</option>)}</select>
        <select className="f" value={to} onChange={e => setTo(e.target.value)}>{opts.map(c => <option key={c} value={c}>{curFlag(c)} {c}</option>)}</select></div>
      <div className="big" style={{ marginTop: 14 }}>{v == null ? 'Loading rates…' : `${money(+amt || 0, from)} = ${money(v, to)}`}</div>
      <button className="btn sm ghost" style={{ marginTop: 10 }} onClick={() => { setFrom(to); setTo(from); }}>⇅ Swap</button>
    </Card>
    <MoneyCard />
    <div style={{ height: 14 }} />
    <CheatSheet />
  </>;
}

function Prayer({ places, refresh }) {
  if (!prefs.prayer) return <Card><b>Prayer times are switched off</b><div style={{ marginTop: 10 }}><button className="btn" onClick={() => { savePrefs({ prayer: true }); refresh(); }}>Switch on</button></div></Card>;
  return <><div className="h1" style={{ marginBottom: 10 }}>Prayer times</div><div className="grid two">{places.map(p => <PrayerCard key={p.key} place={p} />)}</div></>;
}

/* ---------- notifications ---------- */
function b64ToBytes(b64) { const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); }
async function enablePush(subscribePush) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') {
    if (isIOS() && !isStandalone()) throw new Error('On iPhone, first add Family to your Home Screen, then open it from there.');
    throw new Error('This browser does not support notifications.');
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications were not allowed. You can turn them on in your phone settings.');
  const reg = await navigator.serviceWorker.ready;
  const { vapidPublicKey } = await api('/api/config');
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(vapidPublicKey) });
  await subscribePush(sub.toJSON());
  lsSet('pushOn', '1');
}
export function PushCard() {
  const { actions } = useStore(); const toast = useToast();
  const [on, setOn] = useState(!!lsGet('pushOn', '') && typeof Notification !== 'undefined' && Notification.permission === 'granted');
  const [busy, setBusy] = useState(false);
  return <Card title="🔔 Notifications">
    <div className="sm muted" style={{ marginBottom: 10 }}>Get a ping for new posts, photos and plans, plus a morning reminder on birthdays.</div>
    {on ? <><div className="okmsg">✓ Notifications are on for this device</div><button className="btn sm ghost" style={{ marginTop: 10 }} onClick={() => actions.testPush().then(r => toast(r.sent ? 'Test sent 🔔' : 'No phones signed up yet')).catch(() => toast('Could not send a test'))}>Send a test</button></>
      : <button className="btn block" disabled={busy} onClick={async () => { setBusy(true); try { await enablePush(actions.subscribePush); setOn(true); toast('Notifications on 🔔'); } catch (e) { toast(e.message || 'Could not turn on notifications'); } setBusy(false); }}>{busy ? 'Turning on…' : 'Turn on notifications'}</button>}
  </Card>;
}

function Settings({ refresh }) {
  const { user, me, family, isAdmin, invite, members, actions, accessList, visits } = useStore(); const toast = useToast();
  const when = a => { const j = a.joinedAt; if (typeof j === 'number') return j; const t = j && j.toDate ? j.toDate() : null; return t ? t.getTime() : 0; };
  const all = [...(accessList || [])].sort((a, b) => when(b) - when(a));
  const stamp = ms => { if (!ms) return 'just now'; const d = new Date(ms), z = n => String(n).padStart(2, '0'); return `${z(d.getDate())}-${z(d.getMonth() + 1)}-${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`; };
  const [p, setP] = useState({ ...prefs }); const [fam, setFam] = useState(family ? family.name : '');
  const set = (k, v) => setP(x => ({ ...x, [k]: v }));
  return <>
    <div className="h1" style={{ marginBottom: 10 }}>Settings</div>
    <div className="grid two">
      <Card title="👤 You">
        <div className="row"><Avatar m={me} /><div className="grow"><div className="nm">{me ? me.name : '—'}</div><div className="ds">{user.email}</div></div><button className="btn sm ghost" onClick={() => signOut(auth)}>Sign out</button></div>
        {me && <PicEditor member={me} />}
        <AppVersion />
        <div className="sm muted" style={{ marginTop: 10 }}>🔒 Family admins can see when you joined and when you open the app (and your location, only if you turn that on below).</div>
      </Card>
      <PushCard />
      <LocationCard />
      <Card title="🎛 This device">
        <div className="pair">
          <div><label className="l">Temperature</label><select className="f" value={p.unit} onChange={e => set('unit', e.target.value)}><option value="C">°C</option><option value="F">°F</option></select></div>
          <div><label className="l">Clock</label><select className="f" value={p.h24 ? '24' : '12'} onChange={e => set('h24', e.target.value === '24')}><option value="24">24-hour</option><option value="12">12-hour</option></select></div>
          <div><label className="l">My currency</label><select className="f" value={p.base} onChange={e => set('base', e.target.value)}><option value="">Automatic</option>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></div>
          <div><label className="l">Prayer times</label><select className="f" value={p.prayer ? '1' : '0'} onChange={e => set('prayer', e.target.value === '1')}><option value="1">On</option><option value="0">Off</option></select></div>
          <div><label className="l">Awake from</label><input className="f" type="number" min="0" max="23" value={p.awakeFrom} onChange={e => set('awakeFrom', +e.target.value)} /></div>
          <div><label className="l">Awake until</label><input className="f" type="number" min="1" max="24" value={p.awakeTo} onChange={e => set('awakeTo', +e.target.value)} /></div>
        </div>
        <div className="acts"><button className="btn" onClick={() => { savePrefs({ ...p, awakeTo: Math.max(p.awakeFrom + 1, p.awakeTo) }); refresh(); toast('Saved'); }}>Save</button></div>
      </Card>
      {isAdmin && <Card title="🛡 Family admin">
        <label className="l">Family name</label>
        <div className="inline"><input className="f" value={fam} onChange={e => setFam(e.target.value)} /><button className="btn" onClick={async () => { await actions.setFamilyName(fam.trim() || 'Our Family'); toast('Saved'); }}>Save</button></div>
        <label className="l">Family code (send this to relatives)</label>
        <div className="codebox">{invite || '…'}</div>
        <div className="acts" style={{ justifyContent: 'flex-start' }}>
          <InviteButton className="btn sm" label="Share invite" />
          <button className="btn sm ghost" style={{ marginLeft: 8 }} onClick={async () => { await actions.newInviteCode(); toast('New code made — the old one no longer works'); }}>New code</button>
        </div>
        <label className="l" style={{ marginTop: 18 }}>Join log · newest first ({all.length}) · only admins see this</label>
        {all.map(a => { const m = members.find(x => x.id === a.memberId); const adm = (family.admins || []).includes(a.id); return <div key={a.id} style={{ padding: "8px 0", borderBottom: "1px solid rgba(0,0,0,.06)" }}><div className="row" style={{ border: 0, padding: 0 }}>
          <Avatar m={m || { name: a.name || a.email }} size={34} /><div className="grow"><div className="nm">{m ? m.name : (a.name || 'Not linked yet')}{adm && <span className="pill" style={{ marginLeft: 6 }}>Admin</span>}</div><div className="ds">{a.email}</div><div className="ds">🕒 Joined {stamp(when(a))}</div></div></div>
          {a.id !== user.uid && <div className="acts" style={{ justifyContent: 'flex-start', marginTop: 6, paddingLeft: 44 }}><button className="btn sm ghost" onClick={() => actions.setAdmin(a.id, !adm)}>{adm ? 'Remove admin' : 'Make admin'}</button>
            <button className="btn sm danger" style={{ marginLeft: 6 }} onClick={async () => { if (window.confirm('Remove ' + (m ? m.name : a.email) + ' from the app?')) await actions.removeAccess(a.id); }}>Remove</button></div>}
        </div>; })}
      </Card>}
      {isAdmin && <ActivityLog all={all} visits={visits || []} members={members} stamp={stamp} />}
    </div>
  </>;
}

// Shows which version this device is running, and fetches the newest one on request
function AppVersion() {
  const toast = useToast(); const [busy, setBusy] = useState(false);
  const d = new Date(__BUILD__), z = n => String(n).padStart(2, '0');
  const label = `${z(d.getDate())}-${z(d.getMonth() + 1)}-${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`;
  async function update() {
    setBusy(true);
    try {
      const reg = window.__famSW || (navigator.serviceWorker && await navigator.serviceWorker.getRegistration());
      if (reg) await reg.update();
      const h = await fetch('/?v=' + Date.now(), { cache: 'no-store' }).then(r => r.text());
      const live = (h.match(/assets\/index-[^"]+\.js/) || [''])[0], mine = [...document.scripts].map(x => x.src).find(x => /assets\/index-/.test(x)) || '';
      if (live && !mine.endsWith(live)) { toast('Updating…'); setTimeout(() => location.reload(), 800); }
      else { toast('You have the latest version'); setBusy(false); }
    } catch (e) { toast('Could not check — are you online?'); setBusy(false); }
  }
  return <div className="sm muted" style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>App version {label}<button className="btn sm link" disabled={busy} onClick={update}>{busy ? 'Checking…' : 'Check for updates'}</button></div>;
}

function HubSetup({ onHub }) {
  return <>
    <div className="h1">Tablet mode</div>
    <div className="muted" style={{ marginBottom: 12 }}>Turns this device into an always-on family screen: big clock, weather, world clocks, the to-do list, a photo slideshow, birthdays, plans and prayer times. Everything updates live.</div>
    <Card title="Set up the tablet">
      <ol className="steps">
        <li>On the tablet, open <b>{location.host}</b> and sign in (your account is fine).</li>
        <li>iPad: Share ⬆︎ → <b>Add to Home Screen</b>, then open <b>Family</b> from the Home Screen. Android: menu ⋮ → <b>Install app</b>.</li>
        <li>Tap <b>Start tablet mode</b> below. The tablet remembers it and opens straight into it next time.</li>
        <li>Keep it plugged in. iPad: Settings → Display &amp; Brightness → <b>Auto-Lock → Never</b>. Android: Settings → Display → Screen timeout (longest), or Developer options → <b>Stay awake</b> while charging.</li>
        <li>Optional, iPad: Settings → Accessibility → <b>Guided Access</b> keeps it locked to this app.</li>
      </ol>
      <div className="sm muted">It dims itself from 23:00 to 06:00 (tap to wake). Tap ✕ in the top corner to leave tablet mode.</div>
      <div className="acts" style={{ justifyContent: 'flex-start' }}><button className="btn" onClick={onHub}>Start tablet mode</button></div>
    </Card>
  </>;
}

// Each person decides whether admins can see where they last opened the app
function LocationCard() {
  const { access, actions, family } = useStore(); const toast = useToast();
  const [prec, setPrec] = useState((access && access.locPrec) || 'city'); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const on = !!(access && access.locOn), loc = access && access.loc;
  const ms = t => (typeof t === 'number' ? t : t && t.toDate ? t.toDate().getTime() : 0);
  const z = n => String(n).padStart(2, '0'), stamp = t => { const d = new Date(t); return `${z(d.getDate())}-${z(d.getMonth() + 1)}-${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`; };
  async function turnOn(p) {
    setBusy(true); setErr('');
    try { await actions.shareLocation(p); toast('Location sharing is on'); }
    catch (e) { setErr(e.code === 'denied' ? 'Location is blocked for this app. iPhone: Settings → Privacy & Security → Location Services → Safari Websites → While Using. Android: tap the lock icon by the address → Permissions → Location.' : 'Could not get your location — try again outside or with Wi-Fi on.'); }
    setBusy(false);
  }
  return <Card title="📍 Share my location">
    <div className="sm muted">Off unless you turn it on. When on, each time you open the app it saves where you are, so <b>family admins</b> can see your last location. It never tracks you in the background.</div>
    {on ? <>
      {loc && <div className="okmsg">Last shared: <a href={mapLink(loc)} target="_blank" rel="noopener">{loc.label}</a>{ms(loc.at) ? ' · ' + stamp(ms(loc.at)) : ''}</div>}
      <div className="sm muted" style={{ marginTop: 8 }}>Detail: {access.locPrec === 'exact' ? 'exact (street level)' : 'town or city only'}</div>
      <div className="acts" style={{ justifyContent: 'flex-start' }}>
        <button className="btn sm ghost" disabled={busy} onClick={() => turnOn(access.locPrec === 'exact' ? 'city' : 'exact')}>{access.locPrec === 'exact' ? 'Switch to town/city only' : 'Switch to exact'}</button>
        <button className="btn sm danger" disabled={busy} onClick={async () => { await actions.stopLocation(); toast('Location sharing is off and your last location was deleted'); }}>Turn off</button>
      </div>
    </> : <>
      <label className="l">How much detail</label>
      <div className="seg" style={{ marginBottom: 0 }}><button className={prec === 'city' ? 'on' : ''} onClick={() => setPrec('city')}>Town / city</button><button className={prec === 'exact' ? 'on' : ''} onClick={() => setPrec('exact')}>Exact</button></div>
      <div className="acts" style={{ justifyContent: 'flex-start' }}><button className="btn" disabled={busy} onClick={() => turnOn(prec)}>{busy ? 'Finding you…' : 'Turn on'}</button></div>
    </>}
    {err && <div className="err">{err}</div>}
  </Card>;
}

// Admin only: last time each person opened the app, plus every recent open
function ActivityLog({ all, visits, members, stamp }) {
  const [n, setN] = useState(30);
  const nameOf = (memberId, a) => { const m = members.find(x => x.id === memberId); return m ? m.name : (a && (a.name || a.email)) || 'Someone'; };
  const ms = t => (typeof t === 'number' ? t : t && t.toDate ? t.toDate().getTime() : 0);
  const people = all.map(a => ({ a, m: members.find(x => x.id === a.memberId), last: ms(a.lastSeen) || ms((visits.find(v => v.uid === a.id) || {}).at) }))
    .sort((x, y) => y.last - x.last);
  const fresh = t => Date.now() - t < 15 * 60000 ? '#2BB673' : Date.now() - t < 86400000 ? '#F2B33D' : '#C9C3B6';
  return <Card title="📈 Activity & location · admins only">
    <label className="l" style={{ marginTop: 0 }}>Last opened the app</label>
    <div className="vlog">{people.map(({ a, m, last }) => <div className="row" key={a.id}><Avatar m={m || { name: a.name || a.email }} size={30} />
      <div className="grow"><div className="nm">{m ? m.name : (a.name || a.email)}</div>
        <div className="ds">{a.locOn && a.loc ? <a href={mapLink(a.loc)} target="_blank" rel="noopener">📍 {a.loc.label}</a> : <span>📍 Not sharing location</span>}{a.locOn && a.loc && ms(a.loc.at) ? ' · ' + stamp(ms(a.loc.at)) : ''}</div></div>
      <div className="sm" style={{ textAlign: 'right' }}>{last ? <><span className="dot" style={{ background: fresh(last) }} />{stamp(last)}</> : <span className="muted">Not since this log started</span>}</div></div>)}</div>
    <label className="l">Every app open · newest first</label>
    {visits.length ? <div className="vlog">{visits.slice(0, n).map(v => <div className="row" key={v.id}>
      <div className="grow"><b>{nameOf(v.memberId, all.find(a => a.id === v.uid))}</b> <span className="muted sm">· {v.device || ''}</span></div>
      <div className="sm">{stamp(ms(v.at))}</div></div>)}</div> : <Empty>No visits logged yet — they appear from now on.</Empty>}
    {visits.length > n && <button className="btn ghost block" style={{ marginTop: 8 }} onClick={() => setN(n + 50)}>Show more</button>}
    <div className="sm muted" style={{ marginTop: 8 }}>Logged when someone opens or returns to the app (at most once every 15 minutes per device). Shows the latest 300.</div>
  </Card>;
}
