import React, { useEffect, useMemo, useState } from 'react';
import { useStore, isoWeek } from '../store.jsx';
import { Avatar } from '../ui.jsx';
import { first, nextBirthday } from '../util.js';
import { TOPICS, STICKERS } from './content.js';
import { say, hush, chime, shuffle, PlanetArt, SizeArt, CosmicArt, STAR_PATHS, GrownUpCheck, WellDone, VoicePicker } from './kit.jsx';
import FlagGame, { FlagSetup, FlagLearn } from '../games/FlagGame.jsx';
import DailyQuiz from '../games/DailyQuiz.jsx';
import { useToday } from '../today.js';
import { Sudoku, Memory, Numbers, Words, Jigsaw, History, World } from './games.jsx';
import { Lock, Volume2, ChevronLeft, ChevronRight, Timer, ExternalLink, Star, Calculator, Type, Grid3x3, Layers, Hourglass, Flag, Landmark, Puzzle, Sparkles, Newspaper, Settings2, Orbit } from 'lucide-react';

/* Kids Corner: a locked, full-screen space for children on a grown-up's phone or the kitchen tablet.
 * Two levels: 'little' (Eli, 3–4: pictures and read-aloud) and 'explorer' (Amal 6, Saim 7).
 * Leaving, changing the timer or opening a website needs the grown-up check. Nothing is posted anywhere. */

export function ageOf(m) { if (!m || !m.birthday || m.birthday.startsWith('0000')) return null; const b = nextBirthday(m); return b && b.age ? b.age - (b.days === 0 ? 0 : 1) : null; }
export function useChildren() {
  const { members, kids } = useStore();
  return useMemo(() => members.filter(m => { const a = ageOf(m); return (a !== null && a < 13) || kids.some(k => k.id === m.id); })
    .map(m => { const k = kids.find(x => x.id === m.id) || {}, a = ageOf(m); return { m, age: a, level: k.level || (a !== null && a <= 5 ? 'little' : 'explorer'), stars: k.stars || 0, weekStars: k.week === isoWeek() ? k.weekStars || 0 : 0 }; })
    .sort((a, b) => (a.age ?? 99) - (b.age ?? 99)), [members, kids]);
}

function KidsFlags({ level, onDone, onHome }) {
  const [cfg, setCfg] = useState(null); const [n, setN] = useState(0); const [learn, setLearn] = useState(false);
  if (learn) return <><h1 className="k-h1">Flags of the world</h1><FlagLearn onBack={() => setLearn(false)} /></>;
  if (!cfg) return <><h1 className="k-h1">Flags of the world</h1><FlagSetup kids little={level === 'little'} onStart={setCfg} /></>;
  return <FlagGame key={n} cfg={cfg} kids little={level === 'little'} onDone={onDone} onAgain={() => setN(n + 1)} onLearn={() => setLearn(true)} />;
}
const GAMES = [
  { id: 'flags', name: { little: 'Flags of the world', explorer: 'Flags of the world' }, I: Flag, tint: '#E3EEF9', ink: '#1F5BB5', C: KidsFlags },
  { id: 'quiz', name: { little: 'Today’s quiz', explorer: 'Today’s quiz' }, I: Sparkles, tint: '#F3E8FB', ink: '#7B2FBF', C: ({ level, onDone, onHome }) => <><h1 className="k-h1">Today’s quiz</h1><DailyQuiz kids onDone={onDone} onHome={onHome} /></> },
  { id: 'numbers', name: { little: 'Count and add', explorer: 'Quick sums' }, I: Calculator, tint: '#FFF1D6', ink: '#A05A00', C: Numbers },
  { id: 'words', name: { little: 'First sounds', explorer: 'Spell it' }, I: Type, tint: '#E7F0FF', ink: '#2E5FB8', C: Words },
  { id: 'sudoku', name: { little: 'Picture Sudoku', explorer: 'Sudoku' }, I: Grid3x3, tint: '#EDE7FB', ink: '#5B3FB8', C: Sudoku },
  { id: 'history', name: { little: 'Old or new?', explorer: 'Which came first?' }, I: Hourglass, tint: '#F3EBDD', ink: '#8A5A1E', C: History },
  { id: 'world', name: { little: 'Around the world', explorer: 'Around the world' }, I: Landmark, tint: '#E2F1F6', ink: '#0E6A7E', C: World },
  { id: 'memory', name: { little: 'Find the pairs', explorer: 'Memory match' }, I: Layers, tint: '#E4F4EC', ink: '#1E7A4C', C: Memory },
  { id: 'jigsaw', name: { little: 'Photo jigsaw', explorer: 'Family jigsaw' }, I: Puzzle, tint: '#FCE8E4', ink: '#B0412A', C: Jigsaw },
];

