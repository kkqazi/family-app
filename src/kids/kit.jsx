import React, { useEffect, useRef, useState } from 'react';

/* Small shared pieces for Kids Corner: read-aloud, sounds, planet art, the grown-up check. */

// Read aloud. Devices ship several voices; the old robotic ones are the defaults, so we rank them and
// pick the most natural English voice (Natural / Neural / Enhanced / Premium first). A grown-up can choose
// another in Read-aloud voice. Long text is spoken a sentence at a time, which sounds more like a person.
let voice = null;
const GOOD = /natural|neural|premium|enhanced|siri|online/i;
const NICE = /serena|stephanie|kate|martha|libby|sonia|maisie|ryan|thomas|arthur|daniel|jamie|google uk english|samantha|ava|zoe|evan|nathan/i;
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley/i;
const quality = v => { const u = (v.voiceURI || '') + ' ' + v.name; return /premium/i.test(u) ? 'Premium' : /enhanced|neural|natural/i.test(u) ? 'Enhanced' : /compact/i.test(u) ? 'Basic' : ''; };
export const voiceId = v => v.voiceURI || v.name + '|' + v.lang;
export function rankVoices() {
  let vs = []; try { vs = window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch (e) { /* */ }
  const score = v => ({ Premium: 80, Enhanced: 60, Basic: 0, '': 0 }[quality(v)]) + (GOOD.test(v.name) ? 20 : 0) + (NICE.test(v.name) ? 20 : 0) + (/en-GB/i.test(v.lang) ? 15 : /^en/i.test(v.lang) ? 5 : -100) + (NOVELTY.test(v.name) ? -80 : 0) + (v.localService === false ? 4 : 0);
  const seen = new Set();
  return vs.filter(v => /^en/i.test(v.lang)).filter(v => { const k = voiceId(v); if (seen.has(k)) return false; seen.add(k); return true; })
    .map(v => ({ v, s: score(v) })).sort((a, b) => b.s - a.s).map(x => x.v);
}
function pickVoice() {
  const all = rankVoices(), chosen = localStorage.getItem('fam_voice');
  voice = (chosen && (all.find(v => voiceId(v) === chosen) || all.find(v => v.name === chosen))) || all[0] || null;
}
if (typeof window !== 'undefined' && window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
export function setVoice(id) { localStorage.setItem('fam_voice', id); pickVoice(); }
export function say(text, rate, onEnd) {
  try {
    if (!window.speechSynthesis || !text) return;
    speechSynthesis.cancel();
    if (!voice) pickVoice();
    const clean = String(text).replace(/[^\p{L}\p{N}\s.,!?'’:;—–-]/gu, '').replace(/\s+/g, ' ').trim();
    const parts = clean.match(/[^.!?]+[.!?]*/g) || [clean];
    const r = rate || (+localStorage.getItem('fam_voice_rate') || 0.96);
    parts.forEach((s, i) => {
      const u = new SpeechSynthesisUtterance(s.trim());
      if (voice) u.voice = voice; u.lang = (voice && voice.lang) || 'en-GB';
      u.rate = r; u.pitch = 1;
      if (onEnd && i === parts.length - 1) { u.onend = () => onEnd(); u.onerror = () => onEnd(); }
      speechSynthesis.speak(u);
    });
  } catch (e) { /* no speech on this device */ }
}
export function VoicePicker() {
  const [list, setList] = useState(() => rankVoices());
  const [cur, setCur] = useState(() => (voice && voiceId(voice)) || '');
  const [rate, setRate] = useState(() => +localStorage.getItem('fam_voice_rate') || 0.96);
  const [all, setAll] = useState(false); const [q, setQ] = useState('');
  const reload = () => { pickVoice(); setList(rankVoices()); setCur((voice && voiceId(voice)) || ''); };
  useEffect(() => { const t = setTimeout(reload, 400); const h = () => reload(); try { speechSynthesis.addEventListener('voiceschanged', h); } catch (e) { /* */ } return () => { clearTimeout(t); try { speechSynthesis.removeEventListener('voiceschanged', h); } catch (e) { /* */ } }; }, []);
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const shown = list.filter(v => !q || v.name.toLowerCase().includes(q.toLowerCase())).slice(0, all || q ? 200 : 12);
  return <div className="vp">
    <input className="f" placeholder={`Search ${list.length} English voices (e.g. Arthur)`} value={q} onChange={e => setQ(e.target.value)} />
    {!list.length && <p className="muted">This device has no English voices for the web.</p>}
    {q && !shown.length && <p className="muted sm" style={{ marginTop: 8 }}>No voice called “{q}” is available to the app on this device yet — see the tip below.</p>}
    <div className="vp-list">{shown.map((v, i) => { const id = voiceId(v), ql = quality(v); return <div key={id} className={'vp-row' + (id === cur ? ' on' : '')}>
      <button className="grow left" onClick={() => { setVoice(id); setCur(id); say('Hello Eli! A black hole is a place where gravity is so strong that not even light can escape.'); }}>
        <b>{v.name.replace(/\s*\(.*\)$/, '')}</b><span className="muted sm"> {v.lang}{ql ? ' · ' + ql : ''}{i === 0 && !q ? ' · most natural here' : ''}</span></button>
      {id === cur && <span className="pill">Chosen</span>}</div>; })}</div>
    {!all && !q && list.length > 12 && <button className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => setAll(true)}>Show all {list.length} voices</button>}
    <label className="l" style={{ marginTop: 12 }}>Speed</label>
    <input type="range" min="0.8" max="1.1" step="0.02" value={rate} onChange={e => { setRate(+e.target.value); localStorage.setItem('fam_voice_rate', e.target.value); }} onMouseUp={() => say('This is how fast I will read.')} onTouchEnd={() => say('This is how fast I will read.')} style={{ width: '100%' }} />
    <p className="muted sm" style={{ marginTop: 10 }}>{ios ? 'Want a voice that is not listed, like Arthur? On the iPhone or iPad: Settings → Accessibility → Read & Speak (or Spoken Content) → Voices → English → Arthur → download the Enhanced version. Then close the Family app completely (swipe it away) and open it again — new voices only appear after a restart.' : 'For a more human voice, choose one marked Enhanced, Premium or Natural, or install a better English voice in your device’s speech settings, then restart the app.'}</p>
  </div>;
}
export const hush = () => { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* */ } };

// Tiny sound effects made on the fly (no files to download)
let ac = null;
export function chime(good = true) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const notes = good ? [660, 880, 1175] : [300, 220];
    notes.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.09;
      o.type = good ? 'sine' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.3);
    });
  } catch (e) { /* sound not available */ }
}

