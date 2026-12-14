import React, { useEffect, useRef, useState } from 'react';
import { tex, markSeen, auto, narrating, fetchJSON, wikiUrl } from './media.js';
import { say, hush } from './speech.js';
import { ChevronLeft, ChevronRight, Play, Pause, Volume2, List, X } from 'lucide-react';
import { LY, AU, SUN, CATS } from './cosmos.js';

/* A zoom-out journey, smallest to biggest, everything to true scale. Each object sits touching the one
 * before it, so as you zoom out the earlier ones shrink to specks on the left.
 * items: [{ id, name, d (km wide), look, … }] — see cosmos.js. mode 'stars' adds Sun comparisons. */
const nice = n => n >= 1e6 ? (n / 1e6 >= 100 ? Math.round(n / 1e6) : +(n / 1e6).toPrecision(2)) + ' million' : n >= 100 ? Math.round(n).toLocaleString('en-GB') : n >= 10 ? Math.round(n) : n.toFixed(1);
const big = (v, unit) => v >= 1e9 ? `${+(v / 1e9).toPrecision(2)} billion ${unit}` : v >= 1e6 ? `${+(v / 1e6).toPrecision(2)} million ${unit}` : `${v >= 100 ? Math.round(v).toLocaleString('en-GB') : +v.toPrecision(2)} ${unit}`;
export function sizeText(d) {
  if (d >= 0.5 * LY) { const l = d / LY; return big(l, l < 1.5 ? 'light-year' : 'light-years'); }
  return big(d, 'km');
}
function crossText(d) {
  if (d <= 2e7) { const h = d / 900; return { b: h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? `${Math.round(h)} hours` : h < 24 * 400 ? `${Math.round(h / 24)} days` : `${+(h / 8766).toPrecision(2)} years`, s: 'for a jet plane to fly across it' }; }
  if (d >= 0.5 * LY) return { b: big(d / LY, d / LY < 1.5 ? 'year' : 'years'), s: 'for light, the fastest thing there is, to cross it' };
  const s = d / 299792; const t = s < 120 ? `${Math.round(s)} seconds` : s < 7200 ? `${Math.round(s / 60)} minutes` : s < 172800 ? `${Math.round(s / 3600)} hours` : s < 3.15e7 * 2 ? `${Math.round(s / 86400)} days` : big(s / 3.156e7, 'years');
  return { b: t, s: 'for light, the fastest thing there is, to cross it' };
}
const reach = r => { const au = r / 215; if (au < 0.39) return null; return au < 1 ? 'past Mercury and Venus' : au < 1.52 ? 'past Earth' : au < 2.2 ? 'past Mars' : au < 3.3 ? 'past Mars and into the asteroid belt' : au < 5.2 ? 'past the asteroid belt, almost to Jupiter' : au < 9.5 ? 'past Jupiter' : 'past Saturn'; };