export default function Kids({ onExit }) {
  const { actions, photos, members } = useStore();
  const places = useMemo(() => [...new Set(members.map(m => String(m.cc || '').toUpperCase()).filter(Boolean))], [members]);
  const children = useChildren();
  const [childId, setChildId] = useState(() => localStorage.getItem('fam_kid') || '');
  const [view, setView] = useState({ v: 'home' });
  const [gate, setGate] = useState(null);           // { reason, then }
  const [limit, setLimit] = useState(() => +(localStorage.getItem('fam_kid_limit') || 0));
  const [startedAt, setStartedAt] = useState(() => +(localStorage.getItem('fam_kid_start') || Date.now()));
  const [now, setNow] = useState(Date.now());
  const [toast, setToast] = useState('');
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15000); return () => { clearInterval(t); hush(); }; }, []);
  useEffect(() => { localStorage.setItem('fam_kid_start', String(startedAt)); }, [startedAt]);
  const child = children.find(c => c.m.id === childId);
  const level = child ? child.level : 'explorer', little = level === 'little';
  const left = limit ? Math.max(0, limit * 60000 - (now - startedAt)) : null;
  const timeUp = left === 0;
  const ask = (reason, then) => setGate({ reason, then });
  const earn = async n => { if (!child) return; try { await actions.kidStars(child.m.id, n); } catch (e) { /* offline: stars will be missed, game still fine */ } const before = child.stars, after = before + n; const st = STICKERS.find(s => before < s[0] && after >= s[0]); if (st) { setToast(`New sticker: ${st[1]} ${st[2]}!`); setTimeout(() => setToast(''), 3500); if (little) say('You got a new sticker! ' + st[2]); } };
  const home = () => { hush(); setView({ v: 'home' }); };

  // ---- who's playing
  if (!child) return <div className="kids"><div className="k-wrap">
    <div className="k-top"><b>Kids Corner</b><button className="k-lock" onClick={() => ask('Leave Kids Corner', onExit)}><Lock className="ico" /> Grown-ups</button></div>
    <h1 className="k-h1">Who’s playing?</h1>
    <div className="k-who">{children.map(c => <button key={c.m.id} className="k-kid" onClick={() => { setChildId(c.m.id); localStorage.setItem('fam_kid', c.m.id); if (c.level === 'little') say('Hello ' + first(c.m.name) + '!'); }}>
      <Avatar m={c.m} size={72} /><b>{first(c.m.name)}</b><span className="muted sm">{c.age !== null ? c.age + ' years' : ''} · {c.level === 'little' ? 'Little Explorer' : 'Explorer'}</span><span className="k-starpill"><Star className="ico" /> {c.stars}</span></button>)}
    </div>
    {!children.length && <p className="muted">No children found. Add each child’s birthday in Family, or a grown-up can add them below.</p>}
    <AddChild onAsk={ask} />
    <GrownUpSettings children={children} onAsk={ask} />
  </div>{gate && <GrownUpCheck reason={gate.reason} onPass={() => { const t = gate.then; setGate(null); t(); }} onCancel={() => setGate(null)} />}</div>;

  const body = (() => {
    if (timeUp) return <div className="k-done"><div style={{ fontSize: 64 }}>🌙</div><h2>Time for a break!</h2><p className="muted">Great playing today, {first(child.m.name)}. Ask a grown-up for more time.</p>
      <div className="acts" style={{ justifyContent: 'center' }}><button className="btn" onClick={() => ask('Give more time', () => { setStartedAt(Date.now()); })}>More time</button></div></div>;
    if (view.v === 'topic') return <Topic t={view.t} level={level} onHome={home} onQuiz={() => setView({ v: 'quiz', t: view.t })} onStarLife={() => setView({ v: 'starlife' })} onLink={(u, n) => ask(`Open ${n} in the browser`, () => window.open(u, '_blank', 'noopener'))} />;
    if (view.v === 'quiz') return <Quiz t={view.t} level={level} onHome={home} onDone={earn} />;
    if (view.v === 'game') { const G = GAMES.find(g => g.id === view.g).C; return <G key={view.g + level} level={level} photos={photos} places={places} onDone={earn} onHome={home} />; }
    if (view.v === 'stickers') return <Stickers child={child} onHome={home} />;
    if (view.v === 'starlife') return <StarLife little={little} />;
    if (view.v === 'news') return <KidsNews little={little} />;
    return <KidsHome child={child} level={level} onOpen={setView} />;
  })();

  return <div className={'kids lvl-' + level}>
    <div className="k-wrap">
      <div className="k-top">
        {view.v !== 'home' && !timeUp ? <button className="k-back" onClick={home}><ChevronLeft className="ico" /> Back</button>
          : <button className="k-me" onClick={() => { setChildId(''); localStorage.removeItem('fam_kid'); home(); }} title="Switch child"><Avatar m={child.m} size={36} /><span><b>{first(child.m.name)}</b><small>Switch</small></span></button>}
        <div className="k-right">
          <button className="k-starpill" onClick={() => setView({ v: 'stickers' })} aria-label={`${child.stars} stars, open sticker book`}><Star className="ico" /> {child.stars}</button>
          <button className="k-timer" onClick={() => ask('Set a play-time limit', () => setView({ v: 'home', timer: true }))} aria-label="Play time">{limit ? <><Timer className="ico" /> {Math.ceil(left / 60000)} min</> : <Timer className="ico" />}</button>
          <button className="k-lock" onClick={() => ask('Leave Kids Corner', onExit)} aria-label="Leave Kids Corner"><Lock className="ico" /></button>
        </div>
      </div>
      {view.timer && <TimerPick limit={limit} onPick={m => { setLimit(m); localStorage.setItem('fam_kid_limit', String(m)); setStartedAt(Date.now()); setView({ v: 'home' }); }} />}
      {body}
    </div>
    {toast && <div className="toast">{toast}</div>}
    {gate && <GrownUpCheck reason={gate.reason} onPass={() => { const t = gate.then; setGate(null); t(); }} onCancel={() => setGate(null)} />}
  </div>;
}