export const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
export const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// Planet drawn in SVG — gradients, rings, bands, craters
export function PlanetArt({ art, size = 120, label }) {
  const id = useRef('p' + Math.random().toString(36).slice(2, 8)).current;
  const r = 40;
  return <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={label}>
    <defs>
      <radialGradient id={id} cx="35%" cy="32%" r="75%"><stop offset="0" stopColor={art.c1} /><stop offset="1" stopColor={art.c2} /></radialGradient>
      {art.glow && <radialGradient id={id + 'g'} r="50%"><stop offset=".55" stopColor="#FFC24D" stopOpacity=".55" /><stop offset="1" stopColor="#FFC24D" stopOpacity="0" /></radialGradient>}
      <clipPath id={id + 'c'}><circle cx="60" cy="60" r={r} /></clipPath>
      <clipPath id={id + 'f'}><rect x="-20" y="60" width="160" height="70" transform="rotate(-18 60 60)" /></clipPath>
    </defs>
    {art.glow && <circle cx="60" cy="60" r="58" fill={`url(#${id}g)`} />}
    {art.rings && <ellipse cx="60" cy="60" rx="58" ry="15" fill="none" stroke="#E3CB8E" strokeWidth="7" transform="rotate(-18 60 60)" />}
    <circle cx="60" cy="60" r={r} fill={`url(#${id})`} />
    <g clipPath={`url(#${id}c)`}>
      {art.bands && [34, 48, 62, 76].map((y, i) => <rect key={y} x="10" y={y} width="100" height={i % 2 ? 5 : 8} fill={i % 2 ? '#C48A5C' : '#F4DABD'} opacity=".7" />)}
      {art.bands && <ellipse cx="74" cy="70" rx="9" ry="5" fill="#C0533A" opacity=".85" />}
      {art.land && <><path d="M38 44c8-6 18-4 20 4s-6 10-4 16-10 8-16 2-8-16 0-22z" fill={art.land} /><path d="M70 66c6-4 16 0 14 8s-12 10-16 4 0-9 2-12z" fill={art.land} /></>}
      {art.craters && [[46, 48, 6], [70, 62, 8], [56, 76, 5], [74, 42, 4]].map(([x, y, s]) => <circle key={x} cx={x} cy={y} r={s} fill="#B5B5B5" opacity=".7" />)}
      {art.heart && <path d="M66 70c-6-5-12-9-12-15 0-4 3-6 6-6 3 0 5 2 6 4 1-2 3-4 6-4 3 0 6 2 6 6 0 6-6 10-12 15z" fill="#F7EDE2" opacity=".9" />}
    </g>
    {art.rings && <ellipse cx="60" cy="60" rx="58" ry="15" fill="none" stroke="#E3CB8E" strokeWidth="7" transform="rotate(-18 60 60)" clipPath={`url(#${id}f)`} />}
  </svg>;
}

