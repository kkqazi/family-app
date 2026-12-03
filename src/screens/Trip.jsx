import React, { useState } from 'react';
import { useStore } from '../store.jsx';
import { Avatar, Card, Empty, useSheet, useToast } from '../ui.jsx';
import { EventForm } from './forms.jsx';
import { shareOut, inviteLink } from '../share.js';
import { resize, dmy, first, myToday, daysBetween, parseISO, isoOf, DAYS, ago, tsMs, EVENT_TYPES } from '../util.js';

/* Shared trip planner for a holiday or visit:
 *  Places  – everyone suggests places (with a Google Maps link) and votes
 *  Plan    – drop places onto days; one tap opens the day's route in Google Maps
 *  Board   – a whiteboard of sticky notes, links and photos */

export const PLACE_CATS = { sight: ['🏛', 'Sights'], food: ['🍽', 'Food'], outdoor: ['🌳', 'Outdoors'], kids: ['🧒', 'Kids'], shop: ['🛍', 'Shopping'], mosque: ['🕌', 'Mosque'], stay: ['🏨', 'Stay'], travel: ['✈️', 'Travel'], other: ['📍', 'Other'] };
const NOTE_COLORS = ['#FFF3B0', '#D8F1E4', '#DCEBFF', '#FDE2E4', '#EDE3FF', '#FFE6C9'];
const MAX_DAYS = 31;

export const isTrip = e => e && (e.type === 'holiday' || e.type === 'visit');
export const openTrip = id => window.dispatchEvent(new CustomEvent('fam:go', { detail: { tab: 'plans', view: 'trip:' + id } }));

