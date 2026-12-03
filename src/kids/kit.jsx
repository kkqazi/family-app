import React, { useEffect, useRef, useState } from 'react';

/* Small shared pieces for Kids Corner: read-aloud, sounds, planet art, the grown-up check. */

// Read aloud with a British voice where the device has one
let voice = null;
function pickVoice() {
  try {
    const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    voice = vs.find(v => /en-GB/i.test(v.lang) && /female|serena|kate|martha|libby|sonia/i.test(v.name)) || vs.find(v => /en-GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  } catch (e) { voice = null; }
}
if (typeof window !== 'undefined' && window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
export function say(text, rate = 0.92) {
  try {
    if (!window.speechSynthesis || !text) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[^\p{L}\p{N}\s.,!?'’—-]/gu, ''));
    if (voice) u.voice = voice; u.lang = (voice && voice.lang) || 'en-GB'; u.rate = rate; u.pitch = 1.05;
    speechSynthesis.speak(u);
  } catch (e) { /* no speech on this device */ }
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