// Grown-up check: an addition only an adult will do quickly
export function GrownUpCheck({ reason, onPass, onCancel }) {
  const [q] = useState(() => { const a = rnd(12, 39), b = rnd(12, 39); return { a, b }; });
  const [v, setV] = useState(''); const [bad, setBad] = useState(false);
  const ok = () => { if (+v === q.a + q.b) onPass(); else { setBad(true); setV(''); } };
  return <div className="k-gate" role="dialog" aria-modal="true">
    <div className="k-gate-card">
      <b>Grown-ups only</b>
      <p className="muted sm">{reason}</p>
      <div className="k-gate-q">{q.a} + {q.b} = ?</div>
      <input className="f" inputMode="numeric" pattern="[0-9]*" autoFocus value={v} onChange={e => { setV(e.target.value.replace(/\D/g, '')); setBad(false); }} onKeyDown={e => e.key === 'Enter' && ok()} aria-label="Answer" />
      {bad && <div className="err">Not quite — try again.</div>}
      <div className="acts"><button className="btn ghost" onClick={onCancel}>Cancel</button><button className="btn" onClick={ok}>Continue</button></div>
    </div>
  </div>;
}

// Big "well done" moment at the end of an activity
export function WellDone({ stars, text, onAgain, onHome, little }) {
  useEffect(() => { chime(true); if (little) say(text || 'Well done!'); }, []);
  return <div className="k-done">
    <div className="k-stars">{[1, 2, 3].map(i => <span key={i} className={i <= stars ? 'on' : ''}>★</span>)}</div>
    <h2>{text || 'Well done!'}</h2>
    <p className="muted">You earned {stars} {stars === 1 ? 'star' : 'stars'}.</p>
    <div className="acts" style={{ justifyContent: 'center' }}>{onAgain && <button className="btn ghost" onClick={onAgain}>Play again</button>}<button className="btn" onClick={onHome}>Back to Kids Corner</button></div>
  </div>;
}

// How long was it? Dinosaur vs a double-decker bus vs a grown-up, to scale (lengths from the NHM Dino Directory)
export function SizeArt({ name, len, size = 'big' }) {
  const max = Math.max(len, 12), W = 300, sc = (W - 10) / max;
  const rows = [[name, len, '#E0A030', '#1A1A1A'], ['Bus', 12, 'rgba(255,255,255,.85)', '#14212B'], ['Grown-up', 1.7, 'rgba(255,255,255,.55)', '#14212B']];
  return <svg viewBox={`0 0 ${W} 150`} width={size === 'big' ? '100%' : 120} style={{ maxWidth: size === 'big' ? 460 : 120 }} role="img" aria-label={`${name} was ${len} metres long, a bus is 12 metres`}>
    {rows.map(([n, l, fill, ink], i) => { const w = Math.max(18, l * sc), y = 10 + i * 46;
      return <g key={n}><rect x="5" y={y} width={w} height="34" rx="9" fill={fill} />
        <text x={w > 150 ? 15 : w + 14} y={y + 22} fontSize="14" fontWeight="650" fill={w > 150 ? ink : '#fff'} fontFamily="inherit">{n} · {String(l).replace('.', '.')} m</text></g>; })}
  </svg>;
}