function tripDays(e) {
  const out = []; if (!e || !e.start) return out;
  const end = e.end && e.end >= e.start ? e.end : e.start;
  for (let d = parseISO(e.start), i = 0; isoOf(d) <= end && i < MAX_DAYS; d.setDate(d.getDate() + 1), i++) out.push(isoOf(d));
  return out;
}
const dayLabel = (iso, days) => { const i = days.indexOf(iso); return (i >= 0 ? 'Day ' + (i + 1) + ' · ' : '') + DAYS[parseISO(iso).getDay()].slice(0, 3) + ' ' + dmy(iso); };
const isUrl = s => /^https?:\/\/\S+$/i.test(String(s || '').trim());
const mapsSearch = q => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
const where = (t, trip) => t.addr || (t.title + (trip && trip.place ? ', ' + trip.place : ''));
export function placeMap(t, trip) { return isUrl(t.link) && /google\.[^/]+\/maps|goo\.gl\/maps|maps\.app\.goo\.gl/.test(t.link) ? t.link : mapsSearch(where(t, trip)); }
// Google Maps directions link: first stop → last stop, the rest as waypoints (Google allows up to 9 in a link; fewer on some phones)
function dayRoute(list, trip) {
  const stops = list.map(t => where(t, trip)).filter((x, i, a) => i === 0 || x !== a[i - 1]); if (stops.length < 2) return null;
  const mid = stops.slice(1, -1).slice(0, 9);
  return 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(stops[0]) + '&destination=' + encodeURIComponent(stops[stops.length - 1]) + (mid.length ? '&waypoints=' + encodeURIComponent(mid.join('|')) : '');
}
function Linkify({ text }) {
  const bits = String(text || '').split(/(https?:\/\/[^\s]+)/g);
  return bits.map((b, i) => /^https?:\/\//.test(b) ? <a key={i} href={b} target="_blank" rel="noopener">{b.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)}{b.length > 48 ? '…' : ''}</a> : <React.Fragment key={i}>{b}</React.Fragment>);
}

export default function TripPage({ id, back }) {
  const { events, tripItems, members, me, isAdmin, invite } = useStore(); const { open } = useSheet(); const toast = useToast();
  const [tab, setTab] = useState('places');
  const trip = events.find(e => e.id === id);
  if (!trip) return <>{back}<Card><Empty>This plan isn’t here any more — it may have been deleted.</Empty></Card></>;
  const items = tripItems.filter(t => t.trip === id);
  const places = items.filter(t => t.kind === 'place'), notes = items.filter(t => t.kind === 'note');
  const days = tripDays(trip), t0 = myToday(), dd = daysBetween(t0, trip.start);
  const going = (trip.who || []).map(w => members.find(m => m.id === w)).filter(Boolean);
  const ic = (EVENT_TYPES[trip.type] || EVENT_TYPES.other)[0];
  return <>
    {back}
    <div className="trip-hero">
      <h1>{ic} {trip.title}</h1>
      <div className="sm">{dmy(trip.start)}{trip.end && trip.end !== trip.start ? ' → ' + dmy(trip.end) : ''}{trip.place ? ' · ' + trip.place : ''}</div>
      <div className="sm" style={{ marginTop: 4 }}>{dd > 1 ? dd + ' days to go' : dd === 1 ? 'Tomorrow!' : (trip.end || trip.start) >= t0 ? 'Happening now 🎉' : 'Finished'} · {days.length} {days.length === 1 ? 'day' : 'days'}</div>
      {going.length > 0 && <div className="ppl">{going.map(m => <Avatar key={m.id} m={m} size={30} ring />)}</div>}
      <div className="acts">
        <button className="btn sm ghost" onClick={() => open(<EventForm event={trip} />)}>✏️ Edit trip</button>
        {(isAdmin || (me && trip.by === me.id)) && <button className="btn sm ghost" onClick={() => open(<DeleteTrip trip={trip} />)}>🗑 Delete</button>}
        <a className="btn sm ghost" href={mapsSearch(trip.place || trip.title)} target="_blank" rel="noopener">📍 Map</a>
        <button className="btn sm ghost" onClick={async () => {
          const top = places.slice().sort((a, b) => (b.votes || []).length - (a.votes || []).length).slice(0, 5).map(p => '• ' + p.title).join('\n');
          const text = `${ic} ${trip.title}\n${dmy(trip.start)}${trip.end && trip.end !== trip.start ? ' → ' + dmy(trip.end) : ''}${trip.place ? ' · ' + trip.place : ''}${going.length ? '\nGoing: ' + going.map(m => first(m.name)).join(', ') : ''}${top ? '\n\nOn the plan:\n' + top : ''}\n\nSee the full plan and add ideas:`;
          if ((await shareOut({ text, url: inviteLink(invite), title: trip.title })) === 'whatsapp') toast('Opening WhatsApp…');
        }}>↗︎ Share</button>
      </div>
    </div>
    <div className="seg">
      <button className={tab === 'places' ? 'on' : ''} onClick={() => setTab('places')}>Places {places.length ? '· ' + places.length : ''}</button>
      <button className={tab === 'plan' ? 'on' : ''} onClick={() => setTab('plan')}>Day plan</button>
      <button className={tab === 'board' ? 'on' : ''} onClick={() => setTab('board')}>Board {notes.length ? '· ' + notes.length : ''}</button>
    </div>
    {tab === 'places' && <Places trip={trip} places={places} days={days} />}
    {tab === 'plan' && <DayPlan trip={trip} places={places} days={days} />}
    {tab === 'board' && <Board trip={trip} notes={notes} />}
  </>;
}

/* ---------------- places ---------------- */
function Places({ trip, places, days }) {
  const { open } = useSheet(); const [cat, setCat] = useState('');
  const list = places.filter(p => !cat || p.cat === cat).sort((a, b) => (b.votes || []).length - (a.votes || []).length || tsMs(a.createdAt) - tsMs(b.createdAt));
  const used = Object.keys(PLACE_CATS).filter(k => places.some(p => p.cat === k));
  return <Card title="Places to go" action="+ Add place" onAction={() => open(<PlaceForm trip={trip} days={days} />)}>
    {used.length > 1 && <div className="chips" style={{ marginBottom: 10 }}><button className={'chip' + (!cat ? ' on' : '')} onClick={() => setCat('')}>All</button>{used.map(k => <button key={k} className={'chip' + (cat === k ? ' on' : '')} onClick={() => setCat(k)}>{PLACE_CATS[k][0]} {PLACE_CATS[k][1]}</button>)}</div>}
    {list.map(p => <PlaceRow key={p.id} p={p} trip={trip} days={days} />)}
    {!list.length && <Empty>No places yet. Add somewhere you’d like to go — a sight, a restaurant, a park for the kids — and everyone can ❤️ vote.</Empty>}
  </Card>;
}

function PlaceRow({ p, trip, days, compact }) {
  const { members, me, isAdmin, actions } = useStore(); const { open } = useSheet(); const toast = useToast();
  const a = members.find(m => m.id === p.by), c = PLACE_CATS[p.cat] || PLACE_CATS.other, v = p.votes || [], mine = me && v.includes(me.id);
  return <div className={'place' + (p.done ? ' done' : '')}>
    <span className="ic">{c[0]}</span>
    <div className="grow">
      <div className="nm">{p.title}</div>
      <div className="ds">{p.time ? '🕘 ' + p.time + ' · ' : ''}{!compact && p.day ? dmy(p.day).slice(0, 5) + ' · ' : ''}{a ? 'by ' + first(a.name) : ''}{p.note ? '\n' : ''}<Linkify text={p.note} /></div>
      <div className="tools">
        <button className={'re' + (mine ? ' on' : '')} onClick={() => actions.voteTripItem(p).catch(() => toast('Could not vote — check connection'))}>❤️ {v.length}</button>
        <a className="re" href={placeMap(p, trip)} target="_blank" rel="noopener" style={{ textDecoration: 'none', color: 'inherit' }}>🗺 Map</a>
        {isUrl(p.link) && placeMap(p, trip) !== p.link && <a className="re" href={p.link} target="_blank" rel="noopener" style={{ textDecoration: 'none', color: 'inherit' }}>🔗 Link</a>}
        <button className="re" onClick={() => open(<PlaceForm trip={trip} days={days} item={p} />)}>{p.day ? '📅 Change day' : '📅 Add to a day'}</button>
        {compact && <button className="re" onClick={() => actions.updateTripItem(p.id, { done: !p.done })}>{p.done ? '↩︎ Undo' : '✅ Done'}</button>}
      </div>
    </div>
  </div>;
}

function PlaceForm({ trip, days, item }) {
  const { actions, me, isAdmin } = useStore(); const { close } = useSheet(); const toast = useToast();
  const own = !item || isAdmin || (me && item.by === me.id);
  const [f, setF] = useState(item ? { ...item } : { title: '', cat: 'sight', note: '', link: '', day: '', time: '' });
  const [busy, setBusy] = useState(false); const [conf, setConf] = useState(false);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  async function save() {
    if (!f.title.trim()) return toast('Add the name of the place');
    if (f.link && !isUrl(f.link)) return toast('The link should start with https://');
    setBusy(true);
    try {
      if (!item) await actions.addTripItem({ trip: trip.id, kind: 'place', title: f.title.trim(), cat: f.cat, note: f.note.trim(), link: f.link.trim(), day: f.day, time: f.time });
      else if (own) await actions.updateTripItem(item.id, { title: f.title.trim(), cat: f.cat, note: f.note.trim(), link: f.link.trim(), day: f.day, time: f.time });
      else await actions.updateTripItem(item.id, { day: f.day, time: f.time });
      close(); toast(item ? 'Saved' : 'Added — the family will see it');
    } catch (e) { toast('Could not save — ' + (e.code || 'try again')); setBusy(false); }
  }
  return <div>
    <h2>{item ? (own ? 'Edit place' : item.title) : 'Add a place'}</h2>
    <fieldset disabled={!own} style={{ border: 0, padding: 0, margin: 0 }}>
      <label className="l">Place</label><input className="f" value={f.title} onChange={e => set('title', e.target.value)} placeholder="e.g. CN Tower, Niagara Falls, Paramount Fine Foods" />
      <label className="l">Type</label>
      <div className="chips">{Object.entries(PLACE_CATS).map(([k, c]) => <button type="button" key={k} className={'chip' + (f.cat === k ? ' on' : '')} onClick={() => set('cat', k)}>{c[0]} {c[1]}</button>)}</div>
      <label className="l">Notes (optional)</label><textarea value={f.note} onChange={e => set('note', e.target.value)} maxLength={500} placeholder="Opening times, tickets, why it’s good…" style={{ minHeight: 70 }} />
      <label className="l">Link (optional) — Google Maps, website or booking</label><input className="f" value={f.link} onChange={e => set('link', e.target.value)} placeholder="https://maps.app.goo.gl/…" inputMode="url" />
    </fieldset>
    <div className="pair">
      <div><label className="l">Day</label><select className="f" value={f.day} onChange={e => set('day', e.target.value)}><option value="">Not decided</option>{days.map(d => <option key={d} value={d}>{dayLabel(d, days)}</option>)}</select></div>
      <div><label className="l">Time (optional)</label><input className="f" type="time" value={f.time} onChange={e => set('time', e.target.value)} /></div>
    </div>
    {!own && <div className="sm muted" style={{ marginTop: 8 }}>Anyone can choose the day and time; only the person who added it or an admin can change the rest.</div>}
    <div className="acts">
      {item && own && <><button className="btn danger" onClick={async () => { if (!conf) return setConf(true); await actions.deleteTripItem(item.id); close(); }}>{conf ? 'Tap again to delete' : 'Delete'}</button><span className="sp" /></>}
      <button className="btn ghost" onClick={close}>Cancel</button>
      <button className="btn" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
    </div>
  </div>;
}

/* ---------------- day-by-day plan ---------------- */
function DayPlan({ trip, places, days }) {
  const { open } = useSheet();
  const byTime = (a, b) => (a.time || '99') < (b.time || '99') ? -1 : (a.time || '99') > (b.time || '99') ? 1 : tsMs(a.createdAt) - tsMs(b.createdAt);
  const loose = places.filter(p => !p.day || !days.includes(p.day));
  return <>
    {days.map(d => {
      const list = places.filter(p => p.day === d).sort(byTime), route = dayRoute(list, trip);
      return <Card key={d} style={{ marginBottom: 12 }}>
        <div className="dayh"><b>{dayLabel(d, days)}</b>{route && <a className="btn sm ghost" href={route} target="_blank" rel="noopener">🧭 Route</a>}</div>
        {list.map(p => <PlaceRow key={p.id} p={p} trip={trip} days={days} compact />)}
        {!list.length && <div className="sm muted">Nothing planned yet{loose.length ? ' — pick from the ideas below' : ''}.</div>}
      </Card>;
    })}
    {days.length >= MAX_DAYS && <div className="sm muted" style={{ marginBottom: 12 }}>Showing the first {MAX_DAYS} days.</div>}
    <Card title={'Not on a day yet' + (loose.length ? ' · ' + loose.length : '')} action="+ Add place" onAction={() => open(<PlaceForm trip={trip} days={days} />)}>
      {loose.sort((a, b) => (b.votes || []).length - (a.votes || []).length).map(p => <PlaceRow key={p.id} p={p} trip={trip} days={days} />)}
      {!loose.length && <Empty>Every place has a day 👍</Empty>}
    </Card>
  </>;
}

/* ---------------- whiteboard ---------------- */
function Board({ trip, notes }) {
  const { open } = useSheet();
  const list = notes.slice().sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt));
  return <>
    <div className="ch"><div className="muted sm">Ideas, links, packing lists, flight details, photos — anyone can add.</div><button className="btn sm" onClick={() => open(<NoteForm trip={trip} />)}>+ Add note</button></div>
    {list.length ? <div className="board">{list.map(n => <Note key={n.id} n={n} />)}</div> : <Card><Empty>The board is empty. Add the first idea 📝</Empty></Card>}
  </>;
}
function Note({ n }) {
  const { members, me, isAdmin, actions } = useStore(); const [conf, setConf] = useState(false);
  const a = members.find(m => m.id === n.by), can = isAdmin || (me && n.by === me.id);
  const { open } = useSheet();
  return <div className="note" style={{ background: n.color || NOTE_COLORS[0] }}>
    {n.pic && <a href={n.pic} target="_blank" rel="noopener"><img src={n.pic} alt="" loading="lazy" /></a>}
    {n.title && <div style={{ fontWeight: 900, marginBottom: 4 }}>{n.title}</div>}
    <div className="tx"><Linkify text={n.note} /></div>
    <div className="by"><Avatar m={a} size={20} />{a ? first(a.name) : ''} · {ago(tsMs(n.createdAt) || Date.now())}
      {can && <span className="x"><button onClick={() => open(<NoteForm item={n} />)} aria-label="Edit note">✏️</button> <button onClick={async () => { if (!conf) return setConf(true); await actions.deleteTripItem(n.id); }}>{conf ? 'Delete?' : '✕'}</button></span>}</div>
  </div>;
}
function NoteForm({ trip, item }) {
  const { actions } = useStore(); const { close } = useSheet(); const toast = useToast();
  const [title, setTitle] = useState(item ? item.title || '' : '');
  const [text, setText] = useState(item ? item.note || '' : ''); const [color, setColor] = useState(item ? item.color || NOTE_COLORS[0] : NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)]);
  const [file, setFile] = useState(null); const [busy, setBusy] = useState(false); const [dropPic, setDropPic] = useState(false);
  async function save() {
    if (!text.trim() && !title.trim() && !file && !(item && item.pic && !dropPic)) return toast('Write something or add a photo');
    setBusy(true);
    try {
      const pic = file ? await actions.uploadImage(await resize(file)) : item && !dropPic ? item.pic || '' : '';
      if (item) await actions.updateTripItem(item.id, { title: title.trim(), note: text.trim(), color, pic });
      else await actions.addTripItem({ trip: trip.id, kind: 'note', title: title.trim(), note: text.trim(), color, pic });
      close(); toast(item ? 'Saved' : 'Added to the board');
    } catch (e) { toast('Could not save — ' + (e.code || 'try again')); setBusy(false); }
  }
  return <div>
    <h2>{item ? 'Edit note' : 'Add to the board'}</h2>
    <input className="f" value={title} onChange={e => setTitle(e.target.value)} placeholder="Heading (optional)" maxLength={80} style={{ marginBottom: 8 }} />
    <textarea value={text} onChange={e => setText(e.target.value)} maxLength={1000} placeholder="An idea, a link, flight times, what to pack…" style={{ background: color }} />
    <label className="l">Colour</label>
    <div className="swatches">{NOTE_COLORS.map(c => <button type="button" key={c} className={color === c ? 'on' : ''} style={{ background: c }} onClick={() => setColor(c)} aria-label="colour" />)}</div>
    <label className="l">Photo (optional)</label>
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <label className="btn sm ghost">{file ? '✓ ' + file.name.slice(0, 24) : item && item.pic && !dropPic ? 'Change photo' : 'Choose a photo'}<input type="file" accept="image/*" hidden onChange={e => setFile(e.target.files && e.target.files[0])} /></label>
      {item && item.pic && !dropPic && !file && <button className="btn sm link" onClick={() => setDropPic(true)}>Remove photo</button>}
    </div>
    <div className="acts"><button className="btn ghost" onClick={close}>Cancel</button><button className="btn" onClick={save} disabled={busy}>{busy ? 'Saving…' : item ? 'Save' : 'Add'}</button></div>
  </div>;
}

