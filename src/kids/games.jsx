import React, { useEffect, useMemo, useState } from 'react';
import { say, hush, chime, shuffle, rnd, WellDone } from './kit.jsx';
import { WORDS, SPELL, EVENTS, OLDNEW, LANDMARKS, FLAG_POOL } from './content.js';
import { Volume2 } from 'lucide-react';

/* Games. Each takes { level: 'little'|'explorer', onDone(stars), onHome } and calls onDone once. */

/* ---------------- Sudoku (4×4 pictures, 4×4 / 6×6 numbers, 9×9 for grown-ups) ---------------- */
const BOX = { 4: [2, 2], 6: [2, 3], 9: [3, 3] };
function solve(g, n, count = false, limit = 2) {
  const [br, bc] = BOX[n]; let found = 0;
  const ok = (r, c, v) => { for (let i = 0; i < n; i++) if (g[r * n + i] === v || g[i * n + c] === v) return false; const r0 = r - r % br, c0 = c - c % bc; for (let i = 0; i < br; i++) for (let j = 0; j < bc; j++) if (g[(r0 + i) * n + c0 + j] === v) return false; return true; };
  const go = () => {
    const k = g.indexOf(0); if (k < 0) { found++; return !count || found >= limit; }
    const r = Math.floor(k / n), c = k % n;
    for (const v of shuffle([...Array(n)].map((_, i) => i + 1))) { if (ok(r, c, v)) { g[k] = v; if (go()) return true; g[k] = 0; } }
    return false;
  };
  go(); return found;
}
export function makeSudoku(n, blanks) {
  const full = Array(n * n).fill(0); solve(full, n);
  const puz = full.slice();
  for (const k of shuffle([...Array(n * n).keys()])) {
    if (puz.filter(x => x === 0).length >= blanks) break;
    const keep = puz[k]; puz[k] = 0;
    if (solve(puz.slice(), n, true) !== 1) puz[k] = keep;   // keep exactly one answer
  }
  return { puz, full };
}
const PICS = { space: ['☀️', '🌍', '🪐', '🌙', '🚀', '⭐'], dino: ['🦖', '🦕', '🥚', '🌋', '🦴', '🌿'] };
export function Sudoku({ level, onDone, onHome }) {
  const opts = level === 'little' ? [['4×4 pictures', 4, 5, 'space']] : [['4×4 easy', 4, 8, null], ['6×6', 6, 16, null], ['9×9 grown-ups', 9, 42, null]];
  const [mode, setMode] = useState(opts.length === 1 ? opts[0] : null);
  const [g, setG] = useState(null); const [sel, setSel] = useState(-1); const [wrong, setWrong] = useState(-1); const [done, setDone] = useState(false); const [errs, setErrs] = useState(0);
  useEffect(() => { if (mode) { const s = makeSudoku(mode[1], mode[2]); setG({ ...s, cur: s.puz.slice(), given: s.puz.map(x => x > 0) }); setDone(false); setErrs(0); setSel(-1); if (level === 'little') say('Fill the empty squares. Every row and column has one of each picture.'); } }, [mode]);
  if (!mode) return <div className="k-pick"><h2>Sudoku</h2><p className="muted">Pick a size.</p>{opts.map(o => <button key={o[0]} className="k-choice" onClick={() => setMode(o)}>{o[0]}</button>)}</div>;
  if (!g) return null;
  const n = mode[1], [br, bc] = BOX[n], pics = mode[3] ? PICS[mode[3]] : null;
  const show = v => v ? (pics ? pics[v - 1] : v) : '';
  const put = v => {
    if (sel < 0 || g.given[sel]) return;
    if (g.full[sel] !== v) { setWrong(sel); setErrs(e => e + 1); chime(false); setTimeout(() => setWrong(-1), 500); return; }
    const cur = g.cur.slice(); cur[sel] = v; setG({ ...g, cur }); chime(true);
    if (cur.every((x, i) => x === g.full[i])) { setDone(true); onDone(errs === 0 ? 3 : errs < 3 ? 2 : 1); }
    else { const nx = cur.findIndex((x, i) => i > sel && x === 0); setSel(nx >= 0 ? nx : cur.indexOf(0)); }
  };
  if (done) return <WellDone stars={errs === 0 ? 3 : errs < 3 ? 2 : 1} text="Puzzle solved!" little={level === 'little'} onAgain={() => setMode([...mode])} onHome={onHome} />;
  return <div className="k-sudoku">
    <div className={'k-grid n' + n} style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
      {g.cur.map((v, i) => { const r = Math.floor(i / n), c = i % n;
        return <button key={i} className={'k-cell' + (g.given[i] ? ' given' : '') + (sel === i ? ' sel' : '') + (wrong === i ? ' wrong' : '') + ((c + 1) % bc === 0 && c < n - 1 ? ' br' : '') + ((r + 1) % br === 0 && r < n - 1 ? ' bb' : '')} onClick={() => !g.given[i] && setSel(i)} aria-label={`Row ${r + 1} column ${c + 1}${v ? ', ' + v : ', empty'}`}>{show(v)}</button>; })}
    </div>
    <div className="k-pad">{[...Array(n)].map((_, i) => <button key={i} className="k-key" onClick={() => put(i + 1)} disabled={sel < 0}>{show(i + 1)}</button>)}</div>
    <p className="muted sm" style={{ textAlign: 'center' }}>{sel < 0 ? 'Tap an empty square first.' : 'Now tap what goes there.'}</p>
  </div>;
}

