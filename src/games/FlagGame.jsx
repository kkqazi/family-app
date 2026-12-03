import React, { useEffect, useMemo, useState } from 'react';
import { REGIONS, pickCountries, distractors, flagOf, countryName, regionOf } from '../world.js';
import { say, hush, chime, shuffle } from '../kids/kit.jsx';
import { Volume2, Flame, Timer, RotateCcw } from 'lucide-react';

/* Flags of the world — one game for children and grown-ups.
 *   "Find the flag": hear/read a country, pick its flag.   "Name the flag": see a flag, pick the country.
 * Wrong answers come from the same region, so it gets properly hard. Missed flags are listed at the end to learn. */

const REG_KEYS = ['world', 'europe', 'samerica', 'namerica', 'africa', 'asia', 'oceania'];
const regName = k => k === 'world' ? 'Whole world' : (REGIONS[k].short || REGIONS[k].name);
const best = (k, v) => { const key = 'fam_flagbest_' + k; const b = +(localStorage.getItem(key) || 0); if (v !== undefined && v > b) localStorage.setItem(key, String(v)); return Math.max(b, v || 0); };

export function FlagSetup({ kids, little, onStart, initial }) {
  const [region, setRegion] = useState(initial?.region || 'world');
  const [mode, setMode] = useState(initial?.mode || (little ? 'find' : 'name'));
  const [len, setLen] = useState(initial?.len || (kids ? 15 : 20));
  const max = region === 'world' ? 199 : REGIONS[region].cc.length;
  return <div className="fg-setup">
    <div className="fg-row"><span className="fg-l">Where</span><div className="seg wrap">{REG_KEYS.map(k => <button key={k} className={region === k ? 'on' : ''} onClick={() => setRegion(k)}>{regName(k)}</button>)}</div></div>
    <div className="fg-row"><span className="fg-l">Game</span><div className="seg">
      <button className={mode === 'find' ? 'on' : ''} onClick={() => setMode('find')}>Find the flag</button>
      <button className={mode === 'name' ? 'on' : ''} onClick={() => setMode('name')}>Name the country</button></div></div>
    <div className="fg-row"><span className="fg-l">How many</span><div className="seg">{[10, 15, 20, 30].filter(n => n <= max).concat([max]).filter((v, i, a) => a.indexOf(v) === i).map(n => <button key={n} className={len === n ? 'on' : ''} onClick={() => setLen(n)}>{n === max ? 'All ' + n : n}</button>)}</div></div>
    <button className="btn big" onClick={() => onStart({ region, mode, len: Math.min(len, max) })}>Start</button>
    <p className="muted sm">{region === 'world' ? 'Mostly Europe, the Americas and Africa, with some Asia and Oceania.' : REGIONS[region].name + ' — ' + REGIONS[region].cc.length + ' flags.'} Best score here: {best(region + mode)}.</p>
  </div>;
}