function TimerPick({ limit, onPick }) {
  return <div className="k-timerpick"><b>Play time</b><div className="seg" style={{ margin: '8px 0 0' }}>{[0, 10, 20, 30, 45].map(m => <button key={m} className={limit === m ? 'on' : ''} onClick={() => onPick(m)}>{m ? m + ' min' : 'No limit'}</button>)}</div></div>;
}

function AddChild({ onAsk }) {
  const { members, actions } = useStore(); const kidsIds = useChildren().map(c => c.m.id);
  const [open, setOpen] = useState(false);
  const others = members.filter(m => !kidsIds.includes(m.id));
  if (!others.length) return null;
  if (!open) return <button className="btn ghost sm" style={{ marginTop: 16 }} onClick={() => onAsk('Add a child to Kids Corner', () => setOpen(true))}>Add a child</button>;
  return <div className="card" style={{ marginTop: 16 }}><b>Add a child</b><p className="muted sm">Pick the child and their level.</p>
    {others.map(m => <div key={m.id} className="row"><Avatar m={m} size={32} /><div className="grow">{m.name}</div>
      <button className="btn sm ghost" onClick={() => actions.setKidLevel(m.id, 'little')}>Little (3–4)</button><button className="btn sm ghost" onClick={() => actions.setKidLevel(m.id, 'explorer')}>Explorer (4+)</button></div>)}</div>;
}

