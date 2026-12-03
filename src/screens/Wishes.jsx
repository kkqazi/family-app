import React, { useEffect, useState } from 'react';
import { useStore } from '../store.jsx';
import { Avatar, Card, Empty, useSheet, useToast } from '../ui.jsx';
import { resize, dmy, first, parts, MY_TZ, daysBetween, parseISO, DAYS, tsMs, initials } from '../util.js';
import { shareOut, makeCard, inviteLink } from '../share.js';

/* Group birthday wishes.
 * Everyone adds a message, photo or short video before the day; the birthday person (or their parents,
 * for little ones) opens them all together on the day — in the birthday person's own time zone. */

export const openBirthday = id => window.dispatchEvent(new CustomEvent('fam:go', { detail: { tab: 'plans', view: 'bday:' + id } }));

// Which birthday are we collecting for: the one just gone (up to 30 days ago) or the next one
export function wishDay(m) {
  if (!m || !m.birthday) return null;
  const md = m.birthday.slice(5), today = parts(m.tz || MY_TZ).iso, y = +today.slice(0, 4);
  const fix = iso => (iso.slice(5) === '02-29' && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) ? iso.slice(0, 5) + '02-28' : iso;
  const thisYear = fix(y + '-' + md);
  if (thisYear <= today && daysBetween(thisYear, today) <= 30) return { day: thisYear, open: true, days: -daysBetween(thisYear, today) };
  const next = thisYear >= today ? thisYear : fix((y + 1) + '-' + md);
  return { day: next, open: next <= today, days: daysBetween(today, next) };
}
const ageOn = (m, day) => m.birthday && m.birthday.slice(0, 4) !== '0000' ? +day.slice(0, 4) - +m.birthday.slice(0, 4) : null;
const weekday = iso => DAYS[parseISO(iso).getDay()];

export default function BirthdayPage({ id, back }) {
  const { members, wishes, me, invite } = useStore(); const { open } = useSheet(); const toast = useToast();
  const m = members.find(x => x.id === id);
  if (!m) return <>{back}<Card><Empty>This person isn’t in the family list any more.</Empty></Card></>;
  const w = wishDay(m);
  if (!w) return <>{back}<Card><Empty>{first(m.name)}’s birthday isn’t saved yet. Add it in Family → tap {first(m.name)}.</Empty></Card></>;
  const list = wishes.filter(x => x.for === m.id && x.day === w.day).sort((a, b) => tsMs(a.createdAt) - tsMs(b.createdAt));
  const isMe = me && me.id === m.id, mine = list.filter(x => me && x.by === me.id);
  const authors = [...new Set(list.map(x => x.by))].map(b => members.find(x => x.id === b)).filter(Boolean);
  const age = ageOn(m, w.day), nm = first(m.name);
  const past = Object.entries(wishes.filter(x => x.for === m.id && x.day < w.day).reduce((a, x) => ((a[x.day] = a[x.day] || []).push(x), a), {})).sort((a, b) => b[0] < a[0] ? -1 : 1);

  async function share() {
    const card = await makeCard({ emoji: '🎂', title: age ? `${nm} turns ${age}!` : `${nm}’s birthday`, line: `${weekday(w.day)} ${dmy(w.day)}`, sub: w.open ? 'Send your birthday wishes 💚' : 'Leave a wish — it stays a surprise until the day', pic: m.pic, initials: initials(m.name), color: m.color });
    const text = w.open ? `🎂 It’s ${nm}’s birthday! Send a wish in our family app:` : `🎂 ${nm}${age ? ' turns ' + age : '’s birthday is'} on ${weekday(w.day)} ${dmy(w.day)}! Leave a birthday wish in our family app — it stays a surprise until the day:`;
    const r = await shareOut({ text, url: inviteLink(invite, 'bday:' + m.id), file: card, title: nm + '’s birthday' });
    if (r === 'whatsapp') toast('Opening WhatsApp…');
  }

  return <>
    {back}
    <div className="trip-hero bday-hero">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}><Avatar m={m} size={72} ring /><div>
        <h1>{age ? `${nm} turns ${age}` : `${nm}’s birthday`} 🎂</h1>
        <div className="sm">{weekday(w.day)} {dmy(w.day)} · {w.open ? (w.days === 0 ? 'Today! 🎉' : 'was ' + (-w.days === 1 ? 'yesterday' : -w.days + ' days ago')) : w.days === 1 ? 'Tomorrow' : 'in ' + w.days + ' days'}</div>
      </div></div>
      <div className="acts">
        {!isMe && <button className="btn sm" style={{ background: '#fff', color: 'var(--teal)' }} onClick={() => open(<WishForm m={m} day={w.day} />)}>🎁 {w.open ? 'Send a wish' : 'Add your wish'}</button>}
        <button className="btn sm ghost" onClick={share}>Share to WhatsApp</button>
      </div>
    </div>

    {w.open ? <>
      {list.length > 0 && <button className="reveal-btn" onClick={() => open(<Reveal m={m} list={list} day={w.day} />, { full: true })}>🎉 Open {list.length} {list.length === 1 ? 'wish' : 'wishes'}</button>}
      <Card title={`Wishes for ${nm} · ${list.length}`}>
        {list.map(x => <WishTile key={x.id} w={x} />)}
        {!list.length && <Empty>No wishes yet — be the first 🎁</Empty>}
      </Card>
    </> : <>
      <Card>
        <div className="secret">
          <span className="e">🎁</span>
          <div><b>{list.length ? `${list.length} ${list.length === 1 ? 'wish is' : 'wishes are'} waiting` : 'No wishes yet'}</b>
            <div className="sm muted">{isMe ? 'Your family is preparing something 🤫 — it opens on your birthday.' : `They stay secret until ${weekday(w.day)} ${dmy(w.day)}, then ${nm} opens them all together.`}</div></div>
        </div>
        {!isMe && authors.length > 0 && <div className="chips" style={{ marginTop: 10 }}>{authors.map(a => <span key={a.id} className="chip"><Avatar m={a} size={20} />{first(a.name)}</span>)}</div>}
        {!isMe && <div className="sm muted" style={{ marginTop: 10 }}>Tip: tap <b>Share to WhatsApp</b> so cousins who haven’t joined yet can add theirs.</div>}
      </Card>
      {mine.length > 0 && <Card title="Your wish (only you can see it until the day)" style={{ marginTop: 14 }}>{mine.map(x => <WishTile key={x.id} w={x} />)}</Card>}
    </>}

    {past.length > 0 && <Card title="Past birthdays" style={{ marginTop: 14 }}>
      {past.map(([d, l]) => <button key={d} className="row btnrow" onClick={() => open(<Reveal m={m} list={l} day={d} />, { full: true })}><span className="av ic">🎂</span><div className="grow"><div className="nm">{d.slice(0, 4)}{ageOn(m, d) ? ' · turned ' + ageOn(m, d) : ''}</div><div className="ds">{l.length} {l.length === 1 ? 'wish' : 'wishes'}</div></div><span className="pill">Open</span></button>)}
    </Card>}
  </>;
}

