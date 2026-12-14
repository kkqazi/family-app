import React, { useEffect, useRef, useState } from 'react';
import { useSrc, auto } from './media.js';
import { say, hush } from '../kids/kit.jsx';
import { Play, Pause, SkipBack, SkipForward, X, Captions } from 'lucide-react';

/* Drawn animations used inside films: a collapsing gas cloud, a black hole, the asteroid. */
export function ArtScene({ kind }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'); let raf = 0, t = 0;
    const W = () => c.width, H = () => c.height;
    const fit = () => { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); c.width = r.width * d; c.height = r.height * d; };
    fit(); const ro = new ResizeObserver(fit); ro.observe(c);
    const stars = [...Array(220)].map(() => [Math.random(), Math.random(), Math.random()]);
    const parts = [...Array(900)].map(() => { const a = Math.random() * 6.283, r = 0.25 + Math.random() * 0.55; return { a, r, s: 0.6 + Math.random(), h: Math.random() }; });
    const sky = () => { g.fillStyle = '#05060f'; g.fillRect(0, 0, W(), H()); stars.forEach(([x, y, b]) => { g.fillStyle = `rgba(255,255,255,${0.25 + b * 0.6 * (0.7 + 0.3 * Math.sin(t * 2 + b * 9))})`; g.fillRect(x * W(), y * H(), b > 0.85 ? 2.2 : 1.2, b > 0.85 ? 2.2 : 1.2); }); };
    const draw = () => {
      t += 1 / 60; const w = W(), h = H(), cx = w / 2, cy = h / 2, m = Math.min(w, h);
      sky();
      if (kind === 'collapse') {
        const k = Math.min(1, t / 9);   // cloud shrinks, centre ignites
        g.globalCompositeOperation = 'lighter';
        parts.forEach(p => { p.a += 0.002 + 0.02 * k / (p.r + 0.1); const r = p.r * (1 - 0.85 * k) * m * 0.6; const x = cx + Math.cos(p.a) * r, y = cy + Math.sin(p.a) * r * 0.75;
          g.fillStyle = p.h < 0.5 ? `rgba(255,120,170,${0.08 + 0.1 * k})` : `rgba(110,190,255,${0.08 + 0.1 * k})`; g.beginPath(); g.arc(x, y, 3 + p.s * 5 * (1 - k * 0.6), 0, 7); g.fill(); });
        const glow = Math.max(0, (k - 0.55) / 0.45);
        if (glow) { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, m * 0.28 * glow + 1); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.2, 'rgba(255,220,120,0.9)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, m * 0.28 * glow + 1, 0, 7); g.fill(); }
        g.globalCompositeOperation = 'source-over';
      } else if (kind === 'blackhole') {
        const R = m * 0.12;
        g.save(); g.translate(cx, cy); g.scale(1, 0.32); g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 520; i++) { const p = parts[i]; p.a += 0.012 / (p.r * p.r + 0.2); const r = R * 1.4 + p.r * m * 0.55; const x = Math.cos(p.a) * r, y = Math.sin(p.a) * r;
          const heat = 1 - p.r; g.fillStyle = `rgba(255,${120 + heat * 120 | 0},${40 + heat * 60 | 0},${0.12 + heat * 0.2})`; g.beginPath(); g.arc(x, y, 2 + p.s * 3, 0, 7); g.fill(); }
        g.restore(); g.globalCompositeOperation = 'lighter';
        const ring = g.createRadialGradient(cx, cy, R * 0.95, cx, cy, R * 1.35); ring.addColorStop(0, 'rgba(255,230,170,0.95)'); ring.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = ring; g.beginPath(); g.arc(cx, cy, R * 1.35, 0, 7); g.fill();
        g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      } else if (kind === 'asteroid') {
        const k = (t % 10) / 10, ex = cx + m * 0.05, ey = h * 1.05, er = m * 0.55;
        const eg = g.createRadialGradient(ex - er * 0.3, ey - er * 0.4, er * 0.2, ex, ey, er); eg.addColorStop(0, '#3f8fd8'); eg.addColorStop(0.7, '#1d4f8a'); eg.addColorStop(1, '#0b1f3a'); g.fillStyle = eg; g.beginPath(); g.arc(ex, ey, er, 0, 7); g.fill();
        g.fillStyle = 'rgba(160,210,255,0.25)'; g.beginPath(); g.arc(ex, ey, er * 1.03, Math.PI, 0); g.fill();
        if (k < 0.82) { const ax = w * (0.95 - k * 0.55), ay = h * (0.05 + k * 0.62), ar = m * 0.035;
          const tr = g.createLinearGradient(ax, ay, ax + m * 0.4, ay - m * 0.42); tr.addColorStop(0, 'rgba(255,200,120,0.9)'); tr.addColorStop(1, 'rgba(255,120,40,0)');
          g.strokeStyle = tr; g.lineWidth = ar * 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + m * 0.4, ay - m * 0.42); g.stroke();
          g.fillStyle = '#6b5a4a'; g.beginPath(); g.arc(ax, ay, ar, 0, 7); g.fill(); }
        else { const f = (k - 0.82) / 0.18; const bx = w * 0.4 + m * 0.0, by = h * 0.67; const fl = g.createRadialGradient(bx, by, 0, bx, by, m * (0.1 + f * 0.9));
          fl.addColorStop(0, `rgba(255,255,230,${1 - f * 0.5})`); fl.addColorStop(0.3, `rgba(255,170,60,${0.9 - f * 0.5})`); fl.addColorStop(1, 'rgba(120,40,10,0)'); g.fillStyle = fl; g.fillRect(0, 0, w, h); }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [kind]);
  return <canvas ref={ref} className="art-canvas" aria-hidden />;
}

