import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CHATS, GRAV, DINOS } from './data.js';
import { addStars, useWiki, wikiPic } from './media.js';
import { say, hush, chime, shuffle } from '../kids/kit.jsx';
import { Volume2, RotateCcw, Sparkles } from 'lucide-react';

/* ---------------- Chat with Nova or Rex: riddles and big questions, like a conversation ---------------- */
export function Guide({ who, size = 44 }) {
  return who === 'space'
    ? <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden><defs><radialGradient id="nv" cx="35%" cy="30%"><stop offset="0" stopColor="#B9C8FF" /><stop offset="1" stopColor="#3E4FC9" /></radialGradient></defs><circle cx="24" cy="24" r="22" fill="url(#nv)" /><ellipse cx="24" cy="24" rx="15" ry="10" fill="#0B1230" /><circle cx="18.5" cy="24" r="3" fill="#7FE3FF" /><circle cx="29.5" cy="24" r="3" fill="#7FE3FF" /><path d="M24 2 v-0" /><circle cx="24" cy="3.5" r="2.5" fill="#FFD166" /></svg>
    : <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden><defs><radialGradient id="rx" cx="35%" cy="30%"><stop offset="0" stopColor="#B8E08A" /><stop offset="1" stopColor="#3F7D2C" /></radialGradient></defs><circle cx="24" cy="24" r="22" fill="url(#rx)" /><path d="M10 28 q14 10 28 0" stroke="#173B12" strokeWidth="2.5" fill="none" strokeLinecap="round" />{[14, 20, 26, 32].map(x => <path key={x} d={`M${x} 30.5 l2 3 l2 -3`} fill="#fff" />)}<circle cx="17" cy="19" r="3.2" fill="#fff" /><circle cx="31" cy="19" r="3.2" fill="#fff" /><circle cx="17.6" cy="19.4" r="1.6" fill="#173B12" /><circle cx="31.6" cy="19.4" r="1.6" fill="#173B12" /></svg>;
}

export function ChatQuiz({ world, n = 10 }) {
  const C = CHATS[world];
  const deck = useMemo(() => { const b = shuffle(C.bank); const qs = b.filter(x => !x.think).slice(0, n - 3), th = b.filter(x => x.think).slice(0, 3); const out = []; qs.forEach((q, k) => { out.push(q); if (k % 3 === 2 && th.length) out.push(th.shift()); }); return out.concat(th).slice(0, n).map(q => q.o ? (() => { const ord = shuffle(q.o.map((_, k) => k)); return { ...q, o: ord.map(k => q.o[k]), a: ord.indexOf(q.a) }; })() : q); }, [world, n]);
  const [msgs, setMsgs] = useState([]); const [i, setI] = useState(-1); const [typing, setTyping] = useState(false); const [right, setRight] = useState(0); const [waiting, setWaiting] = useState(false);
  const end = useRef(null);
  const guideSay = (text, then) => { setTyping(true); setTimeout(() => { setTyping(false); setMsgs(m => m.concat({ from: 'g', text })); say(text); then && setTimeout(then, 250); }, 700 + Math.min(1400, text.length * 12)); };
  useEffect(() => { guideSay(C.intro, () => setI(0)); return () => hush(); }, []);
  useEffect(() => { if (i < 0) return; if (i >= deck.length) { const s = right >= deck.filter(q => q.o).length * 0.8 ? 3 : 2; addStars(s); guideSay(`That was brilliant, Eli! You got ${right} riddles right and shared ${deck.filter(q => q.think).length} big ideas. You earned ${s} stars!`); return; }
    const q = deck[i]; guideSay(q.think ? 'Big question: ' + q.think : q.q, () => setWaiting(true)); }, [i]);
  useEffect(() => { end.current && end.current.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs, typing, waiting]);
  const answer = k => {
    const q = deck[i]; setWaiting(false);
    if (q.think) { setMsgs(m => m.concat({ from: 'e', text: 'I told Dada my idea!' })); guideSay('What a great idea! ' + q.why, () => setI(i + 1)); return; }
    const good = k === q.a; chime(good); if (good) setRight(r => r + 1);
    setMsgs(m => m.concat({ from: 'e', text: q.o[k] }));
    guideSay((good ? shuffle(['Yes! ', 'Spot on! ', 'Brilliant! ', 'You got it! '])[0] : 'Good try! The answer is ' + q.o[q.a] + '. ') + q.why, () => setI(i + 1));
  };
  const q = deck[i];
  return <div className={'chat ' + world}>
    <div className="chat-log">
      {msgs.map((m, k) => <div key={k} className={'bub ' + m.from}>{m.from === 'g' && <Guide who={world} size={36} />}<p>{m.text}{m.from === 'g' && <button className="bub-say" onClick={() => say(m.text)} aria-label="Say it again"><Volume2 /></button>}</p></div>)}
      {typing && <div className="bub g"><Guide who={world} size={36} /><p className="dots"><i /><i /><i /></p></div>}
      <div ref={end} />
    </div>
    {waiting && q && <div className="chat-opts">{q.think
      ? <><p className="chat-tip">Tell Dada or Mama your idea out loud, then tap:</p><button className="ex-btn" onClick={() => answer(0)}>I’ve said my idea</button></>
      : q.o.map((o, k) => <button key={k} className="chip-a" onClick={() => answer(k)}>{o}</button>)}</div>}
    {i >= deck.length && !typing && <div className="chat-opts"><button className="ex-btn" onClick={() => { setMsgs([]); setRight(0); setI(-1); setTimeout(() => guideSay('Let’s go again! New riddles coming up…', () => setI(0)), 50); }}><RotateCcw /> Play again</button></div>}
  </div>;
}

