import React, { useMemo, useState } from 'react';
import { useStore } from '../store.jsx';
import { Avatar, Card, Empty, useSheet, useToast, useTick } from '../ui.jsx';
import { MemberForm, EventForm } from './forms.jsx';
import { BirthdayRow, EventRow, Slot, Post, PrayerCard } from './blocks.jsx';
import { MoneyCard } from '../money.jsx';
import TripPage, { ImportCard } from './Trip.jsx';
import BirthdayPage, { openBirthday, wishDay } from './Wishes.jsx';
import { OnThisDay } from './Memories.jsx';
import { photoDate } from '../exif.js';
import { shareOut, photoFile, inviteLink } from '../share.js';
import { TodoRow, TodoForm } from './Todo.jsx';
import { InviteButton } from './Invite.jsx';
import { StarJar } from '../kids/Kids.jsx';
import { resize, greeting, first, nextBirthday, myToday, callWindows, flag, timeIn, temp, tsMs, prefs, baseCurrency, ago, dmy, isStandalone, isIOS } from '../util.js';
import { wxFor, wxIcon } from '../ext.js';

/* ================= HOME ================= */
export function Home({ places, go }) {
  useTick(60000);
  const { me, members, events, posts, photos, todos } = useStore(); const { open } = useSheet();
  const myTodos = todos.filter(x => !x.done && (!me || x.assignee === me.id || !x.assignee)).sort((a, b) => (me && a.assignee === me.id ? 0 : 1) - (me && b.assignee === me.id ? 0 : 1) || ((a.due || '9999') < (b.due || '9999') ? -1 : 1));
  const bds = members.map(nextBirthday).filter(Boolean).sort((a, b) => a.days - b.days);
  const today = bds.filter(b => b.days === 0);
  const t = myToday();
  const up = events.filter(e => (e.end || e.start) >= t).sort((a, b) => a.start < b.start ? -1 : 1).slice(0, 4);
  const others = members.filter(m => !me || m.id !== me.id);
  const win = useMemo(() => callWindows(others.concat(me ? [me] : []), 48)[0], [members.length, me && me.id]);
  const latest = posts.slice().sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt)).slice(0, 2);
  const potw = photos.length ? photos.slice().sort((a, b) => tsMs(a.createdAt) - tsMs(b.createdAt))[Math.floor(Date.now() / 604800000) % photos.length] : null;
  const myPlace = me ? places.find(p => p.tz === me.tz && p.city === me.city) : places[0];
  const missing = members.filter(m => !m.birthday).length;
  return <>
    <InstallTip />
    <div className="h1">{greeting()}{me ? ', ' + first(me.name) : ''}</div>
    <button className="muted left" style={{ marginBottom: 14, display: 'block' }} onClick={() => go('more', 'family')}>{members.length} family members in {places.length} {places.length === 1 ? 'place' : 'places'} ›</button>
    {today.map(b => <button key={b.m.id} className="banner left" style={{ width: '100%' }} onClick={() => openBirthday(b.m.id)}><span className="e">🎂</span><div><b>Happy birthday, {first(b.m.name)}!</b><div className="sm">{b.age ? 'Turning ' + b.age + ' today · ' : ''}Tap to open the wishes and add yours 🎁</div></div></button>)}
    {bds.filter(b => b.days > 0 && b.days <= 7 && (!me || b.m.id !== me.id)).slice(0, 1).map(b => <button key={b.m.id} className="tip left" style={{ width: '100%' }} onClick={() => openBirthday(b.m.id)}><span className="e">🎁</span><div className="grow"><b>{first(b.m.name)}’s birthday is {b.days === 1 ? 'tomorrow' : 'in ' + b.days + ' days'}</b><div className="sm">Leave a wish — it stays a surprise until the day ›</div></div></button>)}
    <div className="grid two">
      <OnThisDay />
      <StarJar onOpen={() => window.dispatchEvent(new CustomEvent('fam:kids'))} />
      <Card title="🎂 Birthdays" action="See all" onAction={() => go('plans', 'birthdays')}>
        {bds.slice(0, 4).map(b => <BirthdayRow key={b.m.id} b={b} />)}
        {!bds.length && <Empty>No birthdays yet — add them in Family</Empty>}
        {missing > 0 && <div className="sm muted" style={{ marginTop: 6 }}>{missing} birthdays still to add · <button className="inl" onClick={() => go('more', 'family')}>add</button></div>}
      </Card>
      <Card title={'To-do' + (myTodos.length ? ' · ' + myTodos.length : '')} action="+ Add" onAction={() => open(<TodoForm />)}>
        {myTodos.slice(0, 4).map(x => <TodoRow key={x.id} t={x} />)}
        {!myTodos.length && <Empty>Nothing for you right now 🎉</Empty>}
        {myTodos.length > 4 && <button className="lk" style={{ marginTop: 8 }} onClick={() => go('todo')}>See all {myTodos.length}</button>}
      </Card>
      <Card title="📅 Coming up" action="+ Add" onAction={() => open(<EventForm />)}>
        {up.map(e => <EventRow key={e.id} e={e} />)}
        {!up.length && <Empty>No plans yet. Add a holiday, visit or celebration.</Empty>}
      </Card>
      <Card title="📞 Best time to call everyone" action="Plan" onAction={() => go('more', 'call')}>
        {win ? <Slot w={win} places={places} /> : <Empty>No time in the next 2 days when everyone is awake. Try the planner with fewer people.</Empty>}
      </Card>
      <Card title="💬 Family wall" action="Open" onAction={() => go('wall')}>
        {latest.map(p => <Post key={p.id} p={p} />)}
        {!latest.length && <Empty>Share news, a photo moment or a du’a request.</Empty>}
        <button className="btn ghost block" style={{ marginTop: 8 }} onClick={() => go('wall')}>Write a post</button>
      </Card>
      {potw && <Card title="📸 Photo of the week" action="Album" onAction={() => go('photos')}><img className="potw" src={potw.url} alt="" loading="lazy" />{potw.caption && <div className="sm muted" style={{ marginTop: 8 }}>{potw.caption}</div>}</Card>}
      {prefs.prayer && <PrayerCard place={myPlace} compact onMore={() => go('more', 'prayer')} />}
      <MoneyCard onMore={() => go('more', 'money')} />
    </div>
  </>;
}

