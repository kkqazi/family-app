import React, { useEffect, useRef, useState } from 'react';
import { tex, markSeen, auto } from './media.js';
import { say } from '../kids/kit.jsx';
import { ChevronLeft, ChevronRight, Play, Pause, Volume2 } from 'lucide-react';

/* From Earth to the biggest stars we know — a zoom-out journey, smallest to biggest, all to true scale.
 * r = radius in Suns (solar radii). Sources: Wikipedia / NASA, checked 14-12-2026. Giant stars' sizes are
 * uncertain because their edges are fuzzy and they are far away — the app says "about". */
const AU = 215;   // one Earth–Sun distance in solar radii
export const STARS = [
  { id: 'earth', name: 'Earth', r: 0.0092, tex: 'earth_daymap', kind: 'Our planet', fact: 'Our home. 109 Earths would fit across the Sun.' },
  { id: 'jupiter', name: 'Jupiter', r: 0.1005, tex: 'jupiter', kind: 'Biggest planet', fact: 'About 11 Earths would fit across Jupiter. But it is still tiny next to a star.' },
  { id: 'proxima', name: 'Proxima Centauri', r: 0.154, c: ['#FFB08A', '#E0502A'], kind: 'Red dwarf star', dist: 'about 4.2 light-years', fact: 'The closest star to the Sun — only a little bigger than Jupiter. Small stars like this can shine for trillions of years.' },
  { id: 'sun', name: 'The Sun', r: 1, c: ['#FFF6C8', '#FFB52E'], kind: 'Yellow dwarf star', dist: '8 light-minutes', fact: 'Our star. It looks huge to us, but it is a medium-sized star.' },
  { id: 'sirius', name: 'Sirius', r: 1.71, c: ['#FFFFFF', '#9CC8FF'], kind: 'White star', dist: 'about 8.6 light-years', fact: 'The brightest star in our night sky, nearly twice as wide as the Sun.' },
  { id: 'pollux', name: 'Pollux', r: 8.97, c: ['#FFE2B0', '#F08A2E'], kind: 'Orange giant star', dist: 'about 34 light-years', fact: 'The closest giant star to us, in the Gemini twins. It is about 9 times wider than the Sun and has its own planet, called Thestias.' },
  { id: 'arcturus', name: 'Arcturus', r: 25.4, c: ['#FFD9A0', '#E8742A'], kind: 'Orange giant star', dist: 'about 37 light-years', fact: 'The brightest star in the northern half of the sky, about 25 times wider than the Sun.' },
  { id: 'aldebaran', name: 'Aldebaran', r: 44, c: ['#FFC890', '#D9561F'], kind: 'Orange giant star', dist: 'about 65 light-years', fact: 'The red eye of Taurus the bull, about 44 times wider than the Sun.' },
  { id: 'rigel', name: 'Rigel', r: 79, c: ['#FFFFFF', '#7FB2FF'], kind: 'Blue supergiant', dist: 'about 860 light-years', fact: 'The bright blue-white star in Orion’s foot — about 79 times wider than the Sun and over 100,000 times brighter.' },
  { id: 'antares', name: 'Antares', r: 680, c: ['#FFB38A', '#B8260F'], kind: 'Red supergiant', dist: 'about 550 light-years', fact: 'The red heart of the Scorpion, about 680 times wider than the Sun.' },
  { id: 'betelgeuse', name: 'Betelgeuse', r: 760, c: ['#FFB27A', '#B02A10'], kind: 'Red supergiant', dist: 'several hundred light-years', fact: 'The red star on Orion’s shoulder, about 760 times wider than the Sun. One day — within about 100,000 years — it will explode as a supernova.' },
  { id: 'uyscuti', name: 'UY Scuti', r: 909, c: ['#FFA878', '#A0200C'], kind: 'Red supergiant', dist: 'about 5,900 light-years', fact: 'Once called the biggest star of all — about 1,700 times the Sun. When scientists measured its distance better, they found it is smaller: about 909 times the Sun. Still enormous!' },
  { id: 'vycma', name: 'VY Canis Majoris', r: 1420, c: ['#FF9E6E', '#8E1A0A'], kind: 'Red hypergiant', dist: 'several thousand light-years', fact: 'About 1,400 times wider than the Sun. It is puffing huge clouds of gas and dust into space.' },
  { id: 'st218', name: 'Stephenson 2-18', r: 2150, c: ['#FF9466', '#7E140A'], kind: 'Red supergiant', dist: 'about 20,000 light-years', fact: 'One of the biggest stars ever measured — about 2,150 times wider than the Sun. Scientists are still checking just how big it is.' },
];
const reach = r => { const au = r / AU; if (au < 0.39) return null; return au < 1 ? 'past Mercury and Venus' : au < 1.52 ? 'past Earth' : au < 2.2 ? 'past Mars' : au < 3.3 ? 'past Mars and into the asteroid belt' : au < 5.2 ? 'past the asteroid belt, almost to Jupiter' : au < 9.5 ? 'past Jupiter' : 'past Saturn'; };
const nice = n => n >= 100 ? Math.round(n).toLocaleString('en-GB') : n >= 10 ? Math.round(n) : n.toFixed(1);