/* ---------------- Memory match ---------------- */
export function Memory({ level, onDone, onHome }) {
  const pairs = level === 'little' ? 4 : 8;
  const deal = () => shuffle(shuffle([...PICS.space, '☄️', '👩‍🚀', ...PICS.dino]).slice(0, pairs).flatMap((e, i) => [{ e, k: i + 'a' }, { e, k: i + 'b' }]));
  const [cards, setCards] = useState(deal); const [open, setOpen] = useState([]); const [got, setGot] = useState([]); const [moves, setMoves] = useState(0); const [done, setDone] = useState(false);
  useEffect(() => { if (level === 'little') say('Find the pairs that match!'); }, []);
  const flip = i => {
    if (open.length === 2 || open.includes(i) || got.includes(cards[i].e)) return;
    const o = [...open, i]; setOpen(o);
    if (o.length === 2) {
      setMoves(m => m + 1);
      if (cards[o[0]].e === cards[o[1]].e) { chime(true); const g2 = [...got, cards[i].e]; setTimeout(() => { setGot(g2); setOpen([]); if (g2.length === pairs) { setDone(true); const extra = moves + 1 - pairs; onDone(extra <= pairs / 2 ? 3 : extra <= pairs ? 2 : 1); } }, 350); }
      else setTimeout(() => setOpen([]), 850);
    }
  };
  if (done) { const extra = moves - pairs; return <WellDone stars={extra <= pairs / 2 ? 3 : extra <= pairs ? 2 : 1} text={`All matched in ${moves} goes!`} little={level === 'little'} onAgain={() => { setCards(deal()); setGot([]); setOpen([]); setMoves(0); setDone(false); }} onHome={onHome} />; }
  return <div>
    <div className={'k-mem p' + pairs}>{cards.map((c, i) => { const up = open.includes(i) || got.includes(c.e); return <button key={c.k} className={'k-card' + (up ? ' up' : '') + (got.includes(c.e) ? ' got' : '')} onClick={() => flip(i)} aria-label={up ? c.e : 'Hidden card'}><span>{up ? c.e : ''}</span></button>; })}</div>
    <p className="muted sm" style={{ textAlign: 'center' }}>{moves} goes · {got.length} of {pairs} pairs</p>
  </div>;
}