/* ---------------- ready-made itineraries (prepared by Claude, imported with one tap) ---------------- */
export function ImportCard() {
  const { isAdmin, tripItems, events } = useStore(); const { open } = useSheet(); const toast = useToast();
  const [list, setList] = React.useState([]);
  React.useEffect(() => { if (!isAdmin) return; fetch('/imports/index.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : []).then(setList).catch(() => {}); }, [isAdmin]);
  if (!isAdmin) return null;
  const live = new Set(events.map(e => e.id)), inApp = id => tripItems.some(t => t.src === id && live.has(t.trip));
  const fresh = list.filter(b => !inApp(b.id) && (b.end || b.start) >= myToday());
  async function pick(e) {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    try { const b = checkBundle(JSON.parse(await f.text())); if (inApp(b.id)) return toast('This itinerary is already in a trip — delete that trip first to import it again'); open(<ImportSheet bundle={b} />); }
    catch (err) { toast(err.message && err.message.startsWith('Itinerary') ? err.message : 'That file isn’t a Family itinerary file'); }
  }
  return <div className="card" style={{ marginBottom: 14, background: '#F2FAF8', border: '1px solid #CBE7E1' }}>
    {fresh.map(b => <div className="row" key={b.id} style={{ border: 0 }}>
      <span className="av ic" style={{ width: 40, height: 40, fontSize: 22 }}>📥</span>
      <div className="grow"><div className="nm">Ready-made itinerary</div><div className="ds">{b.name} · {dmy(b.start)} → {dmy(b.end)}</div></div>
      <button className="btn sm" onClick={() => open(<ImportSheet meta={b} />)}>Add</button>
    </div>)}
    <div className="row" style={{ border: 0 }}>
      <span className="av ic" style={{ width: 40, height: 40, fontSize: 22 }}>🗂</span>
      <div className="grow"><div className="nm">Import an itinerary file</div><div className="ds">The .json file Claude makes from your trip plan</div></div>
      <label className="btn sm ghost">Choose file<input type="file" accept=".json,application/json" hidden onChange={pick} /></label>
    </div>
    <div className="sm muted" style={{ paddingLeft: 52 }}>Only admins see this.</div>
  </div>;
}

// Basic checks so a wrong file can't fill the app with junk
const ISO = /^\d{4}-\d{2}-\d{2}$/;
export function checkBundle(b) {
  const bad = m => { throw new Error('Itinerary file problem: ' + m); };
  if (!b || typeof b !== 'object' || !b.event) bad('no trip details');
  const e = b.event;
  if (!e.title || !ISO.test(e.start || '') || (e.end && !ISO.test(e.end))) bad('trip title or dates missing');
  b.id = String(b.id || ('trip-' + e.start + '-' + e.title)).slice(0, 80);
  b.name = b.name || e.title; e.type = e.type === 'visit' ? 'visit' : 'holiday'; e.who = Array.isArray(e.who) ? e.who : []; e.end = e.end || e.start;
  b.places = (Array.isArray(b.places) ? b.places : []).slice(0, 200).filter(p => p && p.title).map(p => ({ ...p, day: ISO.test(p.day || '') ? p.day : '', time: /^\d{2}:\d{2}$/.test(p.time || '') ? p.time : '', cat: PLACE_CATS[p.cat] ? p.cat : 'other' }));
  b.notes = (Array.isArray(b.notes) ? b.notes : []).slice(0, 60).filter(n => n && (n.note || n.title)).map(n => ({ ...n, color: NOTE_COLORS.includes(n.color) ? n.color : NOTE_COLORS[0] }));
  b.todos = (Array.isArray(b.todos) ? b.todos : []).slice(0, 100).filter(t => t && t.title).map(t => ({ ...t, due: ISO.test(t.due || '') ? t.due : '' }));
  if (!b.places.length && !b.notes.length && !b.todos.length) bad('it has no places, notes or to-dos');
  return b;
}

function ImportSheet({ meta, bundle }) {
  const { events, actions, tripItems, todos } = useStore(); const { close } = useSheet(); const toast = useToast();
  const [b, setB] = React.useState(bundle || null); const [busy, setBusy] = React.useState(false); const [target, setTarget] = React.useState('new');
  React.useEffect(() => { (bundle ? Promise.resolve(bundle) : fetch(meta.file, { cache: 'no-store' }).then(r => r.json()).then(checkBundle)).then(x => {
    setB(x);
    const m = events.find(e => isTrip(e) && e.start === x.event.start) || events.find(e => isTrip(e) && (e.title + ' ' + (e.place || '')).toLowerCase().includes(x.event.match || '~'));
    if (m) setTarget(m.id);
  }).catch(() => toast('Could not load the itinerary')); }, []);
  if (!b) return <div className="center" style={{ minHeight: 160 }}><div className="spin" /></div>;
  const trips = events.filter(isTrip);
  const days = [...new Set(b.places.filter(p => p.day).map(p => p.day))];
  async function go() {
    setBusy(true);
    try { const id = await actions.importTrip(b, target === 'new' ? null : target); close(); toast('Added — the family can see the plan'); openTrip(id); }
    catch (e) { toast('Could not import — ' + (e.code || e.message || 'try again')); setBusy(false); }
  }
  return <div>
    <h2>📥 {b.name}</h2>
    <div className="muted sm">{dmy(b.event.start)} → {dmy(b.event.end)} · {b.event.who.join(', ')}</div>
    <table className="tbl" style={{ marginTop: 10 }}><tbody>
      <tr><td>🗺 Places on the day plan</td><td style={{ textAlign: 'right' }}><b>{b.places.filter(p => p.day).length}</b> over {days.length} days</td></tr>
      <tr><td>💡 Swap-ins & backups</td><td style={{ textAlign: 'right' }}><b>{b.places.filter(p => !p.day).length}</b></td></tr>
      <tr><td>📝 Board notes</td><td style={{ textAlign: 'right' }}><b>{b.notes.length}</b></td></tr>
      <tr><td>✅ To-dos (Travel list)</td><td style={{ textAlign: 'right' }}><b>{b.todos.length}</b></td></tr>
    </tbody></table>
    <label className="l">Add it to</label>
    <select className="f" value={target} onChange={e => setTarget(e.target.value)}>
      <option value="new">A new {b.event.type === "visit" ? "visit" : "holiday"}: “{b.event.title}”</option>
      {trips.map(e => <option key={e.id} value={e.id}>Existing: {e.title} ({dmy(e.start)})</option>)}
    </select>
    {(() => { const live = new Set(events.map(e => e.id)); const n = tripItems.filter(t => t.src === b.id && !live.has(t.trip)).length + todos.filter(t => t.src === b.id).length; return n ? <div className="okmsg" style={{ marginTop: 10 }}>🧹 {n} leftover items from an earlier import of this trip will be cleared first, so nothing is doubled.</div> : null; })()}
    <div className="sm muted" style={{ marginTop: 8 }}>Everything goes in quietly — the family gets one notification for the trip, not one per item. You can edit or delete anything afterwards.</div>
    <div className="acts"><button className="btn ghost" onClick={close}>Cancel</button><button className="btn" onClick={go} disabled={busy}>{busy ? 'Adding…' : 'Add to Family'}</button></div>
  </div>;
}

/* ---------------- delete a whole trip (and everything planned inside it) ---------------- */
export function DeleteTrip({ trip }) {
  const { tripItems, todos, actions } = useStore(); const { close } = useSheet(); const toast = useToast();
  const items = tripItems.filter(t => t.trip === trip.id), srcs = new Set(items.map(t => t.src).filter(Boolean));
  const linked = todos.filter(t => t.src && srcs.has(t.src));
  const [withTodos, setWithTodos] = useState(true); const [busy, setBusy] = useState(false); const [typed, setTyped] = useState(false);
  async function go() {
    setBusy(true);
    try {
      const r = await actions.deleteTrip(trip.id, withTodos);
      close(); window.dispatchEvent(new CustomEvent('fam:go', { detail: { tab: 'plans', view: 'events' } }));
      toast(r.failed ? `Deleted — ${r.failed} items added by others were kept (only admins can remove them)` : 'Trip deleted');
    } catch (e) { toast('Could not delete — ' + (e.code || 'try again')); setBusy(false); }
  }
  return <div>
    <h2>Delete “{trip.title}”?</h2>
    <p>This removes the trip for the whole family, with everything inside it:</p>
    <table className="tbl"><tbody>
      <tr><td>🗺 Places & day plan</td><td style={{ textAlign: 'right' }}><b>{items.filter(t => t.kind === 'place').length}</b></td></tr>
      <tr><td>📝 Board notes</td><td style={{ textAlign: 'right' }}><b>{items.filter(t => t.kind === 'note').length}</b></td></tr>
    </tbody></table>
    {linked.length > 0 && <label className="chk" style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 12 }}><input type="checkbox" checked={withTodos} onChange={e => setWithTodos(e.target.checked)} style={{ width: 20, height: 20 }} /> Also delete the {linked.length} to-dos that came with this itinerary</label>}
    <p className="sm muted">This can’t be undone. To change dates, names or who’s going instead, use ✏️ Edit trip.</p>
    <div className="acts"><button className="btn ghost" onClick={close}>Keep it</button>
      <button className="btn danger" disabled={busy} onClick={() => typed ? go() : setTyped(true)}>{busy ? 'Deleting…' : typed ? 'Tap again to confirm' : 'Delete trip'}</button></div>
  </div>;
}