/* ---------------- Black hole lab ---------------- */
export function BlackHoleLab() {
  const ref = useRef(null); const st = useRef({ objs: [], mass: 1, eaten: 0 }); const [eaten, setEaten] = useState(0); const [tip, setTip] = useState(0);
  const TIPS = ['Tap anywhere to throw a star towards the black hole.', 'Things far away go round and round — like planets round the Sun.', 'Too close, and gravity stretches things like spaghetti. Scientists really call it “spaghettification”!', 'The dark circle is the event horizon. Once something crosses it, it can never come back.', 'Every time the black hole eats, it gets a little heavier — and its event horizon grows.'];
  useEffect(() => { say(TIPS[0]); const t = setInterval(() => setTip(x => (x + 1) % TIPS.length), 9000); return () => { clearInterval(t); hush(); }; }, []);
  useEffect(() => { if (tip) say(TIPS[tip]); }, [tip]);
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'); let raf = 0, t = 0; const S = st.current;
    const fit = () => { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); c.width = r.width * d; c.height = r.height * d; S.d = d; };
    fit(); const ro = new ResizeObserver(fit); ro.observe(c);
    const stars = [...Array(260)].map(() => [Math.random(), Math.random(), Math.random()]);
    const disk = [...Array(420)].map(() => ({ a: Math.random() * 6.28, r: Math.random(), s: Math.random() }));
    const COLORS = ['#FFF4D6', '#9FD1FF', '#FFB36B', '#FF7A7A', '#C8A2FF'];
    const add = (x, y) => { const cx = c.width / 2, cy = c.height / 2, dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy) || 1, v = Math.sqrt(S.mass * 900 * S.d / r) * (0.45 + Math.random() * 0.35);
      S.objs.push({ x, y, vx: -dy / r * v, vy: dx / r * v, col: COLORS[Math.random() * COLORS.length | 0], size: (4 + Math.random() * 5) * S.d, trail: [] }); };
    const tap = e => { const r = c.getBoundingClientRect(); add((e.clientX - r.left) * S.d, (e.clientY - r.top) * S.d); };
    c.addEventListener('pointerdown', tap);
    S.add = add;
    const draw = () => {
      t += 1 / 60; const w = c.width, h = c.height, cx = w / 2, cy = h / 2, m = Math.min(w, h), R = m * 0.07 * Math.sqrt(S.mass);
      g.fillStyle = '#03040b'; g.fillRect(0, 0, w, h);
      stars.forEach(([x, y, b]) => { let sx = x * w, sy = y * h; const dx = sx - cx, dy = sy - cy, d = Math.hypot(dx, dy); const bend = R * R * 1.6 / Math.max(d, R); sx += dx / d * bend; sy += dy / d * bend;   // light bending
        if (d > R * 1.05) { g.fillStyle = `rgba(255,255,255,${0.3 + b * 0.6})`; g.fillRect(sx, sy, b > .85 ? 2 * S.d : S.d, b > .85 ? 2 * S.d : S.d); } });
      // accretion disc
      g.save(); g.translate(cx, cy); g.scale(1, 0.3); g.globalCompositeOperation = 'lighter';
      disk.forEach(p => { p.a += 0.02 / (p.r + 0.35); const r = R * 1.5 + p.r * R * 2.6; const heat = 1 - p.r; g.fillStyle = `rgba(255,${130 + heat * 110 | 0},${50 + heat * 60 | 0},${0.1 + heat * 0.25})`; g.beginPath(); g.arc(Math.cos(p.a) * r, Math.sin(p.a) * r, (2 + p.s * 3) * S.d, 0, 7); g.fill(); });
      g.restore(); g.globalCompositeOperation = 'lighter';
      const ring = g.createRadialGradient(cx, cy, R * 0.98, cx, cy, R * 1.4); ring.addColorStop(0, 'rgba(255,225,160,.95)'); ring.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = ring; g.beginPath(); g.arc(cx, cy, R * 1.4, 0, 7); g.fill();
      // objects
      S.objs = S.objs.filter(o => {
        const dx = cx - o.x, dy = cy - o.y, d = Math.hypot(dx, dy), a = S.mass * 900 * S.d / (d * d);
        o.vx += dx / d * a; o.vy += dy / d * a; o.vx *= 0.996; o.vy *= 0.996; o.x += o.vx; o.y += o.vy;
        o.trail.push([o.x, o.y]); if (o.trail.length > 26) o.trail.shift();
        if (d < R) { S.eaten++; S.mass += 0.03; setEaten(S.eaten); return false; }
        if (d > Math.max(w, h) * 1.5) return false;
        const stretch = Math.max(1, (R * 3.2) / d);   // spaghettification near the horizon
        g.strokeStyle = o.col; g.globalAlpha = 0.35; g.lineWidth = o.size * 0.5; g.beginPath(); o.trail.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.globalAlpha = 1;
        g.save(); g.translate(o.x, o.y); g.rotate(Math.atan2(dy, dx)); g.scale(stretch, 1 / Math.sqrt(stretch)); g.fillStyle = o.col; g.shadowColor = o.col; g.shadowBlur = 14 * S.d; g.beginPath(); g.arc(0, 0, o.size, 0, 7); g.fill(); g.restore();
        return true;
      });
      g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); c.removeEventListener('pointerdown', tap); };
  }, []);
  const burst = () => { const c = ref.current; for (let k = 0; k < 6; k++) setTimeout(() => st.current.add(Math.random() * c.width, Math.random() < .5 ? 0 : c.height), k * 120); };
  return <div className="lab">
    <canvas ref={ref} className="lab-canvas" />
    <div className="lab-top"><span className="lab-stat">Swallowed: {eaten}</span><button className="ex-btn sm" onClick={burst}><Sparkles /> Throw 6 stars</button></div>
    <p className="lab-tip">{TIPS[tip]}</p>
  </div>;
}