function Media({ w, big }) {
  const [bad, setBad] = useState(false);
  return <>
    {w.pic && <img className="wpic" src={w.pic} alt="" loading="lazy" />}
    {w.video && !bad && <video className="wvid" src={w.video} controls playsInline preload="metadata" onError={() => setBad(true)} autoPlay={!!big} />}
    {w.video && bad && <a className="btn ghost sm" href={w.video} target="_blank" rel="noopener" style={{ margin: '8px 0' }}>▶︎ This phone can’t play the video here — open it</a>}
  </>;
}

function WishTile({ w }) {
  const { members, me, isAdmin, actions } = useStore(); const { open } = useSheet(); const [conf, setConf] = useState(false);
  const a = members.find(x => x.id === w.by), can = isAdmin || (me && w.by === me.id);
  return <div className="wish">
    <Media w={w} />
    {w.text && <div className="tx">{w.text}</div>}
    <div className="by"><Avatar m={a} size={22} />{a ? a.name : 'Someone'}
      {can && <span className="x"><button onClick={() => open(<WishForm m={members.find(x => x.id === w.for)} day={w.day} wish={w} />)}>✏️</button> <button onClick={async () => { if (!conf) return setConf(true); await actions.deleteWish(w); }}>{conf ? 'Delete?' : '✕'}</button></span>}
    </div>
  </div>;
}