/* ---------------- Numbers: counting (little) / sums within 20 (explorer) ---------------- */
export function Numbers({ level, onDone, onHome }) {
  const ROUNDS = level === 'little' ? 5 : 10;
  const make = i => {
    if (level === 'little') { const n = rnd(1, i < 2 ? 5 : 10), e = shuffle(['⭐', '🦖', '🪐', '🍎', '🐟', '🚀'])[0]; const o = shuffle([...new Set([n, Math.max(1, n - 1), Math.min(10, n + 1), rnd(1, 10)])]).slice(0, 3); if (!o.includes(n)) o[0] = n; return { n, e, opts: shuffle(o), q: 'How many?' }; }
    const add = Math.random() < .6, a = rnd(add ? 1 : 5, add ? 12 : 20), b = add ? rnd(1, Math.min(9, 20 - a)) : rnd(1, Math.min(9, a)), n = add ? a + b : a - b;
    const o = new Set([n]); while (o.size < 4) o.add(Math.max(0, n + rnd(-3, 3))); return { n, q: `${a} ${add ? '+' : '−'} ${b}`, opts: shuffle([...o]) };
  };
  const [i, setI] = useState(0); const [cur, setCur] = useState(() => make(0)); const [right, setRight] = useState(0); const [flash, setFlash] = useState(null);
  useEffect(() => { if (level === 'little') say('How many ' + ({ '⭐': 'stars', '🦖': 'dinosaurs', '🪐': 'planets', '🍎': 'apples', '🐟': 'fish', '🚀': 'rockets' }[cur.e] || '') + ' can you count?'); }, [cur]);
  if (i >= ROUNDS) { const s = right === ROUNDS ? 3 : right >= ROUNDS * .7 ? 2 : 1; return <WellDone stars={s} text={`${right} out of ${ROUNDS} right!`} little={level === 'little'} onAgain={() => { setI(0); setRight(0); setCur(make(0)); }} onHome={onHome} />; }
  const answer = v => {
    if (flash) return;
    const good = v === cur.n; chime(good); setFlash({ v, good });
    if (level === 'little') say(good ? 'Yes! ' + cur.n : 'Let’s count again. It is ' + cur.n);
    setTimeout(() => { const ni = i + 1; const r = right + (good ? 1 : 0); setRight(r); setFlash(null); setI(ni); if (ni < ROUNDS) setCur(make(ni)); else onDone(r === ROUNDS ? 3 : r >= ROUNDS * .7 ? 2 : 1); }, good ? 700 : 1400);
  };
  return <div className="k-num">
    <div className="k-prog"><span style={{ width: (i / ROUNDS * 100) + '%' }} /></div>
    {level === 'little' ? <div className="k-count">{[...Array(cur.n)].map((_, k) => <span key={k}>{cur.e}</span>)}</div> : <div className="k-sum">{cur.q} = ?</div>}
    <div className="k-opts">{cur.opts.map(v => <button key={v} className={'k-opt' + (flash && flash.v === v ? (flash.good ? ' good' : ' bad') : '') + (flash && !flash.good && v === cur.n ? ' good' : '')} onClick={() => answer(v)}>{v}</button>)}</div>
  </div>;
}