/* ---------------- Gravity lab: how high could Eli jump? ---------------- */
export function GravityLab() {
  const [w, setW] = useState('Moon'); const [k, setK] = useState(0);
  const g = GRAV.find(x => x[0] === w)[1], h = 30 * 9.81 / g, feel = 16 * g / 9.81;
  const like = h > 150 ? 'higher than a grown-up!' : h > 90 ? 'as high as a kitchen table and more!' : h > 45 ? 'over a big box' : h > 25 ? 'about the same as on Earth' : 'only a tiny hop';
  useEffect(() => { say(`On ${w === 'Moon' ? 'the Moon' : w}, if you jump as hard as you can, you go about ${Math.round(h)} centimetres high — ${like}`); setK(x => x + 1); }, [w]);
  const px = Math.min(260, h * 1.1), dur = Math.max(0.6, Math.sqrt(2 * h / 100 / g) * 2 * 1.1);
  return <div className="grav">
    <div className="grav-pick">{GRAV.map(([n]) => <button key={n} className={n === w ? 'on' : ''} onClick={() => setW(n)}>{n}</button>)}</div>
    <div className="grav-stage" style={{ '--jump': -px + 'px', '--dur': dur + 's' }}>
      <div className="grav-ruler">{[0, 50, 100, 150, 200].map(cm => <span key={cm} style={{ bottom: cm * 1.1 + 'px' }}>{cm} cm</span>)}</div>
      <svg key={k} className="grav-eli" width="56" height="84" viewBox="0 0 56 84" aria-label="Astronaut Eli"><circle cx="28" cy="18" r="15" fill="#F1F4FA" stroke="#94A3C4" strokeWidth="2" /><rect x="17" y="12" width="22" height="13" rx="6" fill="#203A6B" /><rect x="14" y="33" width="28" height="30" rx="10" fill="#F1F4FA" stroke="#94A3C4" strokeWidth="2" /><rect x="22" y="40" width="12" height="8" rx="2" fill="#3E66F9" /><rect x="15" y="60" width="10" height="20" rx="4" fill="#E6EAF2" stroke="#94A3C4" strokeWidth="2" /><rect x="31" y="60" width="10" height="20" rx="4" fill="#E6EAF2" stroke="#94A3C4" strokeWidth="2" /></svg>
      <div className="grav-ground" data-w={w} />
    </div>
    <div className="grav-read"><div><b>{Math.round(h)} cm</b><span>jump height</span></div><div><b>{feel.toFixed(1)} kg</b><span>how heavy you’d feel (16 kg on Earth)</span></div><div><b>{g}</b><span>gravity, m/s²</span></div></div>
    <p className="muted-l">Same jump, different worlds: the weaker the gravity, the higher you fly. On Jupiter you could barely leave the ground!</p>
  </div>;
}

