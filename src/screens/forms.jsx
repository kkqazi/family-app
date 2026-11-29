import React, { useEffect, useRef, useState } from 'react';
import { searchCity } from '../ext.js';
import { useStore } from '../store.jsx';
import { useSheet, useToast, Avatar } from '../ui.jsx';
import { MONTHS, pad, myToday, EVENT_TYPES, first } from '../util.js';

export function CityPicker({ value, onChange }) {
  const [q, setQ] = useState(value ? value.city : ''); const [res, setRes] = useState([]); const [err, setErr] = useState('');
  const t = useRef();
  useEffect(() => () => clearTimeout(t.current), []);
  return <div>
    <input className="f" value={q} placeholder="Search a city, e.g. Dallas, Riyadh, Lahore" onChange={e => {
      const v = e.target.value; setQ(v); clearTimeout(t.current); setErr('');
      if (v.trim().length < 2) { setRes([]); return; }
      t.current = setTimeout(() => searchCity(v.trim()).then(r => { setRes(r); if (!r.length) setErr('No match'); }).catch(() => setErr('City search needs internet')), 350);
    }} />
    {res.map((r, i) => <button type="button" key={i} className="res" onClick={() => { onChange(r); setQ(r.city); setRes([]); }}>{r.city}{r.region ? ', ' + r.region : ''} · {r.country}</button>)}
    {err && <div className="muted sm" style={{ marginTop: 6 }}>{err}</div>}
    {value && !res.length && <div className="muted sm" style={{ marginTop: 6 }}>✓ {value.city}, {value.country} · {value.tz}</div>}
  </div>;
}

// square, centre-cropped profile picture (480px JPEG)
export function squareJpeg(file, size = 480) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), img = new Image();
    img.onload = () => { const w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h), c = document.createElement('canvas'); c.width = c.height = Math.min(size, s);
      c.getContext('2d').drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => b ? res(b) : rej(new Error('encode')), 'image/jpeg', 0.86); };
    img.onerror = () => rej(new Error('decode')); img.src = u;
  });
}
export function PicEditor({ member: m0 }) {
  const { actions, members } = useStore(); const member = members.find(x => x.id === m0.id) || m0; const toast = useToast(); const [busy, setBusy] = useState(false);
  async function pick(e) {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    setBusy(true);
    try { const url = await actions.uploadImage(await squareJpeg(f)); await actions.setPic(member.id, url); toast('Picture updated'); }
    catch (err) { toast('Could not upload the picture — try again'); }
    setBusy(false);
  }
  return <div className="picedit">
    <Avatar m={member} size={64} />
    <label className="btn sm ghost">{busy ? 'Uploading…' : member.pic ? 'Change picture' : 'Add picture'}<input type="file" accept="image/*" hidden onChange={pick} disabled={busy} /></label>
    {member.pic && !busy && <button className="btn sm link" onClick={() => actions.setPic(member.id, '').then(() => toast('Picture removed'))}>Remove</button>}
  </div>;
}

export function MemberForm({ member }) {
  const { actions, isAdmin, user } = useStore(); const { close } = useSheet(); const toast = useToast();
  const m = member || {};
  const b = (m.birthday || '').split('-');
  const [name, setName] = useState(m.name || ''); const [city, setCity] = useState(m.tz ? { city: m.city, country: m.country, cc: m.cc, lat: m.lat, lon: m.lon, tz: m.tz } : null);
  const [bd, setBd] = useState(b[2] ? String(+b[2]) : ''); const [bm, setBm] = useState(b[1] || ''); const [by, setBy] = useState(b[0] && b[0] !== '0000' ? b[0] : '');
  const [rel, setRel] = useState(m.relation || ''); const [phone, setPhone] = useState(m.phone || ''); const [conf, setConf] = useState(false); const [busy, setBusy] = useState(false);
  const canEdit = !member || isAdmin || m.uid === user.uid;
  if (!canEdit) return <div><h2>{m.name}</h2><p className="muted">Only family admins can edit other people’s details. Ask Khurram if something needs changing.</p><div className="acts"><button className="btn" onClick={close}>OK</button></div></div>;
  async function save() {
    if (!name.trim()) return toast('Add a name');
    if (!city) return toast('Search and pick a city');
    const birthday = bd && bm ? (by && +by > 1900 ? by : '0000') + '-' + bm + '-' + pad(+bd) : '';
    setBusy(true);
    try { await actions.saveMember({ id: m.id, name: name.trim(), ...city, birthday, relation: rel.trim(), phone: phone.trim() }); close(); toast(member ? 'Saved' : 'Welcome, ' + first(name) + ' 👋'); }
    catch (e) { toast('Could not save — ' + (e.code || 'try again')); setBusy(false); }
  }
  return <div>
    <h2>{member ? 'Edit ' + first(m.name) : 'Add a family member'}</h2>
    {member && <><label className="l">Profile picture</label><PicEditor member={m} /></>}
    <label className="l">Name</label><input className="f" value={name} onChange={e => setName(e.target.value)} />
    <label className="l">City</label><CityPicker value={city} onChange={setCity} />
    <label className="l">Birthday (year optional)</label>
    <div className="three">
      <select className="f" value={bd} onChange={e => setBd(e.target.value)}><option value="">Day</option>{Array.from({ length: 31 }, (_, i) => <option key={i}>{i + 1}</option>)}</select>
      <select className="f" value={bm} onChange={e => setBm(e.target.value)}><option value="">Month</option>{MONTHS.map((n, i) => <option key={i} value={pad(i + 1)}>{n}</option>)}</select>
      <input className="f" type="number" inputMode="numeric" placeholder="Year" value={by} onChange={e => setBy(e.target.value)} />
    </div>
    <div className="pair">
      <div><label className="l">Relation</label><input className="f" value={rel} onChange={e => setRel(e.target.value)} placeholder="e.g. Cousin" /></div>
      <div><label className="l">WhatsApp number</label><input className="f" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+44…" inputMode="tel" /></div>
    </div>
    <div className="acts">
      {member && isAdmin && m.uid !== user.uid && <><button className="btn danger" onClick={async () => { if (!conf) return setConf(true); await actions.deleteMember(m.id); close(); }}>{conf ? 'Tap again to remove' : 'Remove'}</button><span className="sp" /></>}
      <button className="btn ghost" onClick={close}>Cancel</button>
      <button className="btn" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
    </div>
  </div>;
}