function KidsHome({ child, level, onOpen }) {
  const little = level === 'little';
  const next = STICKERS.find(s => s[0] > child.stars);
  useEffect(() => { if (little) say('Hi ' + first(child.m.name) + '! What shall we do?'); }, []);
  return <>
    <h1 className="k-h1">{little ? `Hi ${first(child.m.name)}!` : `Hi ${first(child.m.name)} — what shall we explore?`}</h1>
    {next && <div className="k-goal"><div className="k-goalbar"><span style={{ width: Math.min(100, child.stars / next[0] * 100) + '%' }} /></div><span className="sm">{next[0] - child.stars} more {next[0] - child.stars === 1 ? 'star' : 'stars'} for the {next[1]} sticker</span></div>}
    <h2 className="k-h2">Explore</h2>
    <TodayStrip onOpen={onOpen} />
    <div className="k-topics">{Object.entries(TOPICS).map(([id, t]) => <button key={id} className="k-topic" style={{ background: t.color }} onClick={() => onOpen({ v: 'topic', t: id })}>
      <span className="k-topic-art">{t.cover ? <CosmicArt kind={t.cover} size={little ? 110 : 96} bg={false} /> : id === 'planets' ? <PlanetArt art={t.cards[7].art} size={little ? 110 : 96} /> : <span style={{ fontSize: little ? 84 : 72 }}>🦖</span>}</span>
      <span className="k-topic-txt"><b>{t.title}</b><small>{t.intro[level]}</small></span></button>)}</div>
    <h2 className="k-h2">Games</h2>
    <div className="k-games">{GAMES.map(g => <button key={g.id} className="k-game" style={{ '--gt': g.tint, '--gi': g.ink }} onClick={() => onOpen({ v: 'game', g: g.id })}><span className="k-gi"><g.I /></span><b>{g.name[level]}</b></button>)}</div>
  </>;
}

function Topic({ t: tid, level, onHome, onQuiz, onLink, onStarLife }) {
  const t = TOPICS[tid], little = level === 'little';
  const [i, setI] = useState(-1);
  const c = t.cards[i];
  useEffect(() => { if (c && little) say(c.name + '. ' + c.little); else if (i === -1 && little) say(t.intro.little); }, [i]);
  if (i === -1) return <div>
    <div className="k-topic-head" style={{ background: t.color }}><h1>{t.title}</h1><p>{t.intro[level]}</p></div>
    <div className="k-cards">{t.cards.map((x, k) => <button key={x.id} className="k-mini" onClick={() => setI(k)}>{x.cosmic ? <span className="k-cos"><CosmicArt kind={x.cosmic} size={64} /></span> : x.art ? <PlanetArt art={x.art} size={64} /> : x.len ? <span className="k-len">{x.len}<small>m</small></span> : <span className="e">{x.emoji}</span>}<b>{x.name}</b></button>)}</div>
    <div className="acts" style={{ justifyContent: 'flex-start' }}><button className="btn" onClick={onQuiz}>{little ? 'Play the picture quiz' : 'Take the quiz'}</button>
      {tid === 'universe' && <button className="btn" onClick={onStarLife}><Orbit className="ico" /> Life of a star</button>}
      {t.more.map(([n, u]) => <button key={u} className="btn ghost" onClick={() => onLink(u, n)}><ExternalLink className="ico" /> {n}</button>)}</div>
  </div>;
  return <div className="k-fact" style={{ '--tc': t.color, '--tt': t.tint }}>
    <div className={'k-fact-art' + (c.len ? ' sz' : '')}>{c.cosmic ? <CosmicArt kind={c.cosmic} size={little ? 240 : 210} label={c.name} /> : c.art ? <PlanetArt art={c.art} size={little ? 220 : 180} label={c.name} /> : c.len ? <SizeArt name={c.name} len={c.len} /> : <span className="e">{c.emoji}</span>}</div>
    <div className="k-fact-body">
      <div className="k-fact-title"><h1>{c.name}</h1><button className="k-say" onClick={() => say(c.name + '. ' + c[level])} aria-label="Read it to me"><Volume2 className="ico" /></button></div>
      {c.stat && <div className="k-stat">{c.stat}</div>}
      <p className={little ? 'k-big' : ''}>{c[level]}</p>
      {c.link && <button className="btn sm ghost" onClick={() => onLink(c.link, 'more about ' + c.name)}><ExternalLink className="ico" /> Find out more</button>}
    </div>
    <div className="k-nav">
      <button className="btn ghost" onClick={() => setI(i - 1)} aria-label="Previous"><ChevronLeft className="ico" /></button>
      <span className="muted sm">{i + 1} of {t.cards.length}</span>
      {i < t.cards.length - 1 ? <button className="btn" onClick={() => setI(i + 1)} aria-label="Next">Next <ChevronRight className="ico" /></button> : <button className="btn" onClick={onQuiz}>Quiz time</button>}
    </div>
  </div>;
}