/* Space artwork drawn in SVG (no downloads): stars, nebulae, supernovas, black holes, galaxies. */
const STARS = [...Array(38)].map((_, i) => [(i * 73) % 120, (i * 41 + 7) % 120, ((i * 13) % 10) / 10]);
export function CosmicArt({ kind, size = 160, label, bg = true }) {
  const id = useRef('c' + Math.random().toString(36).slice(2, 8)).current;
  const G = (n, stops, o = {}) => <radialGradient id={id + n} cx={o.cx || '50%'} cy={o.cy || '50%'} r={o.r || '50%'}>{stops.map(([off, c, op], k) => <stop key={k} offset={off} stopColor={c} stopOpacity={op ?? 1} />)}</radialGradient>;
  const u = n => `url(#${id + n})`;
  const sky = bg && <>{STARS.map(([x, y, b], k) => <circle key={k} cx={x} cy={y} r={b > .8 ? .9 : .5} fill="#fff" opacity={.35 + b * .5} />)}</>;
  const art = {
    bigbang: <>{G('a', [[0, '#FFFFFF'], [.18, '#FFE9A8'], [.45, '#F08A24', .9], [.75, '#7B2FBF', .5], [1, '#0B1026', 0]])}<circle cx="60" cy="60" r="56" fill={u('a')} />{[...Array(16)].map((_, k) => { const a = k / 16 * Math.PI * 2; return <line key={k} x1={60 + Math.cos(a) * 18} y1={60 + Math.sin(a) * 18} x2={60 + Math.cos(a) * 52} y2={60 + Math.sin(a) * 52} stroke="#FFE3A3" strokeWidth="1.2" opacity=".55" />; })}</>,
    nebula: <>{G('a', [[0, '#FF7FB0', .9], [1, '#FF7FB0', 0]])}{G('b', [[0, '#5EC8FF', .85], [1, '#5EC8FF', 0]])}{G('c', [[0, '#B48CFF', .8], [1, '#B48CFF', 0]])}<ellipse cx="46" cy="52" rx="40" ry="30" fill={u('a')} /><ellipse cx="74" cy="66" rx="40" ry="28" fill={u('b')} /><ellipse cx="60" cy="42" rx="30" ry="22" fill={u('c')} />{[[52, 58], [70, 50], [62, 70]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="2.4" fill="#fff" /><circle cx={x} cy={y} r="6" fill="#fff" opacity=".25" /></g>)}</>,
    sun: <>{G('g', [[.5, '#FFC24D', .55], [1, '#FFC24D', 0]])}{G('a', [[0, '#FFF3B0'], [.6, '#FFC233'], [1, '#F07A1A']], { cx: '40%', cy: '38%', r: '70%' })}<circle cx="60" cy="60" r="56" fill={u('g')} /><circle cx="60" cy="60" r="34" fill={u('a')} /></>,
    redgiant: <>{G('g', [[.55, '#FF5A36', .45], [1, '#FF5A36', 0]])}{G('a', [[0, '#FFB27A'], [.6, '#E8452C'], [1, '#9C1B14']], { cx: '40%', cy: '38%', r: '70%' })}<circle cx="60" cy="60" r="58" fill={u('g')} /><circle cx="60" cy="60" r="46" fill={u('a')} /><circle cx="104" cy="98" r="3" fill="#4C8FE8" /><text x="96" y="114" fill="#cfd6ff" fontSize="7" fontFamily="inherit">Earth</text></>,
    whitedwarf: <>{G('a', [[0, '#7FE3FF', 0], [.62, '#7FE3FF', 0], [.72, '#5EC8FF', .7], [.82, '#FF7FB0', .55], [1, '#FF7FB0', 0]])}{G('w', [[0, '#FFFFFF'], [.5, '#DDEBFF'], [1, '#9CC2FF', 0]])}<circle cx="60" cy="60" r="54" fill={u('a')} /><circle cx="60" cy="60" r="14" fill={u('w')} /><circle cx="60" cy="60" r="5" fill="#fff" /></>,
    supergiant: <>{G('g', [[.5, '#FF6A3D', .4], [1, '#FF6A3D', 0]])}{G('a', [[0, '#FFC08A'], [.55, '#E0512E'], [1, '#7A1610']], { cx: '42%', cy: '40%', r: '70%' })}<circle cx="60" cy="60" r="58" fill={u('g')} /><circle cx="60" cy="60" r="50" fill={u('a')} /><circle cx="18" cy="104" r="4" fill="#FFD24D" /><text x="8" y="117" fill="#cfd6ff" fontSize="7" fontFamily="inherit">the Sun</text></>,
    supernova: <>{G('a', [[0, '#FFFFFF'], [.12, '#FFF4C2'], [.35, '#FFB13B', .9], [.6, '#FF4E6A', .45], [1, '#7B2FBF', 0]])}<circle cx="60" cy="60" r="58" fill={u('a')} />{[...Array(12)].map((_, k) => { const a = k / 12 * Math.PI * 2 + .2; return <path key={k} d={`M60 60 L${60 + Math.cos(a - .05) * 58} ${60 + Math.sin(a - .05) * 58} L${60 + Math.cos(a + .05) * 58} ${60 + Math.sin(a + .05) * 58}Z`} fill="#FFF0C8" opacity=".35" />; })}<circle cx="60" cy="60" r="7" fill="#fff" /></>,
    neutron: <>{G('a', [[0, '#FFFFFF'], [.4, '#BFE4FF'], [1, '#5EC8FF', 0]])}<path d="M60 8 L54 60 L60 112 L66 60Z" fill="#9FD8FF" opacity=".55" /><ellipse cx="60" cy="60" rx="34" ry="10" fill="none" stroke="#5EC8FF" strokeWidth="1.2" opacity=".6" /><ellipse cx="60" cy="60" rx="24" ry="7" fill="none" stroke="#9FD8FF" strokeWidth="1" opacity=".5" /><circle cx="60" cy="60" r="16" fill={u('a')} /><circle cx="60" cy="60" r="6" fill="#fff" /></>,
    blackhole: <>{G('d', [[0, '#000', 1], [.36, '#000', 1], [.42, '#FFE7A8'], [.55, '#FF9A3C', .9], [.75, '#C2410C', .45], [1, '#C2410C', 0]])}<ellipse cx="60" cy="60" rx="58" ry="22" fill={u('d')} transform="rotate(-12 60 60)" /><circle cx="60" cy="60" r="22" fill="none" stroke="#FFD58A" strokeWidth="3" opacity=".9" /><circle cx="60" cy="60" r="20" fill="#000" /><path d="M4 60 A56 18 0 0 0 116 60" transform="rotate(-12 60 60)" fill="none" stroke="#FFC46E" strokeWidth="4" opacity=".85" /></>,
    ring: <>{G('r', [[0, '#000'], [.45, '#000'], [.55, '#FFB347'], [.7, '#E8631C', .9], [.88, '#8A1C0A', .5], [1, '#000', 0]])}<circle cx="60" cy="60" r="50" fill={u('r')} /><path d="M30 76 A34 34 0 0 0 88 82" fill="none" stroke="#FFE1A0" strokeWidth="5" opacity=".7" /><circle cx="60" cy="60" r="22" fill="#000" /></>,
    merge: <>{G('a', [[0, '#000'], [.5, '#000'], [.62, '#FFC56A'], [1, '#FF8A3C', 0]])}{[0, 1, 2, 3].map(k => <circle key={k} cx="60" cy="60" r={30 + k * 9} fill="none" stroke="#7FD1FF" strokeWidth=".8" opacity={.5 - k * .1} />)}<circle cx="44" cy="58" r="16" fill={u('a')} /><circle cx="78" cy="62" r="13" fill={u('a')} /></>,
    galaxy: <>{G('c', [[0, '#FFF6D6'], [.3, '#FFD88A', .8], [1, '#FFD88A', 0]])}<g transform="rotate(-25 60 60)">{[0, 1].map(k => <path key={k} d="M60 60 C 60 30, 100 30, 104 56 C 108 82, 76 96, 52 90" fill="none" stroke={k ? '#B48CFF' : '#7FB8FF'} strokeWidth="9" strokeLinecap="round" opacity=".45" transform={`rotate(${k * 180} 60 60)`} />)}{[0, 1].map(k => <path key={'s' + k} d="M60 60 C 60 38, 92 38, 96 58 C 99 76, 76 86, 58 82" fill="none" stroke="#E6F0FF" strokeWidth="2.5" strokeDasharray="1 5" strokeLinecap="round" opacity=".8" transform={`rotate(${k * 180} 60 60)`} />)}</g><circle cx="60" cy="60" r="18" fill={u('c')} /><circle cx="80" cy="47" r="2" fill="#FFE27A" /></>,
    light: <>{G('s', [[0, '#FFF3B0'], [.6, '#FFC233'], [1, '#F07A1A']])}<circle cx="18" cy="60" r="13" fill={u('s')} /><path d="M34 60 H96" stroke="#FFE7A0" strokeWidth="2" strokeDasharray="5 4" /><path d="M92 54 L100 60 L92 66" fill="none" stroke="#FFE7A0" strokeWidth="2" /><circle cx="106" cy="60" r="5" fill="#4C8FE8" /><text x="44" y="52" fill="#E6ECFF" fontSize="9" fontWeight="600" fontFamily="inherit">8 minutes</text></>,
    webb: <>{[[0, 0], [1, 0], [-1, 0], [.5, .866], [-.5, .866], [.5, -.866], [-.5, -.866], [1.5, .866], [-1.5, .866], [1.5, -.866], [-1.5, -.866], [0, 1.732], [0, -1.732]].map(([x, y], k) => <path key={k} d={hex(60 + x * 13, 54 + y * 13 * .577 * 1.73, 7.2)} fill="#E8B84A" stroke="#8A6414" strokeWidth=".6" />)}<path d="M18 98 L102 98 L92 108 L28 108Z" fill="#B6A2E8" opacity=".7" /><path d="M60 54 L60 98" stroke="#ccc" strokeWidth="1" /></>,
    exo: <>{G('s', [[0, '#FFF3B0'], [.6, '#FFB347'], [1, '#F07A1A', 0]])}{G('p', [[0, '#7FD1A8'], [.6, '#2E7FB8'], [1, '#14365C']], { cx: '35%', cy: '35%', r: '70%' })}<circle cx="36" cy="48" r="26" fill={u('s')} /><ellipse cx="60" cy="60" rx="50" ry="16" fill="none" stroke="#8EA2FF" strokeWidth=".8" strokeDasharray="3 3" opacity=".7" /><circle cx="96" cy="72" r="11" fill={u('p')} /></>,
  }[kind];
  return <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={label || kind}>{sky}{art}</svg>;
}
function hex(cx, cy, r) { return 'M' + [...Array(6)].map((_, k) => { const a = Math.PI / 6 + k * Math.PI / 3; return (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1); }).join(' L') + 'Z'; }

/* Life of a star: step through the stages for a Sun-like star or a giant star */
export const STAR_PATHS = {
  sun: { name: 'A star like our Sun', steps: [['nebula', 'Nebula', 'A cloud of gas and dust starts to clump together.'], ['sun', 'Main-sequence star', 'It shines steadily for about 10 billion years. Our Sun is here now.'], ['redgiant', 'Red giant', 'Fuel runs low and the star swells up hugely.'], ['whitedwarf', 'Planetary nebula and white dwarf', 'It puffs off its outer layers. A small, hot white dwarf is left.']] },
  giant: { name: 'A giant star', steps: [['nebula', 'Nebula', 'A very big clump of gas collapses.'], ['supergiant', 'Massive star', 'It burns hot and blue and uses its fuel fast — a few million years.'], ['supernova', 'Supernova', 'It runs out of fuel and explodes, brighter than a whole galaxy.'], ['neutron', 'Neutron star…', 'The crushed core can become a neutron star,'], ['blackhole', '…or a black hole', 'or, for the biggest stars, a black hole.']] },
};