/* ---------------- Fossil dig: brush away the sand, then guess the dinosaur ---------------- */
export function FossilDig() {
  const [round, setRound] = useState(0);
  const pick = useMemo(() => { const d = shuffle(DINOS.filter(x => x.len >= 2))[0]; return { d, opts: shuffle([d, ...shuffle(DINOS.filter(x => x.id !== d.id)).slice(0, 2)]) }; }, [round]);
  const { data } = useWiki(pick.d.wiki);
  const pic = data && (data.lead || (data.art && data.art.src));
  const ref = useRef(null); const [clear, setClear] = useState(0); const [ans, setAns] = useState(null);
  useEffect(() => { setClear(0); setAns(null); say('Dig for the fossil! Rub the sand away with your finger.'); }, [round]);
  useEffect(() => {
    const c = ref.current; if (!c) return; const g = c.getContext('2d');
    const r = c.getBoundingClientRect(); c.width = r.width; c.height = r.height;
    const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#D9B47A'); gr.addColorStop(1, '#B58A4E'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '90,60,30' : '255,240,210'},${Math.random() * 0.25})`; g.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 2); }
    g.globalCompositeOperation = 'destination-out';
    let down = false, n = 0;
    const brush = e => { const b = c.getBoundingClientRect(); const x = e.clientX - b.left, y = e.clientY - b.top; const rad = Math.max(22, c.width / 14); const rg = g.createRadialGradient(x, y, 0, x, y, rad); rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
      if (++n % 12 === 0) { const d = g.getImageData(0, 0, c.width, c.height).data; let z = 0; for (let k = 3; k < d.length; k += 64) if (d[k] < 40) z++; setClear(z / (d.length / 64)); } };
    const dn = e => { down = true; c.setPointerCapture(e.pointerId); brush(e); }, mv = e => down && brush(e), up = () => { down = false; };
    c.addEventListener('pointerdown', dn); c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up);
    return () => { c.removeEventListener('pointerdown', dn); c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', up); };
  }, [round, pic]);
  const guess = d => { if (ans) return; const good = d.id === pick.d.id; chime(good); setAns(d.id); if (good) addStars(2); say(good ? `Yes! It’s ${pick.d.name}. ${pick.d.fact}` : `Not quite — it’s ${pick.d.name}. ${pick.d.fact}`); };
  return <div className="dig">
    <div className="dig-pit">{pic ? <img src={pic} alt="" /> : <div className="dig-wait">Finding a fossil…</div>}<canvas ref={ref} className={'dig-sand' + (ans ? ' gone' : '')} /></div>
    <div className="dig-bar"><div className="dig-prog"><span style={{ width: Math.min(100, clear * 160) + '%' }} /></div></div>
    {clear > 0.35 || ans ? <div className="dig-q"><b>Whose fossil is it?</b><div className="dig-opts">{pick.opts.map(d => <button key={d.id} className={'chip-a' + (ans ? (d.id === pick.d.id ? ' good' : ans === d.id ? ' bad' : '') : '')} onClick={() => guess(d)}>{d.name}</button>)}</div>
      {ans && <button className="ex-btn" onClick={() => setRound(round + 1)}>Dig again</button>}</div> : <p className="muted-l">Keep brushing… {Math.round(Math.min(1, clear / 0.35) * 100)}%</p>}
  </div>;
}