function InstallTip() {
  const [hide, setHide] = useState(localStorage.getItem('fam_hideInstall') === '1');
  if (hide || isStandalone()) return null;
  const dismiss = () => { localStorage.setItem('fam_hideInstall', '1'); setHide(true); };
  return <div className="tip"><span className="e">📲</span><div className="grow"><b>Add Family to your Home Screen</b><div className="sm">{isIOS() ? 'In Safari tap Share ⬆︎ then “Add to Home Screen”. You’ll get notifications and it opens like an app.' : 'Open your browser menu ⋮ and tap “Install app” or “Add to Home screen”.'}</div></div><button className="x" onClick={dismiss}>✕</button></div>;
}

/* ================= FAMILY ================= */
export function Family({ places }) {
  useTick(30000);
  const { me, members, invite } = useStore(); const { open } = useSheet();
  const joined = members.filter(m => m.uid).length;
  return <>
    <div className="ch"><div className="h1">Family</div><button className="btn sm" onClick={() => open(<MemberForm />)}>+ Add person</button></div>
    {joined < members.length && <div className="tip" style={{ marginBottom: 14 }}><span className="e">💌</span><div className="grow"><b>{joined} of {members.length} have joined</b><div className="sm">Send the one-tap invite to the family WhatsApp group.</div><InviteButton className="btn sm" label="Invite on WhatsApp" /></div></div>}
    {places.map(p => { const w = wxFor(p); return <Card key={p.key} style={{ marginBottom: 14 }} title={<>{flag(p)} {p.city}{p.country && p.country !== p.city ? <span className="muted sm"> {p.country}</span> : null}</>}>
      <span className="pill pinned">{timeIn(p.tz)}{w ? ' · ' + wxIcon(w.code, w.day) + ' ' + temp(w.t) : ''}</span>
      {p.members.map(m => { const b = nextBirthday(m); return <div className="row" key={m.id}>
        <Avatar m={m} />
        <button className="grow left" onClick={() => open(<MemberForm member={m} />)}><div className="nm">{m.name}{me && m.id === me.id && <span className="pill" style={{ marginLeft: 6 }}>You</span>}{m.uid ? '' : <span className="muted sm"> · not joined yet</span>}</div>
          <div className="ds">{m.relation ? m.relation + ' · ' : ''}{b ? '🎂 ' + dmy(b.iso).slice(0, 5) + ' (' + (b.days === 0 ? 'today!' : b.days + ' days') + ')' : <span className="warn">Add birthday</span>}</div></button>
        {m.phone && <a className="btn sm ghost" href={'https://wa.me/' + m.phone.replace(/[^0-9]/g, '') + (!m.uid && invite ? '?text=' + encodeURIComponent(`Hi ${first(m.name)} 💚 Join our family app — one tap: ${inviteLink(invite)}`) : '')} target="_blank" rel="noopener">{m.uid ? 'WhatsApp' : 'Invite'}</a>}
      </div>; })}
    </Card>; })}
  </>;
}

