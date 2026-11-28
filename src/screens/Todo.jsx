import React, { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { Avatar, Card, Empty, useSheet, useToast } from '../ui.jsx';
import { resize, dmy, first, myToday, daysBetween, tsMs, ago } from '../util.js';

/* Shared family to-do list: anyone adds, assigns to someone, attaches a shop link or a photo. */
export const LISTS = { shop: ['🛒', 'Shopping'], gift: ['🎁', 'Gifts'], home: ['🏠', 'Home'], travel: ['✈️', 'Travel'], other: ['📌', 'Other'] };
const isUrl = s => /^https?:\/\/\S+$/i.test(String(s || '').trim());
export const firstUrl = s => { const m = String(s || '').match(/https?:\/\/[^\s]+/); return m ? m[0] : ''; };
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };

export function dueInfo(t) {
  if (!t.due || t.done) return null;
  const d = daysBetween(myToday(), t.due);
  return d < 0 ? { cls: 'hot', txt: 'Overdue · ' + dmy(t.due) } : d === 0 ? { cls: 'hot', txt: 'Today' } : d === 1 ? { cls: 'gold', txt: 'Tomorrow' } : { cls: '', txt: dmy(t.due) };
}

export default function Todo({ share, clearShare }) {
  const { todos, me } = useStore(); const { open } = useSheet();
  const [view, setView] = useState('all'); const [showDone, setShowDone] = useState(false);
  useEffect(() => { if (share) { open(<TodoForm share={share} />); clearShare(); } }, [share]);
  const mine = t => me && t.assignee === me.id;
  const filt = t => view === 'all' ? true : view === 'mine' ? mine(t) : t.list === view;
  const order = (a, b) => (a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : tsMs(b.createdAt) - tsMs(a.createdAt);
  const openList = todos.filter(t => !t.done && filt(t)).sort(order);
  const done = todos.filter(t => t.done && filt(t)).sort((a, b) => tsMs(b.doneAt) - tsMs(a.doneAt)).slice(0, 30);
  const nMine = todos.filter(t => !t.done && mine(t)).length;
  const used = Object.keys(LISTS).filter(k => todos.some(t => !t.done && t.list === k));
  return <>
    <div className="ch"><div className="h1">To-do</div><button className="btn sm" onClick={() => open(<TodoForm />)}>+ Add</button></div>
    <div className="chips" style={{ marginBottom: 12 }}>
      <button className={'chip' + (view === 'all' ? ' on' : '')} onClick={() => setView('all')}>All</button>
      <button className={'chip' + (view === 'mine' ? ' on' : '')} onClick={() => setView('mine')}>👤 For me{nMine ? ' · ' + nMine : ''}</button>
      {used.map(k => <button key={k} className={'chip' + (view === k ? ' on' : '')} onClick={() => setView(k)}>{LISTS[k][0]} {LISTS[k][1]}</button>)}
    </div>
    <Card>
      {openList.map(t => <TodoRow key={t.id} t={t} />)}
      {!openList.length && <Empty>{view === 'mine' ? 'Nothing assigned to you 🎉' : 'All done! Add something the family needs — shopping, a gift idea with a link, or a job for someone.'}</Empty>}
    </Card>
    {done.length > 0 && <div style={{ marginTop: 12 }}>
      <button className="lk" onClick={() => setShowDone(!showDone)}>{showDone ? '▾' : '▸'} Done ({done.length})</button>
      {showDone && <Card style={{ marginTop: 8, opacity: .85 }}>{done.map(t => <TodoRow key={t.id} t={t} />)}</Card>}
    </div>}
    <div className="sm muted" style={{ marginTop: 14 }}>Tip: on Android you can share a link straight from Amazon or any website into Family. On iPhone, copy the link and paste it when adding.</div>
  </>;
}

export function TodoRow({ t, big }) {
  const { members, me, actions } = useStore(); const { open } = useSheet(); const toast = useToast();
  const who = members.find(m => m.id === t.assignee), by = members.find(m => m.id === t.by), doneBy = members.find(m => m.id === t.doneBy);
  const L = LISTS[t.list] || LISTS.other, due = dueInfo(t);
  return <div className={'todo' + (t.done ? ' done' : '') + (big ? ' big' : '')}>
    <button className={'tick' + (t.done ? ' on' : '')} aria-label={t.done ? 'Mark not done' : 'Mark done'} onClick={() => actions.toggleTodo(t).then(() => !t.done && toast('Done ✅' + (t.by !== (me && me.id) && by ? ' — ' + first(by.name) + ' will be told' : ''))).catch(() => toast('Could not update — check connection'))}>{t.done ? '✓' : ''}</button>
    <button className="grow left" onClick={() => open(<TodoForm item={t} />)}>
      <div className="nm">{t.title}</div>
      <div className="ds">{L[0]} {L[1]}{who ? <> · <Avatar m={who} size={16} /> {first(who.name)}</> : ''}{due ? <> · <span className={'pill ' + due.cls} style={{ padding: '2px 8px' }}>{due.txt}</span></> : ''}{t.done && doneBy ? ' · done by ' + first(doneBy.name) + (t.doneAt ? ' ' + ago(tsMs(t.doneAt)) : '') : ''}{!t.done && by && !big ? ' · from ' + first(by.name) : ''}</div>
      {t.note && !big && <div className="ds" style={{ whiteSpace: 'pre-wrap' }}>{t.note}</div>}
    </button>
    {(t.link || t.pic) && <div className="att">
      {t.pic && <a href={t.pic} target="_blank" rel="noopener"><img src={t.pic} alt="" loading="lazy" /></a>}
      {t.link && <a className="lp" href={t.link} target="_blank" rel="noopener">{t.linkImg && <img src={t.linkImg} alt="" loading="lazy" referrerPolicy="no-referrer" />}<span><b>{t.linkTitle || host(t.link)}</b><small>{host(t.link)} ↗</small></span></a>}
    </div>}
    {!t.done && !t.assignee && !big && <button className="btn sm ghost take" onClick={() => actions.takeTodo(t).then(() => toast('It’s yours 👍'))}>I’ll do it</button>}
  </div>;
}

export function TodoForm({ item, share }) {
  const { actions, members, me, isAdmin } = useStore(); const { close } = useSheet(); const toast = useToast();
  const sharedLink = share ? (isUrl(share.url) ? share.url : firstUrl(share.text)) : '';
  const own = !item || isAdmin || (me && item.by === me.id);
  const [f, setF] = useState(item ? { ...item } : { title: share ? (share.title || '').slice(0, 120) : '', list: sharedLink ? 'gift' : 'shop', assignee: '', due: '', note: '', link: sharedLink, linkTitle: '', linkImg: '', pic: '' });
  const [file, setFile] = useState(null); const [busy, setBusy] = useState(false); const [peek, setPeek] = useState(''); const [conf, setConf] = useState(false);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  async function preview(link) {
    if (!isUrl(link)) return;
    setPeek('Getting preview…');
    try { const r = await actions.linkInfo(link.trim()); setF(x => ({ ...x, linkTitle: r.title || '', linkImg: r.image || '', title: x.title || (r.title || '').slice(0, 120) })); setPeek(r.title || r.image ? '' : 'No preview from ' + (r.site || 'this site') + ' — the link still works.'); }
    catch (e) { setPeek(''); }
  }
  useEffect(() => { if (sharedLink && !item) preview(sharedLink); }, []);
  async function save() {
    const title = f.title.trim() || f.linkTitle;
    if (!title) return toast('What needs doing?');
    if (f.link && !isUrl(f.link.trim())) return toast('The link should start with https://');
    setBusy(true);
    try {
      const pic = file ? await actions.uploadImage(await resize(file)) : f.pic || '';
      const d = { title: title.slice(0, 160), list: f.list, assignee: f.assignee || '', due: f.due || '', note: (f.note || '').trim(), link: (f.link || '').trim(), linkTitle: f.linkTitle || '', linkImg: f.linkImg || '', pic };
      if (item) await actions.editTodo(item.id, d, d.assignee && d.assignee !== item.assignee);
      else await actions.addTodo(d);
      const who = members.find(m => m.id === d.assignee);
      close(); toast(item ? 'Saved' : who && (!me || who.id !== me.id) ? first(who.name) + ' will get a notification' : 'Added — the family can see it');
    } catch (e) { toast('Could not save — ' + (e.code || 'try again')); setBusy(false); }
  }
  if (item && !own) return <div><h2>{item.title}</h2>
    {item.note && <p style={{ whiteSpace: 'pre-wrap' }}>{item.note}</p>}
    <p className="muted sm">Only the person who added this, or an admin, can change it. You can tick it off from the list.</p>
    <div className="acts"><button className="btn" onClick={close}>OK</button></div></div>;
  return <div>
    <h2>{item ? 'Edit to-do' : 'Add a to-do'}</h2>
    <label className="l">What</label>
    <input className="f" value={f.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Buy a LEGO Duplo set for Eli’s birthday" maxLength={160} />
    <label className="l">List</label>
    <div className="chips">{Object.entries(LISTS).map(([k, c]) => <button type="button" key={k} className={'chip' + (f.list === k ? ' on' : '')} onClick={() => set('list', k)}>{c[0]} {c[1]}</button>)}</div>
    <label className="l">Who should do it</label>
    <div className="chips">
      <button type="button" className={'chip' + (!f.assignee ? ' on' : '')} onClick={() => set('assignee', '')}>Anyone</button>
      {members.map(m => <button type="button" key={m.id} className={'chip' + (f.assignee === m.id ? ' on' : '')} onClick={() => set('assignee', m.id)}><Avatar m={m} size={20} />{first(m.name)}{me && m.id === me.id ? ' (me)' : ''}</button>)}
    </div>
    <div className="pair">
      <div><label className="l">By when (optional)</label><input className="f" type="date" value={f.due} onChange={e => set('due', e.target.value)} /></div>
      <div><label className="l">Photo (optional)</label><label className="btn ghost block">{file ? '✓ Photo' : f.pic ? 'Change photo' : 'Add photo'}<input type="file" accept="image/*" hidden onChange={e => setFile(e.target.files && e.target.files[0])} /></label></div>
    </div>
    <label className="l">Link (optional) — Amazon, any shop or website</label>
    <input className="f" value={f.link} onChange={e => { set('link', e.target.value); set('linkTitle', ''); set('linkImg', ''); }} onBlur={e => preview(e.target.value)} onPaste={e => { const v = e.clipboardData.getData('text'); setTimeout(() => preview(firstUrl(v) || v), 0); }} placeholder="Paste a link: https://…" inputMode="url" />
    {peek && <div className="sm muted" style={{ marginTop: 6 }}>{peek}</div>}
    {f.link && (f.linkTitle || f.linkImg) && <div className="att" style={{ marginTop: 8 }}><span className="lp">{f.linkImg && <img src={f.linkImg} alt="" referrerPolicy="no-referrer" />}<span><b>{f.linkTitle || host(f.link)}</b><small>{host(f.link)}</small></span></span></div>}
    <label className="l">Notes (optional)</label>
    <textarea value={f.note} onChange={e => set('note', e.target.value)} maxLength={500} placeholder="Size, colour, budget, where to get it…" style={{ minHeight: 70 }} />
    <div className="acts">
      {item && <><button className="btn danger" onClick={async () => { if (!conf) return setConf(true); await actions.deleteTodo(item.id); close(); }}>{conf ? 'Tap again to delete' : 'Delete'}</button><span className="sp" /></>}
      <button className="btn ghost" onClick={close}>Cancel</button>
      <button className="btn" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
    </div>
  </div>;
}