export default function StarSizes() {
  const ref = useRef(null), st = useRef({ cur: 0, view: STARS[0].r, imgs: {} });
  const [i, setI] = useState(0); const [play, setPlay] = useState(false);
  const S = STARS[i];
  useEffect(() => { st.current.cur = i; markSeen('star:' + S.id); auto(`${S.name}. ${S.fact}`); }, [i]);
  useEffect(() => { if (!play) return; const t = setTimeout(() => setI(x => x + 1 < STARS.length ? x + 1 : (setPlay(false), x)), 4200); return () => clearTimeout(t); }, [play, i]);
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'); let raf = 0; const T = st.current;
    STARS.forEach(s => { if (s.tex) { const im = new Image(); im.src = tex(s.tex); T.imgs[s.id] = im; } });
    const fit = () => { const b = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); c.width = b.width * d; c.height = b.height * d; T.d = d; };
    fit(); const ro = new ResizeObserver(fit); ro.observe(c);
    const sky = [...Array(240)].map(() => [Math.random(), Math.random(), Math.random()]);
    const draw = () => {
      const w = c.width, h = c.height, d = T.d, target = STARS[T.cur].r;
      T.view = Math.exp(Math.log(T.view) + (Math.log(target) - Math.log(T.view)) * 0.06);   // smooth zoom in log space
      const unit = (Math.min(h * (w > 700 * d ? 0.62 : 0.36), w * 0.42)) / (2 * T.view);   // pixels per solar radius
      g.fillStyle = '#03040b'; g.fillRect(0, 0, w, h);
      sky.forEach(([x, y, b]) => { g.fillStyle = `rgba(255,255,255,${0.2 + b * 0.5})`; g.fillRect(x * w, y * h, d, d); });
      // line the stars up, touching, right-aligned so the current one sits in the middle
      const wide = w > 700 * d, cy = wide ? h * 0.5 : h * 0.68; let x = (wide ? w * 0.64 : w * 0.5) + STARS[T.cur].r * unit;
      for (let k = T.cur; k >= 0 && x > -w; k--) {
        const s = STARS[k], R = s.r * unit, cx = x - R;
        if (R * 2 > 0.6 * d) {
          if (s.tex && T.imgs[s.id] && T.imgs[s.id].complete && T.imgs[s.id].naturalWidth && R > 6 * d) {
            g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.drawImage(T.imgs[s.id], cx - R * 2, cy - R, R * 4, R * 2);
            const sh = g.createRadialGradient(cx - R * .4, cy - R * .4, R * .2, cx, cy, R); sh.addColorStop(0, 'rgba(255,255,255,.12)'); sh.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = sh; g.fillRect(cx - R, cy - R, R * 2, R * 2); g.restore();
          } else {
            const col = s.c || ['#9FC4FF', '#3E66F9'];
            if (s.c && R > 4 * d) { const glow = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.35); glow.addColorStop(0, col[1] + 'AA'); glow.addColorStop(1, col[1] + '00'); g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, R * 1.35, 0, 7); g.fill(); }
            const gr = g.createRadialGradient(cx - R * .3, cy - R * .3, R * .05, cx, cy, R); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, Math.max(R, 0.8 * d), 0, 7); g.fill();
          }
        }
        // label the current one and the two before it (with a pointer if tiny)
        if (k >= T.cur - 2) {
          const tiny = R < 14 * d, ly = tiny ? cy - 40 * d : cy + R + 26 * d;
          g.fillStyle = k === T.cur ? '#fff' : 'rgba(255,255,255,.75)'; g.font = `${(k === T.cur ? 17 : 13) * d}px 'Instrument Sans Variable', sans-serif`; g.textAlign = 'center';
          if (tiny) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = d; g.beginPath(); g.moveTo(cx, cy - Math.max(R, 2 * d) - 3 * d); g.lineTo(cx, ly + 6 * d); g.stroke(); }
          if (ly < h - 4 * d && cx > 20 * d) g.fillText(s.name, cx, ly);
        }
        x = cx - R - Math.max(4 * d, R * 0.15);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  const prev = i ? STARS[i - 1] : null, rr = reach(S.r);
  return <div className="ss">
    <canvas ref={ref} className="ss-canvas" aria-label={`${S.name} next to ${prev ? prev.name : 'nothing'}`} />
    <div className="ss-card">
      <div className="row-h"><div><small className="ss-kind">{S.kind}{S.dist ? ' · ' + S.dist : ''}</small><h2>{S.name}</h2></div><button className="ex-say" onClick={() => say(`${S.name}. ${S.fact}`)} aria-label="Read it"><Volume2 /></button></div>
      <p>{S.fact}</p>
      <div className="ss-stats">
        <div><b>{S.r <= 1 ? (S.r / 0.0092 < 1.5 ? '1' : S.r === 1 ? '109' : nice(S.r / 0.0092)) : nice(S.r)}</b><span>{S.r <= 1 ? (S.id === 'earth' ? 'Earth wide' : 'Earths wide') : '× wider than the Sun'}</span></div>
        {prev && <div><b>{nice(S.r / prev.r)}×</b><span>wider than {prev.name}</span></div>}
        {rr && <div><b>{rr}</b><span>where it would reach if it sat where our Sun is</span></div>}
      </div>
    </div>
    <div className="ss-track">{STARS.map((s, k) => <button key={s.id} className={k === i ? 'on' : k < i ? 'past' : ''} onClick={() => { setPlay(false); setI(k); }}><span className="dot" style={{ background: s.c ? `radial-gradient(${s.c[0]},${s.c[1]})` : '#3E66F9' }} />{s.name.replace('The ', '')}</button>)}</div>
    <div className="ss-nav">
      <button className="ex-btn sm" disabled={!i} onClick={() => { setPlay(false); setI(i - 1); }} aria-label="Smaller"><ChevronLeft /></button>
      <button className="ex-btn sm" onClick={() => { if (i >= STARS.length - 1) setI(0); setPlay(!play); }}>{play ? <><Pause /> Pause</> : <><Play /> Journey</>}</button>
      <button className="ex-btn sm" disabled={i >= STARS.length - 1} onClick={() => { setPlay(false); setI(i + 1); }} aria-label="Bigger"><ChevronRight /></button>
    </div>
  </div>;
}