/* ================= PLANS ================= */
export function Plans({ view, setView }) {
  const { members, events } = useStore(); const { open } = useSheet();
  if (view && view.startsWith('bday:')) return <BirthdayPage id={view.slice(5)} back={<button className="back" onClick={() => setView('birthdays')}>‹ Birthdays</button>} />;
  if (view && view.startsWith('trip:')) return <TripPage id={view.slice(5)} back={<button className="back" onClick={() => setView('events')}>‹ Plans</button>} />;
  const t = myToday();
  const up = events.filter(e => (e.end || e.start) >= t).sort((a, b) => a.start < b.start ? -1 : 1);
  const past = events.filter(e => (e.end || e.start) < t).sort((a, b) => a.start < b.start ? 1 : -1).slice(0, 6);
  const bds = members.map(nextBirthday).filter(Boolean).sort((a, b) => a.days - b.days);
  const miss = members.filter(m => !m.birthday);
  return <>
    <div className="ch"><div className="h1">Plans</div><button className="btn sm" onClick={() => open(<EventForm />)}>+ Add plan</button></div>
    <div className="seg"><button className={view !== 'birthdays' ? 'on' : ''} onClick={() => setView('events')}>Holidays & events</button><button className={view === 'birthdays' ? 'on' : ''} onClick={() => setView('birthdays')}>Birthdays</button></div>
    {view === 'birthdays' ? <>
      <Card>{bds.map(b => <BirthdayRow key={b.m.id} b={b} />)}{!bds.length && <Empty>No birthdays yet</Empty>}</Card>
      {miss.length > 0 && <Card title="Missing birthdays" style={{ marginTop: 14 }}>{miss.map(m => <div className="row" key={m.id}><Avatar m={m} /><div className="grow nm">{m.name}</div><button className="btn sm ghost" onClick={() => open(<MemberForm member={m} />)}>Add</button></div>)}</Card>}
    </> : <>
      <ImportCard />
      <Card>{up.map(e => <EventRow key={e.id} e={e} />)}{!up.length && <Empty>Nothing planned yet. Add a holiday, a visit, a wedding or Eid plans. Holidays and visits get their own planner for places, a day-by-day plan and an ideas board.</Empty>}</Card>
      {past.length > 0 && <Card title="Recent" style={{ marginTop: 14, opacity: .8 }}>{past.map(e => <EventRow key={e.id} e={e} />)}</Card>}
    </>}
  </>;
}