/* ---------------- Words: first sounds (little) / spell the picture (explorer) ---------------- */
export function Words({ level, onDone, onHome }) {
  const ROUNDS = level === 'little' ? 5 : 8;
  const make = () => {
    if (level === 'little') { const t = shuffle(WORDS)[0], others = shuffle(WORDS.filter(w => w[0][0] !== t[0][0])).slice(0, 2); return { t, opts: shuffle([t, ...others]) }; }
    const t = shuffle(SPELL.filter(w => w[0].length <= 6))[0]; let tiles = shuffle(t[0].split('').map((ch, k) => ({ ch, k }))); return { t, tiles, got: '' };
  };
  const [i, setI] = useState(0); const [cur, setCur] = useState(make); const [right, setRight] = useState(0); const [flash, setFlash] = useState(null); const [used, setUsed] = useState([]); const [miss, setMiss] = useState(false);
  useEffect(() => { if (level === 'little') say('Which one starts with ' + cur.t[0][0].toUpperCase() + '? ' + cur.t[0][0] + ' for…'); else say(cur.t[0]); setUsed([]); setMiss(false); }, [cur]);
  if (i >= ROUNDS) { const s = right === ROUNDS ? 3 : right >= ROUNDS * .6 ? 2 : 1; return <WellDone stars={s} text={`${right} out of ${ROUNDS}!`} little={level === 'little'} onAgain={() => { setI(0); setRight(0); setCur(make()); }} onHome={onHome} />; }
  const next = good => { const r = right + (good ? 1 : 0); setTimeout(() => { setRight(r); setFlash(null); setUsed([]); setMiss(false); const ni = i + 1; setI(ni); if (ni < ROUNDS) setCur(make()); else onDone(r === ROUNDS ? 3 : r >= ROUNDS * .6 ? 2 : 1); }, good ? 800 : 1500); };
  if (level === 'little') return <div className="k-num">
    <div className="k-prog"><span style={{ width: (i / ROUNDS * 100) + '%' }} /></div>
    <div className="k-letter" onClick={() => say(cur.t[0][0])}>{cur.t[0][0].toUpperCase()}<small>{cur.t[0][0]}</small></div>
    <div className="k-opts pics">{cur.opts.map(w => <button key={w[0]} className={'k-opt big' + (flash && flash.w === w[0] ? (flash.good ? ' good' : ' bad') : '')} onClick={() => { if (flash) return; const good = w[0] === cur.t[0]; chime(good); setFlash({ w: w[0], good }); say(good ? 'Yes! ' + cur.t[0][0] + ' for ' + cur.t[0] : 'That is ' + w[0] + '. ' + cur.t[0][0] + ' is for ' + cur.t[0]); next(good); }}>{w[1]}</button>)}</div>
  </div>;
  const word = cur.t[0], got = used.map(k => ((cur.tiles || []).find(t => t.k === k) || {}).ch || '').join('');
  const tap = tile => {
    if (flash || used.includes(tile.k)) return;
    if (tile.ch !== word[got.length]) { chime(false); setMiss(true); return; }
    const u = [...used, tile.k]; setUsed(u);
    if (u.length === word.length) { chime(true); setFlash({ good: !miss }); say(word); next(!miss); }
  };
  return <div className="k-num">
    <div className="k-prog"><span style={{ width: (i / ROUNDS * 100) + '%' }} /></div>
    <button className="k-picture" onClick={() => say(word)} aria-label="Hear the word">{cur.t[1]}</button>
    <div className="k-slots">{word.split('').map((_, k) => <span key={k} className={k < got.length ? 'on' : ''}>{got[k] || ''}</span>)}</div>
    <div className="k-tiles">{cur.tiles.map(t => <button key={t.k} className="k-tile" disabled={used.includes(t.k)} onClick={() => tap(t)}>{t.ch}</button>)}</div>
    <p className="muted sm" style={{ textAlign: 'center' }}>{miss ? 'Not that one — try another letter.' : 'Tap the letters in order. Tap the picture to hear the word.'}</p>
  </div>;
}

/* ---------------- Family photo jigsaw (tap two pieces to swap) ---------------- */
export function Jigsaw({ level, photos, onDone, onHome }) {
  const pics = photos.filter(p => p.url);
  const [pic, setPic] = useState(null); const [size, setSize] = useState(level === 'little' ? 2 : 3);
  const [order, setOrder] = useState([]); const [sel, setSel] = useState(-1); const [moves, setMoves] = useState(0); const [done, setDone] = useState(false);
  const start = (p, s) => { const n = s * s; let o; do { o = shuffle([...Array(n).keys()]); } while (o.every((v, i) => v === i)); setPic(p); setSize(s); setOrder(o); setSel(-1); setMoves(0); setDone(false); if (level === 'little') say('Put the picture back together!'); };
  if (!pics.length) return <div className="k-pick"><h2>Family jigsaw</h2><p className="muted">Ask a grown-up to add family photos to the album first.</p><button className="btn" onClick={onHome}>Back</button></div>;
  if (!pic) return <div className="k-pick"><h2>Pick a family photo</h2>
    <div className="k-photos">{pics.slice(0, 12).map(p => <button key={p.id} onClick={() => start(p, size)}><img src={p.url} alt="" /></button>)}</div>
    {level !== 'little' && <div className="seg" style={{ marginTop: 12 }}>{[2, 3, 4].map(s => <button key={s} className={size === s ? 'on' : ''} onClick={() => setSize(s)}>{s * s} pieces</button>)}</div>}
  </div>;
  if (done) return <WellDone stars={moves <= size * size ? 3 : moves <= size * size * 2 ? 2 : 1} text="You fixed the photo!" little={level === 'little'} onAgain={() => setPic(null)} onHome={onHome} />;
  const tap = i => {
    if (sel < 0) return setSel(i);
    if (sel === i) return setSel(-1);
    const o = order.slice(); [o[sel], o[i]] = [o[i], o[sel]]; setOrder(o); setSel(-1); setMoves(m => m + 1);
    if (o.every((v, k) => v === k)) { chime(true); setDone(true); onDone(moves + 1 <= size * size ? 3 : moves + 1 <= size * size * 2 ? 2 : 1); }
  };
  return <div>
    <div className="k-jig" style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
      {order.map((v, i) => <button key={i} className={'k-piece' + (sel === i ? ' sel' : '') + (v === i ? ' ok' : '')} onClick={() => tap(i)} style={{ backgroundImage: `url(${pic.url})`, backgroundSize: `${size * 100}% ${size * 100}%`, backgroundPosition: `${(v % size) / (size - 1) * 100}% ${Math.floor(v / size) / (size - 1) * 100}%` }} aria-label={`Piece ${i + 1}`} />)}
    </div>
    <p className="muted sm" style={{ textAlign: 'center' }}>Tap two pieces to swap them · {moves} moves</p>
    <div style={{ textAlign: 'center' }}><button className="btn sm ghost" onClick={() => setPic(null)}>Choose another photo</button></div>
  </div>;
}