export default function FlagGame({ cfg, kids, little, onDone, onAgain, onLearn }) {
  const deck = useMemo(() => pickCountries(cfg.region, cfg.len), []);
  const nOpts = little ? 3 : 4;
  const make = i => { const cc = deck[i]; return { cc, opts: shuffle([cc, ...distractors(cc, nOpts - 1, true)]) }; };
  const [i, setI] = useState(0); const [cur, setCur] = useState(() => make(0));
  const [right, setRight] = useState(0); const [streak, setStreak] = useState(0); const [top, setTop] = useState(0);
  const [picked, setPicked] = useState(null); const [missed, setMissed] = useState([]);
  const [t0] = useState(Date.now()); const [now, setNow] = useState(Date.now());
  useEffect(() => { if (kids) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const ask = c => cfg.mode === 'find' ? 'Find the flag of ' + countryName(c.cc) : 'Which country has this flag?';
  useEffect(() => { if (kids && cur) say(ask(cur)); }, [i]);
  const done = i >= deck.length;
  useEffect(() => { if (done) { const pct = right / deck.length; best(cfg.region + cfg.mode, right); onDone && onDone(pct === 1 ? 3 : pct >= .7 ? 2 : 1, right, deck.length); } }, [done]);
  if (done) return <div className="fg-end">
    <div className="fg-score">{right}<small>/{deck.length}</small></div>
    <p>{right === deck.length ? 'Perfect round!' : right / deck.length >= .7 ? 'Brilliant flag knowledge.' : 'Good effort — these are tricky.'} Longest streak: {top}.{!kids && ' Time: ' + fmtT(now - t0) + '.'}</p>
    {missed.length > 0 && <><h3 className="fg-h">Flags to learn</h3><div className="fg-learn">{missed.map(c => <button key={c} className="fg-chip" onClick={() => say(countryName(c))}><span className="fl">{flagOf(c)}</span>{countryName(c)}</button>)}</div></>}
    <div className="acts"><button className="btn ghost" onClick={onLearn}>Learn the flags</button><button className="btn" onClick={onAgain}><RotateCcw className="ico" /> Play again</button></div>
  </div>;
  const answer = cc => {
    if (picked) return; const good = cc === cur.cc; chime(good); setPicked(cc);
    if (good) { setRight(r => r + 1); setStreak(s => { const n = s + 1; setTop(t => Math.max(t, n)); return n; }); } else { setStreak(0); setMissed(m => m.concat(cur.cc)); }
    if (kids) say(good ? 'Yes! ' + countryName(cur.cc) : (cfg.mode === 'find' ? 'That is ' + countryName(cc) + '. ' : '') + 'This is the flag of ' + countryName(cur.cc));
    if (good && !kids) setTimeout(() => next(), 650);
  };
  const next = () => { hush(); setPicked(null); setI(n => { const k = n + 1; if (k < deck.length) setCur(make(k)); return k; }); };
  const mark = cc => picked ? (cc === cur.cc ? ' good' : picked === cc ? ' bad' : ' dim') : '';
  return <div className={'fg' + (kids ? ' kids' : '')}>
    <div className="fg-bar"><div className="k-prog grow"><span style={{ width: (i / deck.length * 100) + '%' }} /></div>
      <span className="fg-stat">{i + 1}/{deck.length}</span><span className="fg-stat"><Flame className="ico" />{streak}</span>{!kids && <span className="fg-stat"><Timer className="ico" />{fmtT(now - t0)}</span>}</div>
    {cfg.mode === 'find' ? <>
      <div className="fg-q">Find the flag of <b>{countryName(cur.cc)}</b><button className="k-say" aria-label="Say it" onClick={() => say(ask(cur))}><Volume2 className="ico" /></button></div>
      <div className={'fg-flags n' + nOpts}>{cur.opts.map(cc => <button key={cc} aria-label={countryName(cc)} className={'fg-flag' + mark(cc)} onClick={() => answer(cc)}><span className="fl">{flagOf(cc)}</span>{picked && <small>{countryName(cc)}</small>}</button>)}</div>
    </> : <>
      <div className="fg-big"><span className="fl">{flagOf(cur.cc)}</span></div>
      <div className="fg-names">{cur.opts.map(cc => <button key={cc} className={'fg-name' + mark(cc)} onClick={() => answer(cc)}>{countryName(cc)}</button>)}</div>
    </>}
    {picked && <div className="fg-after"><span className="muted sm">{countryName(cur.cc)} · {REGIONS[regionOf(cur.cc)].name}</span>{(kids || picked !== cur.cc) && <button className="btn" onClick={next}>{i + 1 < deck.length ? 'Next' : 'Finish'}</button>}</div>}
  </div>;
}

export function FlagLearn({ onBack }) {
  const [region, setRegion] = useState('europe');
  return <div>
    <div className="seg wrap" style={{ marginBottom: 14 }}>{REG_KEYS.slice(1).map(k => <button key={k} className={region === k ? 'on' : ''} onClick={() => setRegion(k)}>{regName(k)}</button>)}</div>
    <div className="fg-grid">{REGIONS[region].cc.slice().sort((a, b) => countryName(a).localeCompare(countryName(b))).map(cc => <button key={cc} className="fg-card" onClick={() => say(countryName(cc))}><span className="fl">{flagOf(cc)}</span><b>{countryName(cc)}</b></button>)}</div>
    {onBack && <div className="acts"><button className="btn" onClick={onBack}>Play</button></div>}
  </div>;
}

const fmtT = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