export function EventForm({ event }) {
  const { actions, members, isAdmin, me } = useStore(); const { close, open } = useSheet(); const toast = useToast();
  const e0 = event || { type: 'holiday', title: '', start: myToday(), end: '', place: '', who: [], notes: '' };
  const [f, setF] = useState(e0); const [conf, setConf] = useState(false);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const canEdit = !event || isAdmin || (me && event.by === me.id);
  async function save() {
    if (!f.title.trim() || !f.start) return toast('Add a title and a start date');
    if (f.end && f.end < f.start) return toast('End date is before the start');
    try {
      const id = await actions.saveEvent({ ...f, title: f.title.trim() }); close(); toast(event ? 'Saved' : 'Saved — the family will be notified');
      if (!event && (f.type === 'holiday' || f.type === 'visit')) window.dispatchEvent(new CustomEvent('fam:go', { detail: { tab: 'plans', view: 'trip:' + id } }));
    } catch (e) { toast('Could not save — ' + (e.code || 'try again')); }
  }
  return <div>
    <h2>{event ? (canEdit ? 'Edit plan' : f.title) : 'Add a plan'}</h2>
    <fieldset disabled={!canEdit} style={{ border: 0, padding: 0, margin: 0 }}>
      <label className="l">Type</label>
      <select className="f" value={f.type} onChange={e => set('type', e.target.value)}>{Object.keys(EVENT_TYPES).map(k => <option key={k} value={k}>{EVENT_TYPES[k][0]} {EVENT_TYPES[k][1]}</option>)}</select>
      <label className="l">Title</label><input className="f" value={f.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Arij visiting England" />
      <div className="pair">
        <div><label className="l">From</label><input className="f" type="date" value={f.start} onChange={e => set('start', e.target.value)} /></div>
        <div><label className="l">To (optional)</label><input className="f" type="date" value={f.end || ''} onChange={e => set('end', e.target.value)} /></div>
      </div>
      <label className="l">Where (optional)</label><input className="f" value={f.place} onChange={e => set('place', e.target.value)} />
      <label className="l">Who</label>
      <div className="chips">{members.map(m => { const on = (f.who || []).includes(m.id); return <button type="button" key={m.id} className={'chip' + (on ? ' on' : '')} onClick={() => set('who', on ? f.who.filter(x => x !== m.id) : [...(f.who || []), m.id])}><Avatar m={m} size={20} />{first(m.name)}</button>; })}</div>
      <label className="l">Notes (optional)</label><textarea value={f.notes || ''} onChange={e => set('notes', e.target.value)} maxLength={300} />
    </fieldset>
    <div className="acts">
      {event && canEdit && <><button className="btn danger" onClick={async () => {
        if (event.type === 'holiday' || event.type === 'visit') { const { DeleteTrip } = await import('./Trip.jsx'); return open(<DeleteTrip trip={event} />); }
        if (!conf) return setConf(true); await actions.deleteEvent(event.id); close(); toast('Plan deleted');
      }}>{conf ? 'Tap again to delete' : 'Delete'}</button><span className="sp" /></>}
      <button className="btn ghost" onClick={close}>{canEdit ? 'Cancel' : 'Close'}</button>
      {canEdit && <button className="btn" onClick={save}>Save</button>}
    </div>
  </div>;
}