function Quiz({ t: tid, level, onHome, onDone }) {
  const t = TOPICS[tid], little = level === 'little';
  const qs = useMemo(() => shuffle(t.quiz[level]).map(q => { if (!q.o) return q; const order = shuffle(q.o.map((_, k) => k)); return { ...q, o: order.map(k => q.o[k]), a: order.indexOf(q.a) }; }), [tid, level]);
  const [i, setI] = useState(0); const [right, setRight] = useState(0); const [flash, setFlash] = useState(null);
  const q = qs[i];
  useEffect(() => { if (q) say(q.q); }, [i]);
  if (!q) { const s = right === qs.length ? 3 : right >= qs.length * .6 ? 2 : 1; return <WellDone stars={s} text={`${right} out of ${qs.length}!`} little={little} onHome={onHome} />; }
  const pick = (k, good) => {
    if (flash) return; chime(good); setFlash({ k, good });
    if (little) say(good ? 'Yes! Well done!' : 'Good try!');
    setTimeout(() => { const r = right + (good ? 1 : 0); setRight(r); setFlash(null); if (i + 1 >= qs.length) onDone(r === qs.length ? 3 : r >= qs.length * .6 ? 2 : 1); setI(i + 1); }, good ? 800 : 1500);
  };
  const cardById = id => t.cards.find(x => x.id === id);
  return <div className="k-num">
    <div className="k-prog"><span style={{ width: (i / qs.length * 100) + '%' }} /></div>
    <div className="k-q"><span>{q.q}</span><button className="k-say" onClick={() => say(q.q)} aria-label="Read the question"><Volume2 className="ico" /></button></div>
    {little ? <div className="k-opts pics">{q.pick.map(p => { const c = cardById(p); const good = p === q.a; return <button key={p} className={'k-opt big' + (flash && flash.k === p ? (flash.good ? ' good' : ' bad') : '') + (flash && !flash.good && good ? ' good' : '')} onClick={() => pick(p, good)} aria-label={c ? c.name : p}>{c && c.cosmic ? <CosmicArt kind={c.cosmic} size={110} /> : c && c.art ? <PlanetArt art={c.art} size={96} /> : p}</button>; })}</div>
      : <div className="k-answers">{q.o.map((o, k) => <button key={o} className={'k-ans' + (flash && flash.k === k ? (flash.good ? ' good' : ' bad') : '') + (flash && !flash.good && k === q.a ? ' good' : '')} onClick={() => pick(k, k === q.a)}>{o}</button>)}</div>}
  </div>;
}

function Stickers({ child }) {
  return <div>
    <h1 className="k-h1">{first(child.m.name)}’s sticker book</h1>
    <p className="muted">{child.stars} stars so far{child.weekStars ? ` · ${child.weekStars} this week` : ''}</p>
    <div className="k-stickers">{STICKERS.map(([n, e, name]) => { const got = child.stars >= n; return <div key={name} className={'k-sticker' + (got ? ' got' : '')}><span className="e">{got ? e : '?'}</span><b>{got ? name : `${n} stars`}</b></div>; })}</div>
  </div>;
}

// Home screen card for grown-ups: the family star jar
export function StarJar({ onOpen }) {
  const children = useChildren();
  if (!children.length) return null;
  const total = children.reduce((a, c) => a + c.weekStars, 0);
  return <section className="card">
    <div className="ch"><h3>Kids Corner</h3><button className="lk" onClick={onOpen}>Open</button></div>
    <div className="sm muted" style={{ marginBottom: 6 }}>{total ? `${total} stars earned this week` : 'Learning games and facts for the children — locked, no ads.'}</div>
    {children.map(c => <div className="row" key={c.m.id}><Avatar m={c.m} size={32} /><div className="grow"><div className="nm">{first(c.m.name)}</div><div className="ds">{c.level === 'little' ? 'Little Explorer' : 'Explorer'}</div></div><span className="pill">★ {c.weekStars} this week</span></div>)}
  </section>;
}

