import React, { useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../fb.js';
import { useStore } from '../store.jsx';
import { Avatar } from '../ui.jsx';
import { flag } from '../util.js';
import { CityPicker } from './forms.jsx';

/* The starting family list — used once, when the family is first created */
const T = ['Toronto', 'Canada', 'CA', 43.6532, -79.3832, 'America/Toronto'];
const E = ['Milton Keynes', 'England', 'GB', 52.0406, -0.7594, 'Europe/London'];
const S = ['Glasgow', 'Scotland', 'GB', 55.8642, -4.2518, 'Europe/London'];
const SEED = [['Arij Ghufran', T], ['Maham Arif', T], ['Saim Ghufran', T], ['Amal Ghufran', T], ['Khurram Qazi', E, '0000-11-24'], ['Sana Syeda', E], ['Eli Qazi', E, '2022-12-07'], ['Reja Ghufran', S]]
  .map(([name, c, bd]) => ({ name, city: c[0], country: c[1], cc: c[2], lat: c[3], lon: c[4], tz: c[5], birthday: bd || '', relation: '', phone: '' }));

export default function Join() {
  const { user, access, famExists, members, actions } = useStore();
  const linked = (() => { try { return localStorage.getItem('fam_join') || ''; } catch (e) { return ''; } })();
  const [code, setCode] = useState(linked); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [tried, setTried] = useState(false);
  // came from an invite link → join straight away, no typing
  useEffect(() => {
    if (famExists && access === null && linked && !tried) {
      setTried(true); setBusy(true);
      actions.join(linked).then(() => { try { localStorage.removeItem('fam_join'); } catch (e) { /* */ } })
        .catch(() => setErr('That invite link has expired. Ask for a new one, or type the family code.')).finally(() => setBusy(false));
    }
  }, [famExists, access, linked, tried]);
  const [famName, setFamName] = useState('The Qazi & Ghufran Family');
  const [mine, setMine] = useState(4);
  const [newMe, setNewMe] = useState(false); const [nm, setNm] = useState(user.displayName || ''); const [city, setCity] = useState(null);

  const head = <div className="jhead"><img src="/icon-192.png" alt="" className="logo sm" /><div><b>Signed in as</b><div className="muted sm">{user.email || user.displayName}</div></div><button className="btn link" onClick={() => signOut(auth)}>Sign out</button></div>;

  if (famExists === undefined || access === undefined) return <div className="center"><div className="spin" /></div>;

  // 1) Nobody has set the family up yet → the first person becomes the admin
  if (!famExists && !access) {
    return <div className="auth"><div className="authcard wide">{head}
      <h2>Set up the family</h2>
      <p className="muted">You’re the first one here, so you’ll be the family admin. You can add more people any time.</p>
      <label className="l">Family name</label><input className="f" value={famName} onChange={e => setFamName(e.target.value)} />
      <label className="l">Which one is you?</label>
      <div className="pick">{SEED.map((m, i) => <button key={i} className={'pk' + (mine === i ? ' on' : '')} onClick={() => setMine(i)}><Avatar m={{ name: m.name, color: '#0F8B8D' }} size={34} /><span>{m.name}<small>{flag(m)} {m.city}</small></span></button>)}</div>
      <button className="btn block" style={{ marginTop: 16 }} disabled={busy} onClick={async () => { setBusy(true); try { await actions.createFamily(famName.trim() || 'Our Family', SEED, mine); } catch (e) { setErr('Could not create the family: ' + (e.code || e.message)); setBusy(false); } }}>{busy ? 'Setting up…' : 'Create our family'}</button>
      {err && <div className="err">{err}</div>}
    </div></div>;
  }

  // 2) Family exists, I haven't joined → family code
  if (!access) {
    return <div className="auth"><div className="authcard">{head}
      <h2>{busy && linked && !err ? 'Joining the family…' : 'Join the family'}</h2>
      <p className="muted">{linked && !err ? 'Using the code from your invite link.' : 'Enter the family code from your invite.'}</p>
      <input className="f code" value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="ABCD-1234" autoCapitalize="characters" />
      <button className="btn block" style={{ marginTop: 14 }} disabled={busy || code.trim().length < 4} onClick={async () => { setBusy(true); setErr(''); try { await actions.join(code); } catch (e) { setErr('That code wasn’t accepted. Check it with Khurram.'); } setBusy(false); }}>{busy ? 'Checking…' : 'Join'}</button>
      {err && <div className="err">{err}</div>}
    </div></div>;
  }

  // 3) Joined, but not linked to a person yet → pick yourself or add yourself
  const free = members.filter(m => !m.uid);
  return <div className="auth"><div className="authcard wide">{head}
    {!newMe && <>
      <h2>Which one is you?</h2>
      <p className="muted">Tap your name so posts, votes and birthday wishes show who you are.</p>
      <div className="pick">{free.map(m => <button key={m.id} className="pk" disabled={busy} onClick={async () => { setBusy(true); try { await actions.claim(m.id); } catch (e) { setErr('Could not link — someone may have picked that name.'); setBusy(false); } }}><Avatar m={m} size={34} /><span>{m.name}<small>{flag(m)} {m.city}</small></span></button>)}</div>
      {!members.length && <div className="muted sm">Loading family…</div>}
      <button className="btn ghost block" style={{ marginTop: 14 }} onClick={() => setNewMe(true)}>I’m not on the list</button>
    </>}
    {newMe && <>
      <h2>Add yourself</h2>
      <label className="l">Your name</label><input className="f" value={nm} onChange={e => setNm(e.target.value)} />
      <label className="l">Where do you live?</label><CityPicker value={city} onChange={setCity} />
      <button className="btn block" style={{ marginTop: 16 }} disabled={busy || !nm.trim() || !city} onClick={async () => { setBusy(true); try { await actions.createSelf({ name: nm.trim(), ...city, birthday: '', relation: '', phone: '' }); } catch (e) { setErr('Could not save: ' + (e.code || e.message)); setBusy(false); } }}>Join the family</button>
      <button className="btn link block" onClick={() => setNewMe(false)}>‹ Back to the list</button>
    </>}
    {err && <div className="err">{err}</div>}
  </div></div>;
}
