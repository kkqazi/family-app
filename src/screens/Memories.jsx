import React from 'react';
import { useStore } from '../store.jsx';
import { useSheet, useTick } from '../ui.jsx';
import { myToday, daysBetween, dmy, tsMs, MONTHS } from '../util.js';
import { PhotoViewer } from './Main.jsx';

/* "On this day": photos taken on today's date in past years.
 * Nothing today → this week in past years → a random older memory (same one all day). */
export function pickMemory(photos, today) {
  const y = +today.slice(0, 4), md = today.slice(5);
  const old = photos.filter(p => p.takenAt && +p.takenAt.slice(0, 4) < y);
  if (!old.length) return null;
  const exact = old.filter(p => p.takenAt.slice(5) === md);
  if (exact.length) return { kind: 'day', list: exact };
  const near = old.filter(p => { const d = Math.abs(daysBetween(y + '-' + p.takenAt.slice(5), today)); return d > 0 && d <= 3; });
  if (near.length) return { kind: 'week', list: near };
  const seed = +today.replace(/-/g, '');
  return { kind: 'random', list: [old.slice().sort((a, b) => (a.id < b.id ? -1 : 1))[seed % old.length]] };
}

export function OnThisDay() {
  useTick(3600000);
  const { photos, members, me, isAdmin, actions } = useStore(); const { open, close } = useSheet();
  const today = myToday(), mem = pickMemory(photos, today);
  if (!mem) return isAdmin && photos.length < 40 ? <div className="tip" style={{ marginBottom: 14 }}><span className="e">📸</span><div className="grow"><b>Add some old family photos</b><div className="sm">They’ll pop up here on the day they were taken, years later — “3 years ago today”.</div></div></div> : null;
  const p = mem.list[(+today.slice(8)) % mem.list.length], yrs = +today.slice(0, 4) - +p.takenAt.slice(0, 4);
  const label = mem.kind === 'day' ? `${yrs} ${yrs === 1 ? 'year' : 'years'} ago today` : mem.kind === 'week' ? `This week, ${yrs} ${yrs === 1 ? 'year' : 'years'} ago` : `A memory from ${MONTHS[+p.takenAt.slice(5, 7) - 1]} ${p.takenAt.slice(0, 4)}`;
  const view = () => { const a = members.find(m => m.id === p.by); open(<PhotoViewer p={p} a={a} canDelete={isAdmin || (me && p.by === me.id)} onDelete={async () => { await actions.deletePhoto(p); close(); }} />); };
  return <button className="otd" style={{ marginBottom: 14 }} onClick={view}>
    <img src={p.url} alt="" loading="lazy" />
    <div className="cap"><b>📸 {label}</b><span className="sm">{p.caption || dmy(p.takenAt)}{mem.list.length > 1 ? ` · +${mem.list.length - 1} more` : ''}</span></div>
  </button>;
}