export function WishForm({ m, day, wish }) {
  const { actions } = useStore(); const { close } = useSheet(); const toast = useToast();
  const [text, setText] = useState(wish ? wish.text : ''); const [pic, setPic] = useState(null); const [vid, setVid] = useState(null);
  const [dropPic, setDropPic] = useState(false); const [dropVid, setDropVid] = useState(false);
  const [busy, setBusy] = useState(''); const nm = first(m.name);
  async function save() {
    if (!text.trim() && !pic && !vid && !(wish && ((wish.pic && !dropPic) || (wish.video && !dropVid)))) return toast('Write a message, or add a photo or video');
    if (vid && vid.size > 95 * 1024 * 1024) return toast('That video is too big — keep it under about a minute');
    try {
      let p = wish && !dropPic ? wish.pic : '', v = wish && !dropVid ? wish.video : '', vt = wish && !dropVid ? wish.videoType : '';
      if (pic) { setBusy('Uploading photo…'); p = await actions.uploadImage(await resize(pic)); }
      if (vid) { setBusy('Uploading video… this can take a minute'); const r = await actions.uploadMedia(vid); v = r.url; vt = r.type; }
      setBusy('Saving…');
      if (wish) await actions.editWish(wish.id, { text: text.trim(), pic: p, video: v, videoType: vt });
      else await actions.addWish({ for: m.id, day, text: text.trim(), pic: p, video: v, videoType: vt });
      close(); toast(wish ? 'Saved' : `Your wish for ${nm} is saved 🎁`);
    } catch (e) { toast('Could not save — ' + (e.message || 'check your connection')); setBusy(''); }
  }
  return <div>
    <h2>🎁 {wish ? 'Edit your wish' : `A wish for ${nm}`}</h2>
    <textarea value={text} onChange={e => setText(e.target.value)} maxLength={1500} placeholder={`Happy birthday ${nm}! …`} style={{ minHeight: 110 }} />
    <div className="pair">
      <div><label className="l">Photo (optional)</label>
        <label className="btn ghost block">{pic ? '✓ Photo' : wish && wish.pic && !dropPic ? 'Change photo' : '📷 Add photo'}<input type="file" accept="image/*" hidden onChange={e => setPic(e.target.files && e.target.files[0])} /></label>
        {wish && wish.pic && !dropPic && !pic && <button className="btn sm link" onClick={() => setDropPic(true)}>Remove photo</button>}</div>
      <div><label className="l">Video (optional)</label>
        <label className="btn ghost block">{vid ? '✓ Video' : wish && wish.video && !dropVid ? 'Change video' : '🎥 Add video'}<input type="file" accept="video/*" hidden onChange={e => setVid(e.target.files && e.target.files[0])} /></label>
        {wish && wish.video && !dropVid && !vid && <button className="btn sm link" onClick={() => setDropVid(true)}>Remove video</button>}</div>
    </div>
    <div className="sm muted" style={{ marginTop: 8 }}>A short video (10–30 seconds) works best. Your wish stays secret until the birthday.</div>
    {busy && <div className="tip" style={{ marginTop: 10 }}><span className="e">⏳</span><div className="grow">{busy}</div></div>}
    <div className="acts"><button className="btn ghost" onClick={close} disabled={!!busy}>Cancel</button><button className="btn" onClick={save} disabled={!!busy}>{busy ? 'Please wait…' : wish ? 'Save' : 'Save my wish'}</button></div>
  </div>;
}

// Full-screen "opening the presents" moment
export function Reveal({ m, list, day }) {
  const { members } = useStore(); const { close } = useSheet();
  const [i, setI] = useState(-1); const nm = first(m.name), age = ageOn(m, day);
  useEffect(() => { const k = e => { if (e.key === 'ArrowRight') setI(x => Math.min(x + 1, list.length - 1)); if (e.key === 'ArrowLeft') setI(x => Math.max(x - 1, -1)); if (e.key === 'Escape') close(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [list.length]);
  const w = list[i], a = w && members.find(x => x.id === w.by);
  return <div className="reveal" onClick={e => { if (e.target.closest('video,a,button')) return; const r = e.currentTarget.getBoundingClientRect(); setI(x => e.clientX - r.left < r.width / 3 ? Math.max(x - 1, -1) : Math.min(x + 1, list.length - 1)); }}>
    <button className="rx" onClick={close} aria-label="Close">✕</button>
    <div className="dots">{[-1, ...list.map((_, k) => k)].map(k => <span key={k} className={k === i ? 'on' : ''} />)}</div>
    {i === -1 ? <div className="rslide">
      <Confetti />
      <Avatar m={m} size={140} ring />
      <h1>Happy birthday, {nm}! 🎂</h1>
      <p>{age ? `${age} today · ` : ''}{list.length} {list.length === 1 ? 'wish' : 'wishes'} from your family</p>
      <button className="btn" onClick={() => setI(0)}>Open them 🎁</button>
    </div> : <div className="rslide" key={w.id}>
      <div className="rfrom"><Avatar m={a} size={44} ring /><b>{a ? a.name : 'Someone'}</b></div>
      <Media w={w} big />
      {w.text && <div className="rtext">{w.text}</div>}
      <div className="rnav"><button className="btn ghost" disabled={i <= -1} onClick={() => setI(i - 1)}>‹</button><span>{i + 1} / {list.length}</span>{i < list.length - 1 ? <button className="btn" onClick={() => setI(i + 1)}>Next ›</button> : <button className="btn" onClick={close}>Done 💚</button>}</div>
    </div>}
  </div>;
}

function Confetti() {
  const bits = Array.from({ length: 36 }, (_, k) => ({ l: (k * 53) % 100, d: (k % 7) * .35, s: 18 + (k * 7) % 16, e: ['🎉', '🎈', '✨', '🎊', '💚', '⭐'][k % 6] }));
  return <div className="confetti" aria-hidden="true">{bits.map((b, k) => <span key={k} style={{ left: b.l + '%', animationDelay: b.d + 's', fontSize: b.s }}>{b.e}</span>)}</div>;
}