/* ---------------- History: Old or new? (little) / Which came first? (explorer) ---------------- */
export const flagOf = cc => String(cc).toUpperCase().replace(/./g, ch => String.fromCodePoint(127397 + ch.charCodeAt(0)));
let regionNames = null;
export const countryName = cc => { try { regionNames = regionNames || new Intl.DisplayNames(['en-GB'], { type: 'region' }); const n = regionNames.of(cc); return n === 'United Kingdom' ? 'United Kingdom' : n; } catch (e) { return cc; } };
const scoreOf = (r, n) => r === n ? 3 : r >= n * .7 ? 2 : 1;

function Rounds({ level, rounds, make, render, onDone, onHome, again }) {
  // Shared quiz loop: make(i) builds a round; render(cur, answer, picked) draws it; after an answer we show a short explanation and Next.
  const [i, setI] = useState(0); const [cur, setCur] = useState(() => make(0)); const [right, setRight] = useState(0); const [picked, setPicked] = useState(null);
  if (i >= rounds) return <WellDone stars={scoreOf(right, rounds)} text={`${right} out of ${rounds}!`} little={level === 'little'} onAgain={() => { setI(0); setRight(0); setPicked(null); setCur(make(0)); again && again(); }} onHome={onHome} />;
  const answer = (v, good, speech) => { if (picked) return; chime(good); setPicked({ v, good }); if (good) setRight(r => r + 1); if (speech) say(speech); };
  const next = () => { hush(); const ni = i + 1; setPicked(null); setI(ni); if (ni < rounds) setCur(make(ni)); else onDone(scoreOf(right, rounds)); };
  return <div className="k-num">
    <div className="k-prog"><span style={{ width: (i / rounds * 100) + '%' }} /></div>
    {render(cur, answer, picked)}
    {picked && <div className="k-after"><button className="btn k-nextbtn" onClick={next}>{i + 1 < rounds ? 'Next' : 'Finish'}</button></div>}
  </div>;
}