// Grown-ups: change a child's level and the read-aloud voice
function GrownUpSettings({ children, onAsk }) {
  const { actions } = useStore(); const [open, setOpen] = useState(false);
  if (!children.length) return null;
  if (!open) return <button className="btn ghost sm" style={{ marginTop: 10, marginLeft: 8 }} onClick={() => onAsk('Change levels and voice', () => setOpen(true))}><Settings2 className="ico" /> Levels & voice</button>;
  return <div className="card" style={{ marginTop: 16 }}><b>Levels</b><p className="muted sm">Little: big pictures, everything read aloud. Explorer: harder facts, quizzes and games — with a read-aloud button on everything, so it suits a bright 4-year-old too.</p>
    {children.map(c => <div key={c.m.id} className="row"><Avatar m={c.m} size={32} /><div className="grow">{first(c.m.name)}{c.age !== null ? ` · ${c.age}` : ''}</div>
      <div className="seg" style={{ margin: 0 }}>{['little', 'explorer'].map(l => <button key={l} className={c.level === l ? 'on' : ''} onClick={() => actions.setKidLevel(c.m.id, l)}>{l === 'little' ? 'Little' : 'Explorer'}</button>)}</div></div>)}
    <b style={{ display: 'block', marginTop: 16 }}>Read-aloud voice</b><VoicePicker /></div>;
}

// New today: a strip at the top of Kids Corner (news for kids + today's quiz)
function TodayStrip({ onOpen }) {
  const { today } = useToday();
  const n = today && today.kids ? today.kids.length : 0;
  return <div className="k-today">
    <a className="k-tcard k-explore" href="/explore/"><Orbit className="ico" /><span><b>Explorer: Space &amp; Dinosaurs</b><small>3D planets, films, black holes, fossil digs</small></span></a>
    <button className="k-tcard" onClick={() => onOpen({ v: 'news' })}><Newspaper className="ico" /><span><b>What’s happening in the world</b><small>{n ? `${n} stories for children today` : 'Science, space, animals and inventions'}</small></span></button>
    <button className="k-tcard" onClick={() => onOpen({ v: 'game', g: 'quiz' })}><Sparkles className="ico" /><span><b>Today’s quiz</b><small>New questions every morning</small></span></button>
  </div>;
}

function KidsNews({ little }) {
  const { today, err } = useToday();
  const items = (today && today.kids) || [];
  useEffect(() => { if (items[0] && little) say(items[0].title + '. ' + items[0].text); }, [items.length]);
  return <div>
    <h1 className="k-h1">What’s happening in the world</h1>
    {!today && <p className="muted">{err || 'Loading…'}</p>}
    {today && !items.length && <p className="muted">{today.ai === false ? 'Stories for children appear here once the AI is switched on by a grown-up.' : 'Today’s stories are being written — check back in a minute.'}</p>}
    <div className="k-news">{items.map((x, k) => <article key={k} className="k-story"><div className="k-story-h"><span className="pill">{x.topic}</span><button className="k-say" aria-label="Read it to me" onClick={() => say(x.title + '. ' + x.text)}><Volume2 className="ico" /></button></div><h3>{x.title}</h3><p>{x.text}</p>{x.think && <p className="k-think"><b>Think about it:</b> {x.think}</p>}</article>)}</div>
    {items.length > 0 && <p className="muted xs">Written for children by AI from today’s news. A grown-up can check the details.</p>}
  </div>;
}

// Life of a star: two journeys, step by step
function StarLife({ little }) {
  const [path, setPath] = useState('sun'); const [k, setK] = useState(0);
  const P = STAR_PATHS[path], st = P.steps[k];
  useEffect(() => { say(st[1] + '. ' + st[2]); }, [path, k]);
  return <div className="k-life">
    <h1 className="k-h1">Life of a star</h1>
    <div className="seg">{Object.entries(STAR_PATHS).map(([id, x]) => <button key={id} className={path === id ? 'on' : ''} onClick={() => { setPath(id); setK(0); }}>{x.name}</button>)}</div>
    <div className="k-life-stage"><CosmicArt kind={st[0]} size={little ? 260 : 230} label={st[1]} /></div>
    <h2>{st[1]}</h2><p>{st[2]}</p>
    <div className="k-life-track">{P.steps.map((s, i) => <button key={i} className={'k-life-dot' + (i === k ? ' on' : i < k ? ' past' : '')} onClick={() => setK(i)} aria-label={s[1]}><CosmicArt kind={s[0]} size={52} bg={false} /><small>{s[1]}</small></button>)}</div>
    <div className="k-nav"><button className="btn ghost" disabled={!k} onClick={() => setK(k - 1)}><ChevronLeft className="ico" /></button><span className="muted sm">{k + 1} of {P.steps.length}</span><button className="btn" disabled={k >= P.steps.length - 1} onClick={() => setK(k + 1)}>Next <ChevronRight className="ico" /></button></div>
  </div>;
}