// ---------- drawn pictures (made once, then scaled) ----------
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function sprite(fn, n = 512) { const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n / 2); return c; }
const glowDot = (g, x, y, r, col, a = 1) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
function spiral(g, R, tilt = 1) {
  g.save(); g.translate(R, R); g.scale(1, tilt); g.rotate(-0.5);
  glowDot(g, 0, 0, R * 0.95, '120,140,255', 0.18);
  for (let k = 0; k < 9000; k++) {
    const arm = k % 2, t = Math.pow(rnd(), 0.7) * 3.2, a = t * 1.9 + arm * Math.PI + (rnd() - 0.5) * 0.5, r = R * (0.06 + t / 3.4) + (rnd() - 0.5) * R * 0.08;
    const warm = t < 0.8 || rnd() < 0.3; g.fillStyle = warm ? `rgba(255,${200 + rnd() * 40 | 0},150,${0.5 + rnd() * 0.5})` : `rgba(${150 + rnd() * 60 | 0},${180 + rnd() * 50 | 0},255,${0.4 + rnd() * 0.5})`;
    g.fillRect(Math.cos(a) * r, Math.sin(a) * r, 1.6, 1.6);
  }
  glowDot(g, 0, 0, R * 0.28, '255,236,190', 0.95); g.restore();
}
function web(g, R, hue) {
  const nodes = [...Array(70)].map(() => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * R * 0.92; return [R + Math.cos(a) * r, R + Math.sin(a) * r]; });
  g.lineWidth = 1.4;
  nodes.forEach((p, i) => nodes.forEach((q, j) => { if (j <= i) return; const dd = Math.hypot(p[0] - q[0], p[1] - q[1]); if (dd < R * 0.3) { g.strokeStyle = `hsla(${hue},90%,75%,${0.35 * (1 - dd / (R * 0.3))})`; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); } }));
  nodes.forEach(p => glowDot(g, p[0], p[1], 6 + rnd() * 10, '255,240,220', 0.8));
  for (let k = 0; k < 1500; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * R * 0.95; g.fillStyle = `rgba(220,230,255,${rnd() * 0.5})`; g.fillRect(R + Math.cos(a) * r, R + Math.sin(a) * r, 1.5, 1.5); }
}
const MAKERS = {
  bh: (g, R) => { // R here = the sprite half-size; the event horizon is R/1.9
    const h = R / 1.9;
    for (let k = 0; k < 3; k++) glowDot(g, R, R, h * (1.9 - k * 0.3), '255,150,60', 0.45);
    g.lineWidth = h * 0.5; const rg = g.createRadialGradient(R, R, h * 1.2, R, R, h * 2); rg.addColorStop(0, 'rgba(255,230,170,1)'); rg.addColorStop(1, 'rgba(255,110,30,0)'); g.strokeStyle = rg; g.beginPath(); g.arc(R, R, h * 1.5, 0, 7); g.stroke();
    g.fillStyle = '#000'; g.beginPath(); g.arc(R, R, h * 1.05, 0, 7); g.fill();
  },
  elliptical: (g, R) => { g.save(); g.translate(R, R); g.scale(1, 0.75); glowDot(g, 0, 0, R, '255,210,150', 0.9); glowDot(g, 0, 0, R * 0.35, '255,245,220', 1); g.restore(); },
  orbits: (g, R) => { glowDot(g, R, R, R * 0.06, '255,220,120', 1); [0.39, 0.72, 1, 1.52, 5.2, 9.58, 19.2, 30.05].forEach((a, i) => { g.strokeStyle = `rgba(160,190,255,${i < 4 ? 0.8 : 0.55})`; g.lineWidth = 2; g.beginPath(); g.arc(R, R, R * a / 30.05, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(R + Math.cos(i * 2.1) * R * a / 30.05, R + Math.sin(i * 2.1) * R * a / 30.05, i < 4 ? 3 : 5, 0, 7); g.fill(); }); },
  shell: (g, R) => { for (let k = 0; k < 5000; k++) { const a = rnd() * 6.283, r = R * (0.55 + 0.45 * Math.pow(rnd(), 0.5)); g.fillStyle = `rgba(200,230,255,${0.15 + rnd() * 0.5})`; g.fillRect(R + Math.cos(a) * r, R + Math.sin(a) * r, 1.5, 1.5); } glowDot(g, R, R, 10, '255,230,150', 1); },
  spiral: (g, R) => spiral(g, R, 1),
  group: (g, R) => { const s1 = sprite((q, r) => spiral(q, r, 0.5), 128); g.drawImage(s1, R * 0.45, R * 0.75, R * 0.35, R * 0.35); g.drawImage(s1, R * 1.1, R * 0.85, R * 0.5, R * 0.5); for (let k = 0; k < 55; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * R * 0.85; glowDot(g, R + Math.cos(a) * r, R + Math.sin(a) * r, 4 + rnd() * 6, '200,210,255', 0.7); } },
  jets: (g, R) => { g.save(); g.translate(R, R); g.rotate(-0.25); for (const s of [-1, 1]) { const gr = g.createLinearGradient(0, 0, s * R, 0); gr.addColorStop(0, 'rgba(255,120,220,.9)'); gr.addColorStop(1, 'rgba(120,120,255,.2)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -4); g.lineTo(s * R * 0.85, -R * 0.08); g.lineTo(s * R * 0.85, R * 0.08); g.lineTo(0, 4); g.fill(); glowDot(g, s * R * 0.85, 0, R * 0.17, '255,110,210', 0.7); } glowDot(g, 0, 0, R * 0.07, '255,245,220', 1); g.restore(); },
  web: (g, R) => web(g, R, 205),
  universe: (g, R) => { const rg = g.createRadialGradient(R, R, R * 0.05, R, R, R); rg.addColorStop(0, '#2b2d6a'); rg.addColorStop(0.85, '#120a2a'); rg.addColorStop(0.93, '#ff7a3d'); rg.addColorStop(1, 'rgba(255,60,40,0)'); g.fillStyle = rg; g.beginPath(); g.arc(R, R, R, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(R, R, R * 0.86, 0, 7); g.clip(); web(g, R, 270); g.restore(); glowDot(g, R, R, R * 0.05, '255,255,255', 1); },
  bubbles: (g, R) => { for (let k = 0; k < 40; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * R * 0.8, s = R * (0.06 + rnd() * 0.16), x = R + Math.cos(a) * r, y = R + Math.sin(a) * r; const gr = g.createRadialGradient(x - s * 0.3, y - s * 0.3, s * 0.1, x, y, s); gr.addColorStop(0, `hsla(${200 + rnd() * 120},90%,80%,.15)`); gr.addColorStop(0.9, `hsla(${200 + rnd() * 120},90%,70%,.35)`); gr.addColorStop(1, 'rgba(255,255,255,.6)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); } },
  omni: (g, R) => { for (let k = 0; k < 7; k++) { g.strokeStyle = `hsla(${k * 50},95%,70%,.7)`; g.lineWidth = 3; g.beginPath(); g.arc(R, R, R * (0.95 - k * 0.12), 0, 7); g.stroke(); } MAKERS.bubbles(g, R); },
};
function blobs(c) { return sprite((g, R) => { for (let k = 0; k < 14; k++) { const a = rnd() * 6.283, r = rnd() * R * 0.45; const col = k % 2 ? c[0] : c[1]; const gr = g.createRadialGradient(R + Math.cos(a) * r, R + Math.sin(a) * r, 0, R + Math.cos(a) * r, R + Math.sin(a) * r, R * (0.3 + rnd() * 0.3)); gr.addColorStop(0, col + '88'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(0, 0, 2 * R, 2 * R); } }); }
function faded(img) { return sprite((g, R) => { const s = Math.min(img.naturalWidth, img.naturalHeight); g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 2 * R, 2 * R); g.globalCompositeOperation = 'destination-in'; const m = g.createRadialGradient(R, R, R * 0.55, R, R, R); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = m; g.fillRect(0, 0, 2 * R, 2 * R); }); }

export default function Scale({ items, mode, title }) {
  const ref = useRef(null), st = useRef({ cur: 0, view: items[0].d, imgs: {}, spr: {} });
  const [i, setI] = useState(0), [play, setPlay] = useState(false), [said, setSaid] = useState(false), [list, setList] = useState(false);
  const S = items[i];
  useEffect(() => {
    st.current.cur = i; markSeen((mode === 'stars' ? 'star:' : 'cosmos:') + S.id); setSaid(false);
    const t0 = Date.now(); let gone = false;
    const done = () => { if (!gone) setTimeout(() => !gone && setSaid(true), Math.max(0, 4200 - (Date.now() - t0))); };
    if (narrating()) auto(`${S.name}. ${S.fact}`, undefined, done); else done();
    return () => { gone = true; };
  }, [i]);
  useEffect(() => { if (play && said) { const t = setTimeout(() => setI(x => x + 1 < items.length ? x + 1 : (setPlay(false), x)), narrating() ? 400 : 1600); return () => clearTimeout(t); } }, [play, said]);
  useEffect(() => { const b = document.querySelector('.ss-track .on'); b && b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, [i]);
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'); let raf = 0, live = true; const T = st.current;
    items.forEach(s => {
      if (s.tex) { const im = new Image(); im.src = tex(s.tex); T.imgs[s.id] = im; }
      if (MAKERS[s.look] && !T.spr[s.look]) T.spr[s.look] = sprite(MAKERS[s.look]);
      if (s.look === 'cloud') T.spr[s.id] = blobs(s.c || ['#FF9BD0', '#7FA8FF']);
    });
    // real photos, a few at a time, faded softly at the edges
    const queue = items.filter(s => s.wiki); const next = () => { const s = queue.shift(); if (!s || !live) return; fetchJSON(wikiUrl(s.wiki)).then(dt => { if (!dt || !dt.lead) return next(); const im = new Image(); im.onload = () => { if (live) T.spr['photo:' + s.id] = faded(im); next(); }; im.onerror = next; im.src = dt.lead; }).catch(next); };
    next(); next();
    const fit = () => { const b = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); c.width = b.width * d; c.height = b.height * d; T.d = d; };
    fit(); const ro = new ResizeObserver(fit); ro.observe(c);
    const sky = [...Array(240)].map(() => [Math.random(), Math.random(), Math.random()]);
    const size = s => s.idea ? items[items.findIndex(x => x.idea) - 1].d * (s.look === 'omni' ? 9 : 3) : s.d;
    const draw = () => {
      const w = c.width, h = c.height, d = T.d, cur = items[T.cur], target = size(cur), tm = performance.now() / 1000;
      T.view = Math.exp(Math.log(T.view) + (Math.log(target) - Math.log(T.view)) * 0.06);
      const wide = w > 700 * d, unit = Math.min(h * (wide ? 0.62 : 0.36), w * 0.42) / T.view;   // pixels per km of width
      g.fillStyle = '#03040b'; g.fillRect(0, 0, w, h);
      sky.forEach(([x, y, b]) => { g.fillStyle = `rgba(255,255,255,${0.2 + b * 0.5})`; g.fillRect(x * w, y * h, d, d); });
      const cy = wide ? h * 0.5 : h * 0.68; let x = (wide ? w * 0.64 : w * 0.5) + size(cur) * unit / 2;
      for (let k = T.cur; k >= 0 && x > -w; k--) {
        const s = items[k], R = size(s) * unit / 2, cx = x - R;
        if (R > 0.3 * d && R < w * 40) {
          const photo = T.spr['photo:' + s.id], spr = T.spr[s.look], im = T.imgs[s.id];
          if (s.look === 'bh') g.drawImage(spr, cx - R * 1.9, cy - R * 1.9, R * 3.8, R * 3.8);
          else if (s.look === 'neutron') { glowDot(g, cx, cy, Math.max(R * 1.8, 3 * d), '150,200,255', 0.7); g.save(); g.translate(cx, cy); g.rotate(tm * 2); g.fillStyle = 'rgba(170,210,255,.35)'; for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(sg * R * 3.2, -R * 0.5); g.lineTo(sg * R * 3.2, R * 0.5); g.fill(); } g.restore(); { const ng = g.createRadialGradient(cx - R * .3, cy - R * .3, R * .05, cx, cy, Math.max(R, 0.8 * d)); ng.addColorStop(0, '#FFFFFF'); ng.addColorStop(1, '#7FB0FF'); g.fillStyle = ng; g.beginPath(); g.arc(cx, cy, Math.max(R, 0.8 * d), 0, 7); g.fill(); } }
          else if (im && im.complete && im.naturalWidth && R > 6 * d) {
            g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.drawImage(im, cx - R * 2, cy - R, R * 4, R * 2);
            const sh = g.createRadialGradient(cx - R * .4, cy - R * .4, R * .2, cx, cy, R); sh.addColorStop(0, 'rgba(255,255,255,.12)'); sh.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = sh; g.fillRect(cx - R, cy - R, R * 2, R * 2); g.restore();
            if (s.id === 'saturn' && R > 10 * d) { g.strokeStyle = 'rgba(230,210,170,.55)'; g.lineWidth = R * 0.18; g.beginPath(); g.ellipse(cx, cy, R * 1.7, R * 0.35, -0.3, 0, 7); g.stroke(); }
          } else if (photo || (spr && s.look !== 'star' && s.look !== 'disc') || T.spr[s.id]) {
            const p = photo || spr || T.spr[s.id];
            if (s.look === 'spiral' && !photo && s.tilt) { g.save(); g.translate(cx, cy); g.scale(1, s.tilt); g.drawImage(p, -R, -R, R * 2, R * 2); g.restore(); }
            else g.drawImage(p, cx - R, cy - R, R * 2, R * 2);
          } else {
            const col = s.c || ['#9FC4FF', '#3E66F9'];
            if (s.look === 'star' && R > 4 * d) { const glow = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.35); glow.addColorStop(0, col[1] + 'AA'); glow.addColorStop(1, col[1] + '00'); g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, R * 1.35, 0, 7); g.fill(); }
            const gr = g.createRadialGradient(cx - R * .3, cy - R * .3, R * .05, cx, cy, R); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, Math.max(R, 0.8 * d), 0, 7); g.fill();
          }
        } else if (R <= 0.3 * d && k >= T.cur - 1) { g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 1.2 * d, 0, 7); g.fill(); }
        if (k >= T.cur - 2) {   // label the current one and the two before it (with a pointer if tiny)
          const tiny = R < 14 * d, ly = tiny ? cy - Math.max(R, 2 * d) - (34 + (T.cur - k) * 22) * d : cy + R + 26 * d;
          g.fillStyle = k === T.cur ? '#fff' : 'rgba(255,255,255,.75)'; g.font = `${(k === T.cur ? 17 : 13) * d}px 'Instrument Sans Variable', sans-serif`; g.textAlign = 'center';
          if (tiny) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = d; g.beginPath(); g.moveTo(cx, cy - Math.max(R, 2 * d) - 3 * d); g.lineTo(cx, ly + 6 * d); g.stroke(); }
          if (ly < h - 4 * d && cx > 20 * d) g.fillText(s.name.replace(/^The /, ''), cx, ly);
        }
        x = cx - R - Math.max(4 * d, R * 0.15);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { live = false; cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  const prev = i ? items[i - 1] : null, go = k => { setPlay(false); hush(); setI(k); };
  const stats = [];
  if (!S.idea) {
    if (mode === 'stars') { const r = S.d / SUN; stats.push(r <= 1 ? { b: S.id === 'earth' ? '1' : nice(S.d / 12742), s: S.id === 'earth' ? 'Earth wide' : 'Earths wide' } : { b: nice(r), s: '× wider than the Sun' }); }
    else stats.push({ b: sizeText(S.d), s: 'across (about)' });
    if (prev && !prev.idea) stats.push({ b: nice(S.d / prev.d) + '×', s: 'wider than ' + prev.name.replace(/^The /, 'the ') });
    if (mode === 'stars') { const rr = reach(S.d / SUN); rr && stats.push({ b: rr, s: 'where it would reach if it sat where our Sun is' }); }
    else stats.push(crossText(S.d));
  } else stats.push({ b: 'Nobody knows', s: S.look === 'omni' ? 'it is imagination, not science' : 'it is a scientific maybe, not a discovery' });
  const dot = s => s.c && mode === 'stars' ? `radial-gradient(${s.c[0]},${s.c[1]})` : (CATS[s.cat] || {}).col || '#3E66F9';
  return <div className="ss">
    <canvas ref={ref} className="ss-canvas" aria-label={`${S.name} next to ${prev ? prev.name : 'nothing'}`} />
    <div className={'ss-card' + (S.idea ? ' idea' : '')}>
      <div className="row-h"><div><small className="ss-kind">{S.kind}{S.dist ? ' · ' + S.dist : ''}</small><h2>{S.name}</h2></div><button className="ex-say" onClick={() => say(`${S.name}. ${S.fact}`)} aria-label="Read it"><Volume2 /></button></div>
      <p>{S.fact}</p>
      <div className="ss-stats">{stats.map((x, k) => <div key={k}><b>{x.b}</b><span>{x.s}</span></div>)}</div>
    </div>
    <div className="ss-track">{items.map((s, k) => <button key={s.id} className={k === i ? 'on' : k < i ? 'past' : ''} onClick={() => go(k)}><span className="dot" style={{ background: dot(s) }} />{s.name.replace(/^The /, '')}</button>)}</div>
    <div className="ss-nav">
      <button className="ex-btn sm" disabled={!i} onClick={() => go(i - 1)} aria-label="Smaller"><ChevronLeft /></button>
      <button className="ex-btn sm" onClick={() => { if (play) { setPlay(false); hush(); } else { if (i >= items.length - 1) setI(0); setPlay(true); } }}>{play ? <><Pause /> Pause</> : <><Play /> Journey</>}</button>
      {mode !== 'stars' && <button className="ex-btn sm" onClick={() => setList(true)} aria-label="See the whole list"><List /> All</button>}
      <button className="ex-btn sm" disabled={i >= items.length - 1} onClick={() => go(i + 1)} aria-label="Bigger"><ChevronRight /></button>
    </div>
    {list && <div className="ex-sheet" onClick={e => e.target === e.currentTarget && setList(false)}><div className="ex-sheet-in">
      <div className="row-h"><h2>{title || 'Everything, smallest to biggest'}</h2><button className="ex-x" onClick={() => setList(false)} aria-label="Close"><X /></button></div>
      {Object.entries(CATS).map(([k, c]) => { const its = items.map((s, n) => [s, n]).filter(([s]) => s.cat === k); return its.length ? <div key={k} className="cz-group"><h3><span className="dot" style={{ background: c.col }} />{c.label}</h3><div className="cz-chips">{its.map(([s, n]) => <button key={s.id} className={n === i ? 'on' : ''} onClick={() => { go(n); setList(false); }}>{s.name.replace(/^The /, '')}{s.idea ? '' : <small>{sizeText(s.d)}</small>}</button>)}</div></div> : null; })}
    </div></div>}
  </div>;
}