/* A film: real pictures with a slow camera move, narrated a sentence at a time, like a short documentary. */
export default function Film({ film, onClose, onDone }) {
  const [i, setI] = useState(0); const [play, setPlay] = useState(true); const [cc, setCc] = useState(true);
  const sc = film.scenes[i];
  const { pic, loading } = useSrc(sc.src);
  const timer = useRef(0);
  useEffect(() => {
    if (!play) { hush(); return; }
    let done = false; const started = Date.now(), minMs = Math.max(4500, sc.text.split(' ').length * 300);
    // move on when the narrator finishes — but never faster than the words can be read
    const next = () => { if (done) return; done = true; clearTimeout(timer.current); const wait = Math.max(900, minMs - (Date.now() - started)); timer.current = setTimeout(() => { if (i + 1 < film.scenes.length) setI(i + 1); else { setPlay(false); onDone && onDone(); } }, wait); };
    auto(sc.text, undefined, next);
    const fallback = setTimeout(next, Math.max(6000, sc.text.split(' ').length * 520));   // devices without speech
    return () => { done = true; clearTimeout(fallback); clearTimeout(timer.current); };
  }, [i, play]);
  useEffect(() => () => hush(), []);
  return <div className="film">
    <div className="film-stage" key={i}>
      {sc.src.art ? <ArtScene kind={sc.src.art} /> : pic ? <img className={'film-img kb' + (i % 3)} src={pic.src} alt="" /> : <div className="film-load">{loading ? '' : <ArtScene kind="collapse" />}</div>}
      <div className="film-shade" />
    </div>
    <div className="film-top"><span className="film-title">{film.title}</span><button className="ex-x light" onClick={() => { hush(); onClose(); }} aria-label="Close"><X /></button></div>
    {cc && <p className="film-cc">{sc.text}</p>}
    <div className="film-ctl">
      <button onClick={() => setI(Math.max(0, i - 1))} aria-label="Back"><SkipBack /></button>
      <button className="big" onClick={() => setPlay(!play)} aria-label={play ? 'Pause' : 'Play'}>{play ? <Pause /> : <Play />}</button>
      <button onClick={() => setI(Math.min(film.scenes.length - 1, i + 1))} aria-label="Next"><SkipForward /></button>
      <button className={cc ? 'on' : ''} onClick={() => setCc(!cc)} aria-label="Subtitles"><Captions /></button>
    </div>
    <div className="film-dots">{film.scenes.map((_, k) => <span key={k} className={k === i ? 'on' : k < i ? 'past' : ''} />)}</div>
    {pic && pic.credit && <p className="film-credit">Picture: {pic.credit}</p>}
  </div>;
}
