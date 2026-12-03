import React, { useEffect, useMemo, useState } from 'react';
import { Undo2, Eraser, Pencil, Lightbulb, Timer, RotateCcw } from 'lucide-react';

/* Grown-up Sudoku: 9×9, four levels, every puzzle has exactly one answer.
 * Notes (pencil marks), undo, hints, mistake count, timer, best times, and your game is saved if you leave. */

export const LEVELS = { easy: { name: 'Easy', clues: 40 }, medium: { name: 'Medium', clues: 32 }, hard: { name: 'Hard', clues: 27 }, expert: { name: 'Expert', clues: 23 } };
const box = i => Math.floor(Math.floor(i / 9) / 3) * 3 + Math.floor((i % 9) / 3);
const bits = m => { let c = 0; while (m) { m &= m - 1; c++; } return c; };

// Fast solver: bit masks + "fewest options first". Counts solutions up to `limit`.
export function solve(grid, limit = 2, random = false) {
  const g = grid.slice(), R = Array(9).fill(0), C = Array(9).fill(0), B = Array(9).fill(0);
  for (let i = 0; i < 81; i++) if (g[i]) { const b = 1 << g[i], r = Math.floor(i / 9), c = i % 9, x = box(i); if ((R[r] | C[c] | B[x]) & b) return { count: 0 }; R[r] |= b; C[c] |= b; B[x] |= b; }
  let count = 0, first = null;
  const rec = () => {
    let best = -1, bestM = 0, bestN = 10;
    for (let i = 0; i < 81; i++) if (!g[i]) { const m = ~(R[Math.floor(i / 9)] | C[i % 9] | B[box(i)]) & 0x3FE, n = bits(m); if (n < bestN) { best = i; bestM = m; bestN = n; if (!n) return false; if (n === 1) break; } }
    if (best < 0) { count++; if (!first) first = g.slice(); return count >= limit; }
    const r = Math.floor(best / 9), c = best % 9, x = box(best);
    let ds = []; for (let d = 1; d <= 9; d++) if (bestM & (1 << d)) ds.push(d);
    if (random) ds = ds.sort(() => Math.random() - .5);
    for (const d of ds) { const b = 1 << d; g[best] = d; R[r] |= b; C[c] |= b; B[x] |= b; if (rec()) return true; g[best] = 0; R[r] &= ~b; C[c] &= ~b; B[x] &= ~b; }
    return false;
  };
  rec(); return { count, solution: first };
}
export function generate(level) {
  const full = solve(Array(81).fill(0), 1, true).solution;
  const puz = full.slice(), target = LEVELS[level].clues;
  let clues = 81;
  for (const i of [...Array(81).keys()].sort(() => Math.random() - .5)) {
    if (clues <= target) break;
    const keep = puz[i]; puz[i] = 0;
    if (solve(puz, 2).count !== 1) puz[i] = keep; else clues--;
  }
  return { puz, sol: full, level, clues };
}

const SAVE = 'fam_sudoku9';
const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
export const bestTime = lv => +(localStorage.getItem('fam_sdkbest_' + lv) || 0);