/* ================= PHOTOS ================= */
export function Photos() {
  const { photos, actions, members, me, isAdmin } = useStore(); const { open, close } = useSheet(); const toast = useToast();
  const [busy, setBusy] = useState(''); const [failed, setFailed] = useState([]); const [why, setWhy] = useState('');
  const list = photos.slice().sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt));
  async function onFiles(e) {
    const files = Array.from(e.target.files || []); e.target.value = ''; if (!files.length) return;
    const caption = files.length === 1 ? (window.prompt('Add a caption (optional)') || '') : '';
    await uploadAll(files, caption);
  }
  // Upload one at a time, retry each once (mobile data drops), keep going past failures, then offer "Retry"
  async function uploadAll(files, caption = '') {
    let ok = 0, firstId = '', undated = 0; const failed = []; let why = '';
    for (let i = 0; i < files.length; i++) {
      setBusy(`Uploading ${i + 1} of ${files.length}… keep the app open`);
      let done = false;
      for (let attempt = 0; attempt < 2 && !done; attempt++) {
        try {
          const taken = await photoDate(files[i]);   // read before resizing — resizing loses the date
          const id = await actions.uploadPhoto(await resize(files[i]), caption, taken, files.length > 1);
          if (!taken) undated++;
          if (!firstId) firstId = id; ok++; done = true;
        } catch (err) { const m = (err && err.message) || ''; why = /load failed|failed to fetch|network/i.test(m) ? 'the connection dropped' : m || 'unknown error'; if (attempt === 0) await new Promise(r => setTimeout(r, 1500)); }
      }
      if (!done) failed.push(files[i]);
    }
    if (ok > 1 && firstId) actions.announcePhotos(firstId, ok);   // one notification for the whole batch
    else if (ok === 1 && firstId && files.length > 1) actions.announcePhotos(firstId, 1);
    setBusy(''); setFailed(failed); setWhy(why);
    if (ok) toast(ok + (ok === 1 ? ' photo' : ' photos') + ' shared with the family 📸' + (failed.length ? ` · ${failed.length} failed` : '') + (undated ? ` · ${undated} without a date` : ''));
    else if (failed.length) toast('Photos could not be uploaded — see the message at the top');
  }
  function view(p) {
    const a = members.find(m => m.id === p.by);
    open(<PhotoViewer p={p} a={a} canDelete={isAdmin || (me && p.by === me.id)} onDelete={async () => { await actions.deletePhoto(p); close(); }} />);
  }
  const [drag, setDrag] = useState(false); const [picking, setPicking] = useState(false);
  const desktop = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const drop = e => { e.preventDefault(); setDrag(false); const f = Array.from(e.dataTransfer.files || []).filter(x => /^image\//.test(x.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(x.name)); if (f.length && !busy) uploadAll(f); };
  return <div onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={e => { if (e.currentTarget === e.target) setDrag(false); }} onDrop={drop} className={drag ? 'dropping' : ''}>
    {failed.length > 0 && !busy && <div className="tip" style={{ marginBottom: 12, borderColor: '#F3C2C2', background: '#FFF4F4' }}><span className="e">⚠️</span><div className="grow"><b>{failed.length} {failed.length === 1 ? 'photo' : 'photos'} didn’t upload</b><div className="sm">Reason: {why}. Check your signal, then retry — the others are already in.</div>
      <div className="acts" style={{ justifyContent: 'flex-start', marginTop: 6 }}><button className="btn sm" onClick={() => uploadAll(failed)}>Retry {failed.length}</button><button className="btn sm ghost" onClick={() => setFailed([])}>Dismiss</button></div></div></div>}
    <div className="ch"><div className="h1">Photos</div><label className="btn sm" onClick={() => { setPicking(true); setTimeout(() => setPicking(false), 180000); }}>{busy ? 'Uploading…' : '+ Add photos'}<input type="file" accept="image/*" multiple hidden onChange={e => { setPicking(false); onFiles(e); }} disabled={!!busy} /></label></div>
    {picking && !busy && <div className="tip"><span className="e">⏳</span><div className="grow"><b>After tapping ✓, give it a moment</b><div className="sm">Your iPhone first downloads the photos from iCloud and converts them. With 20+ photos this can take a minute, with no sign of progress. Tip: add 10 at a time.</div></div></div>}
    {desktop && !busy && <div className="sm muted" style={{ marginBottom: 10 }}>On a computer you can also drag photos straight onto this page.</div>}
    {busy && <div className="tip"><span className="e">⏳</span><div className="grow">{busy}</div></div>}
    {list.length ? <div className="photos">{list.map(p => <button key={p.id} className="ph" onClick={() => view(p)}><img src={p.url} alt="" loading="lazy" /></button>)}</div> : <Card><Empty>No photos yet. Be the first to share one! 📸</Empty></Card>}
  </div>;
}
export function PhotoViewer({ p: p0, a, canDelete, onDelete }) {
  const { close } = useSheet(); const { actions, photos } = useStore(); const toast = useToast();
  const p = photos.find(x => x.id === p0.id) || p0;
  const [conf, setConf] = useState(false); const [editDate, setEditDate] = useState(false); const [d, setD] = useState(p.takenAt || '');
  async function share() {
    const f = await photoFile(p.url);
    const r = await shareOut({ text: (p.caption ? p.caption + ' — ' : '') + 'from our family album 📸', file: f, title: 'Family photo' });
    if (r === 'whatsapp') toast('Opening WhatsApp…');
  }
  return <div className="viewer">
    <img src={p.url} alt="" />
    <div style={{ marginTop: 10 }}>{p.caption && <b>{p.caption}</b>}
      <div className="sm muted">{a ? a.name + ' · ' : ''}{p.takenAt ? '📅 Taken ' + dmy(p.takenAt) : 'Added ' + ago(tsMs(p.createdAt))}
        {canDelete && !editDate && <> · <button className="inl" onClick={() => setEditDate(true)}>{p.takenAt ? 'change date' : 'add the date it was taken'}</button></>}</div>
      {editDate && <div style={{ display: 'flex', gap: 8, marginTop: 8 }}><input className="f" type="date" value={d} max={myToday()} onChange={e => setD(e.target.value)} /><button className="btn sm" onClick={async () => { await actions.setPhotoDate(p.id, d); setEditDate(false); toast('Date saved — it will show in “On this day”'); }}>Save</button></div>}
    </div>
    <div className="acts">{canDelete && <><button className="btn danger" onClick={() => conf ? onDelete() : setConf(true)}>{conf ? 'Tap again to delete' : 'Delete'}</button><span className="sp" /></>}<button className="btn ghost" onClick={share}>Share</button><a className="btn ghost" href={p.url} target="_blank" rel="noopener">Download</a><button className="btn" onClick={close}>Close</button></div>
  </div>;
}

/* ================= WALL ================= */
export function Wall() {
  const { posts, actions, me } = useStore(); const toast = useToast();
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  const list = posts.slice().sort((a, b) => tsMs(b.createdAt) - tsMs(a.createdAt));
  return <>
    <div className="h1">Family wall</div><div className="muted" style={{ marginBottom: 12 }}>News, wishes, du’a requests and little moments</div>
    <Card style={{ marginBottom: 14 }}>
      <textarea value={text} onChange={e => setText(e.target.value)} maxLength={1000} placeholder={'What’s new' + (me ? ', ' + first(me.name) : '') + '?'} />
      <div className="acts"><button className="btn" disabled={busy || !text.trim()} onClick={async () => { setBusy(true); try { await actions.addPost(text.trim()); setText(''); toast('Posted — the family will be notified'); } catch (e) { toast('Could not post — check connection'); } setBusy(false); }}>Post</button></div>
    </Card>
    <Card>{list.map(p => <Post key={p.id} p={p} />)}{!list.length && <Empty>No posts yet</Empty>}</Card>
  </>;
}