export function History({ level, onDone, onHome }) {
  if (level === 'little') {
    const deck = useMemo(() => shuffle(OLDNEW), []);
    const make = i => { const [oe, on, ne, nn] = deck[i % deck.length]; const opts = shuffle([{ e: oe, n: on, old: true }, { e: ne, n: nn, old: false }]); say(`Which one is from long ago? ${opts[0].n}, or ${opts[1].n}?`); return { opts, on }; };
    return <Rounds level={level} rounds={6} make={make} onDone={onDone} onHome={onHome} render={(cur, answer, picked) => <>
      <div className="k-q">Which one is from long ago?</div>
      <div className="k-opts">{cur.opts.map(o => <button key={o.e} aria-label={o.n} className={'k-opt big' + (picked && (o.old ? ' good' : picked.v === o.e ? ' bad' : ''))} onClick={() => answer(o.e, o.old, o.old ? `Yes! ${o.n} is from long ago.` : `Not quite. ${cur.on} is from long ago.`)}>{o.e}</button>)}</div>
      {picked && <p className="k-why">{cur.opts.map(o => (o.old ? 'Long ago: ' : 'Now: ') + o.n).join(' · ')}</p>}
    </>} />;
  }
  const make = () => { let a, b; do { [a, b] = shuffle(EVENTS).slice(0, 2); } while (Math.abs(a.y - b.y) < 20); return { pair: [a, b] }; };
  return <Rounds level={level} rounds={8} make={make} onDone={onDone} onHome={onHome} render={(cur, answer, picked) => {
    const first = cur.pair[0].y < cur.pair[1].y ? cur.pair[0] : cur.pair[1];
    return <>
      <div className="k-q">Which came first?</div>
      <div className="k-pair">{cur.pair.map(ev => <button key={ev.t} className={'k-ev' + (picked ? (ev === first ? ' good' : picked.v === ev.t ? ' bad' : '') : '')} onClick={() => answer(ev.t, ev === first)}>
        <span className="e">{ev.e}</span><b>{ev.t}</b>{picked && <span className="k-when">{ev.when}</span>}</button>)}</div>
    </>;
  }} />;
}

/* ---------------- World: Find the flag (little) / Around the world (explorer) ---------------- */
export function World({ level, places = [], onDone, onHome }) {
  const fam = places.filter(cc => /^[A-Z]{2}$/.test(cc));
  if (level === 'little') {
    const pool = [...new Set([...fam, 'GB', 'CA', 'PK', 'AE', 'SA', 'US'])];
    const make = () => { const [t, ...rest] = shuffle(pool); const opts = shuffle([t, ...shuffle(rest).slice(0, 2)]); say('Can you find the flag of ' + countryName(t) + '?'); return { t, opts }; };
    return <Rounds level={level} rounds={5} make={make} onDone={onDone} onHome={onHome} render={(cur, answer, picked) => <>
      <div className="k-q">Find the flag of {countryName(cur.t)}<button className="k-say" aria-label="Say it again" onClick={() => say('Find the flag of ' + countryName(cur.t))}><Volume2 className="ico" /></button></div>
      <div className="k-opts">{cur.opts.map(cc => <button key={cc} aria-label={countryName(cc)} className={'k-opt big k-flag' + (picked && (cc === cur.t ? ' good' : picked.v === cc ? ' bad' : ''))} onClick={() => answer(cc, cc === cur.t, cc === cur.t ? 'Yes! That is ' + countryName(cc) : 'That is ' + countryName(cc) + '. Look for ' + countryName(cur.t))}>{flagOf(cc)}</button>)}</div>
      {picked && <p className="k-why">{cur.opts.map(cc => flagOf(cc) + ' ' + countryName(cc)).join('   ')}</p>}
    </>} />;
  }
  const deck = useMemo(() => shuffle(LANDMARKS), []);
  const make = i => { const L = deck[i % deck.length]; const others = shuffle([...new Set([...FLAG_POOL, ...fam])].filter(cc => cc !== L.cc)).slice(0, 3); return { L, opts: shuffle([L.cc, ...others]) }; };
  return <Rounds level={level} rounds={8} make={make} onDone={onDone} onHome={onHome} render={(cur, answer, picked) => <>
    <div className="k-landmark"><span className="muted sm">Which country is it in?</span><b>{cur.L.n}</b><span className="muted">{cur.L.c}</span></div>
    <div className="k-pair four">{cur.opts.map(cc => <button key={cc} className={'k-ev k-cty' + (picked ? (cc === cur.L.cc ? ' good' : picked.v === cc ? ' bad' : '') : '')} onClick={() => answer(cc, cc === cur.L.cc)}>
      <span className="e">{flagOf(cc)}</span><b>{countryName(cc)}</b>{fam.includes(cc) && <span className="k-when">Family lives here</span>}</button>)}</div>
    {picked && <p className="k-why">{cur.L.f}</p>}
  </>} />;
}