export default function Sudoku9({ onExit }) {
  const saved = useMemo(() => { try { return JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch (e) { return null; } }, []);
  const [game, setGame] = useState(saved && !saved.won ? saved : null);
  const [busy, setBusy] = useState(false);
  const start = lv => { setBusy(true); setTimeout(() => { const g = generate(lv); setGame({ ...g, cur: g.puz.slice(), notes: Array(81).fill(0), mistakes: 0, hints: 0, secs: 0, hist: [], won: false }); setBusy(false); }, 30); };
  if (!game) return <div className="sdk-pick">
    <h2 className="h2">New Sudoku</h2>
    <div className="sdk-levels">{Object.entries(LEVELS).map(([k, l]) => <button key={k} className="sdk-level" disabled={busy} onClick={() => start(k)}><b>{l.name}</b><span className="muted sm">{l.clues} given · best {bestTime(k) ? fmt(bestTime(k)) : '—'}</span></button>)}</div>
    {busy && <p className="muted">Making a puzzle with exactly one answer…</p>}
  </div>;
  return <Board game={game} setGame={setGame} onNew={() => { localStorage.removeItem(SAVE); setGame(null); }} />;
}

function Board({ game, setGame, onNew }) {
  const [sel, setSel] = useState(game.cur.findIndex(v => !v));
  const [notesOn, setNotesOn] = useState(false);
  const g = game;
  useEffect(() => { if (g.won) return; const t = setInterval(() => setGame(x => ({ ...x, secs: x.secs + (document.hidden ? 0 : 1) })), 1000); return () => clearInterval(t); }, [g.won]);
  useEffect(() => { localStorage.setItem(SAVE, JSON.stringify(g)); }, [g]);
  const given = i => g.puz[i] !== 0;
  const put = (d) => {
    if (sel < 0 || given(sel) || g.won) return;
    setGame(x => {
      const cur = x.cur.slice(), notes = x.notes.slice(), hist = x.hist.concat([[sel, cur[sel], notes[sel]]]).slice(-200);
      let mistakes = x.mistakes;
      if (notesOn && d) { notes[sel] ^= 1 << d; cur[sel] = 0; }
      else {
        cur[sel] = cur[sel] === d ? 0 : d; notes[sel] = 0;
        if (d && cur[sel] === d) {
          if (d !== x.sol[sel]) mistakes++;
          else { const r = Math.floor(sel / 9), c = sel % 9, b = box(sel); for (let k = 0; k < 81; k++) if (Math.floor(k / 9) === r || k % 9 === c || box(k) === b) notes[k] &= ~(1 << d); }
        }
      }
      const won = cur.every((v, k) => v === x.sol[k]);
      if (won) { const b = bestTime(x.level); if (!b || x.secs < b) localStorage.setItem('fam_sdkbest_' + x.level, String(x.secs)); }
      return { ...x, cur, notes, hist, mistakes, won };
    });
  };
  const undo = () => setGame(x => { if (!x.hist.length) return x; const [i, v, n] = x.hist[x.hist.length - 1]; const cur = x.cur.slice(), notes = x.notes.slice(); cur[i] = v; notes[i] = n; return { ...x, cur, notes, hist: x.hist.slice(0, -1) }; });
  const hint = () => {
    const target = sel >= 0 && !given(sel) && g.cur[sel] !== g.sol[sel] ? sel : g.cur.findIndex((v, k) => v !== g.sol[k]);
    if (target < 0) return; setSel(target);
    setGame(x => { const cur = x.cur.slice(); cur[target] = x.sol[target]; const won = cur.every((v, k) => v === x.sol[k]); return { ...x, cur, hints: x.hints + 1, won, hist: x.hist.concat([[target, x.cur[target], x.notes[target]]]) }; });
  };
  useEffect(() => {
    const k = e => {
      if (e.target.tagName === 'INPUT') return;
      if (/^[1-9]$/.test(e.key)) put(+e.key);
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') put(0);
      else if (e.key === 'n' || e.key === 'N') setNotesOn(v => !v);
      else if (e.key.startsWith('Arrow') && sel >= 0) { const d = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key]; setSel(s => Math.min(80, Math.max(0, s + d))); e.preventDefault(); }
      else if ((e.metaKey || e.ctrlKey) && e.key === 'z') undo();
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  });
  const sv = sel >= 0 ? g.cur[sel] : 0;
  const left = d => 9 - g.cur.filter((v, k) => v === d && v === g.sol[k]).length;
  return <div className="sdk">
    <div className="sdk-top"><span className="pill">{LEVELS[g.level].name}</span><span className="sdk-stat"><Timer className="ico" />{fmt(g.secs)}</span><span className="sdk-stat">Mistakes {g.mistakes}</span><span className="sdk-stat">Hints {g.hints}</span><button className="lk" onClick={onNew}>New game</button></div>
    <div className="sdk-grid" role="grid">{g.cur.map((v, i) => {
      const r = Math.floor(i / 9), c = i % 9, peer = sel >= 0 && (Math.floor(sel / 9) === r || sel % 9 === c || box(sel) === box(i));
      const cls = ['sdk-c', given(i) && 'given', i === sel && 'sel', peer && i !== sel && 'peer', v && sv && v === sv && i !== sel && 'same', v && !given(i) && v !== g.sol[i] && 'wrong', c % 3 === 2 && c < 8 && 'br', r % 3 === 2 && r < 8 && 'bb'].filter(Boolean).join(' ');
      return <button key={i} className={cls} onClick={() => setSel(i)} aria-label={`Row ${r + 1} column ${c + 1}${v ? ', ' + v : ''}`}>
        {v ? v : g.notes[i] ? <span className="sdk-n">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => <i key={d}>{g.notes[i] & (1 << d) ? d : ''}</i>)}</span> : ''}</button>;
    })}</div>
    {g.won ? <div className="sdk-won"><h3>Solved in {fmt(g.secs)}</h3><p className="muted">{g.mistakes} mistakes · {g.hints} hints{bestTime(g.level) === g.secs ? ' · new best time!' : ''}</p><button className="btn" onClick={onNew}><RotateCcw className="ico" /> Another puzzle</button></div> : <>
      <div className="sdk-tools">
        <button onClick={undo}><Undo2 className="ico" />Undo</button>
        <button onClick={() => put(0)}><Eraser className="ico" />Erase</button>
        <button className={notesOn ? 'on' : ''} onClick={() => setNotesOn(v => !v)}><Pencil className="ico" />Notes {notesOn ? 'on' : 'off'}</button>
        <button onClick={hint}><Lightbulb className="ico" />Hint</button>
      </div>
      <div className="sdk-pad">{[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => <button key={d} disabled={!left(d)} onClick={() => put(d)}>{d}<small>{left(d) || ''}</small></button>)}</div>
    </>}
  </div>;
}
