import React, { useState } from 'react';
import { useStore } from '../store.jsx';
import { useSheet, useToast } from '../ui.jsx';
import Sudoku9, { bestTime, LEVELS } from '../games/Sudoku9.jsx';
import FlagGame, { FlagSetup, FlagLearn } from '../games/FlagGame.jsx';
import DailyQuiz from '../games/DailyQuiz.jsx';
import { useChildren } from '../kids/Kids.jsx';
import { VoicePicker } from '../kids/kit.jsx';
import { flagOf } from '../world.js';
import { Grid3x3, Flag, Sparkles, ChevronLeft, ChevronRight, Rocket, Volume2, MessageSquarePlus, Orbit } from 'lucide-react';

/* Games: the children's Kids Corner and the grown-ups' games, one tap from the menu. */
export default function Games() {
  const [v, setV] = useState({ v: 'hub' });
  const back = <button className="back" onClick={() => setV({ v: 'hub' })}><ChevronLeft className="ico" /> Games</button>;
  if (v.v === 'sudoku') return <>{back}<Sudoku9 /></>;
  if (v.v === 'flags') return <>{back}<h2 className="h2">Flags of the world</h2>{v.cfg
    ? <FlagGame key={v.n} cfg={v.cfg} onAgain={() => setV({ v: 'flags', cfg: v.cfg, n: (v.n || 0) + 1 })} onLearn={() => setV({ v: 'learn' })} />
    : <FlagSetup onStart={cfg => setV({ v: 'flags', cfg, n: 1 })} />}</>;
  if (v.v === 'learn') return <>{back}<h2 className="h2">Learn the flags</h2><FlagLearn onBack={() => setV({ v: 'flags' })} /></>;
  if (v.v === 'quiz') return <>{back}<h2 className="h2">Today’s quiz</h2><DailyQuiz onHome={() => setV({ v: 'hub' })} /></>;
  return <Hub open={x => setV(x)} />;
}

function Hub({ open }) {
  const kids = useChildren(); const { open: sheet } = useSheet();
  const stars = kids.reduce((a, c) => a + c.weekStars, 0);
  const best = Object.keys(LEVELS).filter(k => bestTime(k)).map(k => LEVELS[k].name + ' ' + Math.floor(bestTime(k) / 60) + ':' + String(bestTime(k) % 60).padStart(2, '0'));
  return <>
    <div className="h1" style={{ marginBottom: 14 }}>Games</div>
    <button className="gm-kids" onClick={() => window.dispatchEvent(new CustomEvent('fam:kids'))}>
      <span className="gm-kids-art" aria-hidden><Rocket /></span>
      <span className="grow"><b>Kids Corner</b><span>The universe, dinosaurs, flags of the world, history, Sudoku and maths — locked so children can’t wander off.{stars ? ` ${stars} stars this week.` : ''}</span></span>
      <ChevronRight className="ico" />
    </button>
    <a className="gm-kids gm-explore" href="/explore/">
      <span className="gm-kids-art" aria-hidden><Orbit /></span>
      <span className="grow"><b>Eli’s Explorer — Space &amp; Dinosaurs</b><span>A 3D solar system, narrated films, real NASA pictures, a black hole lab, fossil digs and chats with Nova and Rex. Add it to the Home Screen as its own app.</span></span>
      <ChevronRight className="ico" />
    </a>
    <h2 className="h2" style={{ marginTop: 22 }}>For grown-ups</h2>
    <div className="gm-grid">
      <button className="gm-tile" onClick={() => open({ v: 'sudoku' })}><span className="gm-ic s"><Grid3x3 /></span><b>Sudoku</b><span>Easy to Expert · notes, hints, best times</span>{best.length > 0 && <small>Best: {best.join(' · ')}</small>}</button>
      <button className="gm-tile" onClick={() => open({ v: 'flags' })}><span className="gm-ic f">{flagOf('BR')}</span><b>Flags of the world</b><span>All 196 countries, plus Scotland, England and Wales · by region</span></button>
      <button className="gm-tile" onClick={() => open({ v: 'quiz' })}><span className="gm-ic q"><Sparkles /></span><b>Today’s quiz</b><span>10 new questions every morning from the day’s science, tech and world news</span></button>
    </div>
    <div className="gm-foot">
      <button className="btn ghost sm" onClick={() => sheet(<VoiceSheet />)}><Volume2 className="ico" /> Read-aloud voice</button>
      <button className="btn ghost sm" onClick={() => sheet(<SuggestSheet />)}><MessageSquarePlus className="ico" /> Suggest a game or improvement</button>
    </div>
  </>;
}

function VoiceSheet() {
  return <div><h2>Read-aloud voice</h2><p className="muted sm">Pick the most natural-sounding voice on this device. The best ones say Natural, Enhanced or Premium.</p><VoicePicker /></div>;
}

// Ideas go on the family Ideas board, where Khurram can pick them up for the next update
export function SuggestSheet() {
  const { actions } = useStore(); const { close } = useSheet(); const toast = useToast();
  const [t, setT] = useState('');
  const send = async () => { if (!t.trim()) return; await actions.addIdea('App idea: ' + t.trim(), 'other'); toast('Thanks — added to Ideas'); close(); };
  return <div><h2>Suggest an improvement</h2><p className="muted sm">A new game, a topic for the children, something that annoys you. It goes on the family Ideas board for the next update.</p>
    <textarea className="f" rows={4} value={t} onChange={e => setT(e.target.value)} placeholder="e.g. A chess puzzle of the day" />
    <div className="acts"><button className="btn" onClick={send} disabled={!t.trim()}>Send idea</button></div></div>;
}
