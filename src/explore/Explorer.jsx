import React, { lazy, Suspense, useEffect, useState } from 'react';
import { DEEP, VIDEOS, FILMS, ERAS, DINOS, NOT_DINOS, IMG } from './data.js';
import { useWiki, useNasa, wikiPic, dinoPic, tex, markSeen, useStars, auto, useNarrating, setNarrating } from './media.js';
import Film from './Film.jsx';
import { ChatQuiz, Guide, BlackHoleLab, GravityLab, FossilDig } from './Play.jsx';
import { VoicePicker } from '../kids/kit.jsx';
import { say, hush } from './speech.js';
import { ChevronLeft, Star, Volume2, VolumeX, Sun as SunIcon, Orbit, Telescope, Clapperboard, Video, Atom, Rocket, MessageCircle, Hourglass, Bone, Ruler, HelpCircle, Settings2, X, Home, Sparkles, BookOpen } from 'lucide-react';

const Solar3D = lazy(() => import('./Solar3D.jsx'));   // three.js only loads when needed
import StarSizes from './StarSizes.jsx';
import Scale from './Scale.jsx';
import Atlas from './Atlas.jsx';
import { ATLAS_COUNT } from './atlas.js';
import { COSMOS } from './cosmos.js';

export default function Explorer() {
  const [nav, setNav] = useState(() => { try { return JSON.parse(sessionStorage.getItem('ex_nav')) || [{ v: 'home' }]; } catch (e) { return [{ v: 'home' }]; } });
  const cur = nav[nav.length - 1];
  const go = (v, replace) => { hush(); setNav(n => replace ? n.slice(0, -1).concat(v) : n.concat(v)); window.scrollTo(0, 0); };
  const back = () => { hush(); setNav(n => n.length > 1 ? n.slice(0, -1) : n); };
  useEffect(() => { sessionStorage.setItem('ex_nav', JSON.stringify(nav)); }, [nav]);
  useEffect(() => { const f = () => back(); window.addEventListener('ex:back', f); return () => window.removeEventListener('ex:back', f); }, []);
  const stars = useStars(); const narr = useNarrating();
  const world = cur.world || (cur.v.startsWith('dino') || ['era', 'dig', 'size'].includes(cur.v) ? 'dino' : cur.v === 'home' ? 'home' : 'space');
  const [settings, setSettings] = useState(false);
  if (cur.v === 'film') return <Film film={FILMS[cur.id]} onClose={back} onDone={() => markSeen('film:' + cur.id)} />;
  return <div className={'ex w-' + world + (cur.v === 'solar' || cur.v === 'bh' || cur.v === 'stars' || cur.v === 'cosmos' ? ' full' : '')}>
    <header className="ex-top">
      {nav.length > 1 ? <button className="ex-back" onClick={back}><ChevronLeft /> Back</button> : <a className="ex-back" href="/"><Home /> Family</a>}
      <span className="grow" />
      <button className={'ex-icon' + (narr ? ' on' : '')} onClick={() => { hush(); setNarrating(!narr); }} aria-label={narr ? 'Narrator on — tap to turn off' : 'Narrator off — tap to turn on'}>{narr ? <Volume2 /> : <VolumeX />}</button>
      <span className="ex-stars"><Star /> {stars}</span>
      <button className="ex-icon" onClick={() => setSettings(true)} aria-label="Grown-up settings"><Settings2 /></button>
    </header>
    <main className="ex-main">
      {cur.v === 'home' && <HomeScreen go={go} />}
      {cur.v === 'space' && <SpaceHub go={go} />}
      {cur.v === 'dino' && <DinoHub go={go} />}
      {cur.v === 'solar' && <Suspense fallback={<div className="ex-empty">Loading the solar system…</div>}><Solar3D /></Suspense>}
      {cur.v === 'stars' && <StarSizes />}
      {cur.v === 'cosmos' && <Scale items={COSMOS} />}
      {cur.v === 'atlas' && <Atlas go={go} open={cur.open} />}
      {cur.v === 'deep' && <Deep go={go} />}
      {cur.v === 'pic' && <PicView item={DEEP.find(d => d.id === cur.id)} />}
      {cur.v === 'videos' && <Videos />}
      {cur.v === 'bh' && <BlackHoleLab />}
      {cur.v === 'grav' && <><h1 className="ex-h1">How high could you jump?</h1><GravityLab /></>}
      {cur.v === 'chat' && <><h1 className="ex-h1 ex-chat-h"><Guide who={cur.world} size={40} /> Chat with {cur.world === 'space' ? 'Nova' : 'Rex'}</h1><ChatQuiz world={cur.world} /></>}
      {cur.v === 'era' && <Era id={cur.id} go={go} />}
      {cur.v === 'dinos' && <DinoGrid go={go} />}
      {cur.v === 'dinopage' && <DinoPage d={DINOS.find(x => x.id === cur.id)} go={go} />}
      {cur.v === 'dig' && <><h1 className="ex-h1">Fossil dig</h1><FossilDig /></>}
      {cur.v === 'size' && <SizeLab />}
      {cur.v === 'notdino' && <NotDinos />}
    </main>
    {settings && <div className="ex-sheet" onClick={e => e.target === e.currentTarget && setSettings(false)}><div className="ex-sheet-in"><div className="row-h"><h2>Narrator</h2><button className="ex-x" onClick={() => setSettings(false)} aria-label="Close"><X /></button></div>
      <p className="vp-note">The narrator is {narr ? 'on' : 'off'}. It reads with a natural recorded voice (Emma). When it is off, nothing is read out unless you tap a speaker button. The phone voice below is only used for the rare lines that have not been recorded, such as today's AI quiz.</p>
      <button className="vp-toggle" onClick={() => setNarrating(!narr)}>{narr ? 'Turn the narrator off' : 'Turn the narrator on'}</button>
      <VoicePicker /></div></div>}
  </div>;
}

/* ---------------- Home: two worlds ---------------- */
function HomeScreen({ go }) {
  const rexPic = dinoPic('Tyrannosaurus', 'art');
  useEffect(() => { const t = setTimeout(() => auto('Hello Commander Eli! Where shall we explore today? Space, or the dinosaurs?'), 500); return () => clearTimeout(t); }, []);
  return <div className="home">
    <h1 className="home-h">Where shall we explore, <span>Eli</span>?</h1>
    <div className="portals">
      <button className="portal space" onClick={() => go({ v: 'space' })}>
        <div className="globe" style={{ backgroundImage: `url(${tex('earth_daymap')})` }}><div className="globe-shade" /></div>
        <b>Space</b><span>Planets, stars, black holes and the edge of the universe</span>
      </button>
      <button className="portal dino" onClick={() => go({ v: 'dino' })}>
        <div className="dino-art">{rexPic ? <img src={rexPic.src} alt="" /> : null}</div>
        <b>Dinosaurs</b><span>The Triassic, the Jurassic, the Cretaceous — and the asteroid</span>
      </button>
    </div>
  </div>;
}

const Tile = ({ I, title, line, onClick, tone }) => <button className={'tile ' + (tone || '')} onClick={onClick}><span className="tile-i"><I /></span><b>{title}</b><span>{line}</span></button>;

function SpaceHub({ go }) {
  useEffect(() => { auto('Space! Spin the solar system, see real telescope pictures, or chat with Nova.'); }, []);
  return <>
    <h1 className="ex-h1">Space</h1>
    <div className="tiles">
      <Tile I={Orbit} title="Solar system in 3D" line="Spin it, zoom in, tap a planet" onClick={() => go({ v: 'solar' })} tone="hero" />
      <Tile I={Sparkles} title="Everything, smallest to biggest" line="Planets, stars, black holes, nebulae, galaxies… all the way to the multiverse" onClick={() => go({ v: 'cosmos' })} tone="hero" />
      <Tile I={BookOpen} title="Space encyclopedia" line={`${ATLAS_COUNT} moons, exoplanets, pulsars, nebulae, galaxies, constellations and mysteries`} onClick={() => go({ v: 'atlas' })} tone="hero" />
      <Tile I={SunIcon} title="Biggest stars" line="From Earth to UY Scuti and beyond — smallest to biggest" onClick={() => go({ v: 'stars' })} tone="hero" />
      <Tile I={Clapperboard} title="Film: The life of a star" line="From a cloud of gas to a black hole" onClick={() => go({ v: 'film', id: 'star' })} />
      <Tile I={Clapperboard} title="Film: To the edge of the universe" line="From Earth to the farthest galaxies" onClick={() => go({ v: 'film', id: 'journey' })} />
      <Tile I={Telescope} title="Telescope pictures" line="Real photos from Webb, Hubble and NASA" onClick={() => go({ v: 'deep' })} />
      <Tile I={Video} title="Space videos" line="Rockets, Mars landings, black holes" onClick={() => go({ v: 'videos' })} />
      <Tile I={Atom} title="Black hole lab" line="Throw stars into a black hole" onClick={() => go({ v: 'bh' })} />
      <Tile I={Rocket} title="Gravity lab" line="How high could you jump on the Moon?" onClick={() => go({ v: 'grav' })} />
      <Tile I={MessageCircle} title="Chat with Nova" line="Space riddles and big questions" onClick={() => go({ v: 'chat', world: 'space' })} tone="chat" />
    </div>
  </>;
}

function DinoHub({ go }) {
  useEffect(() => { auto('Dinosaurs! Travel back in time, watch the films, dig for fossils, or chat with Rex.'); }, []);
  return <>
    <h1 className="ex-h1">Dinosaurs</h1>
    <div className="timeline-mini">{ERAS.map(e => <button key={e.id} style={{ '--c': e.color, flex: e.from - e.to }} onClick={() => go({ v: 'era', id: e.id })}><b>{e.name}</b><span>{e.from}–{e.to} million years ago</span></button>)}</div>
    <div className="tiles">
      <Tile I={Clapperboard} title="Film: Dawn of the dinosaurs" line="How the first dinosaurs appeared" onClick={() => go({ v: 'film', id: 'dawn' })} tone="hero" />
      <Tile I={Clapperboard} title="Film: The age of giants" line="The Jurassic" onClick={() => go({ v: 'film', id: 'giants' })} />
      <Tile I={Clapperboard} title="Film: Kings of the Cretaceous" line="T. rex, Triceratops, Spinosaurus" onClick={() => go({ v: 'film', id: 'kings' })} />
      <Tile I={Clapperboard} title="Film: The last day" line="The asteroid — and the dinosaurs that survived" onClick={() => go({ v: 'film', id: 'lastday' })} />
      <Tile I={Hourglass} title="All the dinosaurs" line="17 dinosaurs, real fossils and how they looked" onClick={() => go({ v: 'dinos' })} />
      <Tile I={Bone} title="Fossil dig" line="Brush away the sand — whose bones are they?" onClick={() => go({ v: 'dig' })} />
      <Tile I={Ruler} title="How big next to me?" line="Stand next to a dinosaur" onClick={() => go({ v: 'size' })} />
      <Tile I={HelpCircle} title="Dinosaur or not?" line="Some famous “dinosaurs” weren’t!" onClick={() => go({ v: 'notdino' })} />
      <Tile I={MessageCircle} title="Chat with Rex" line="Dinosaur riddles and big questions" onClick={() => go({ v: 'chat', world: 'dino' })} tone="chat" />
    </div>
  </>;
}

/* ---------------- Telescope pictures ---------------- */
function Deep({ go }) {
  return <>
    <h1 className="ex-h1">Telescope pictures</h1>
    <div className="pics">{DEEP.map(d => <PicCard key={d.id} d={d} onClick={() => go({ v: 'pic', id: d.id })} />)}</div>
    <p className="ex-credit">Pictures from NASA’s image library (public domain), found fresh from NASA.</p>
  </>;
}
const deepSpec = d => d.wiki ? null : { q: d.q, id: d.nid, must: d.must };
function useDeep(d) {   // a telescope picture from NASA, or from Wikipedia (the black hole image is not in NASA's library)
  const n = useNasa(deepSpec(d), 'image'), w = useWiki(d.wiki);
  if (d.wiki) { const p = wikiPic(w.data); return { data: p ? [{ src: p.src, title: d.name, credit: 'Event Horizon Telescope / Wikimedia Commons' }] : null, err: w.err }; }
  return n;
}
function PicCard({ d, onClick }) {
  const { data, err } = useDeep(d); const it = data && data[0];
  return <button className="pic" onClick={onClick}>{it ? <img src={it.src} alt="" loading="lazy" /> : <span className="pic-wait">{err ? 'Picture unavailable' : ''}</span>}<span className="pic-l"><small>{d.kind}</small><b>{d.name}</b></span></button>;
}
function PicView({ item }) {
  const { data } = useDeep(item); const [k, setK] = useState(0); const [rev, setRev] = useState(false);
  const it = data && data[k];
  useEffect(() => { auto(item.name + '. ' + item.fact); markSeen('pic:' + item.id); }, []);
  return <div className="pv">
    <div className="pv-img">{it ? <img src={it.src} alt={it.title} /> : <div className="pic-wait">Loading from NASA…</div>}</div>
    <div className="pv-body">
      <div className="row-h"><h1 className="ex-h1" style={{ margin: 0 }}>{item.name}</h1><button className="ex-say" onClick={() => say(item.fact)} aria-label="Read it"><Volume2 /></button></div>
      <p className="pv-fact">{item.fact}</p>
      <div className="ex-ask"><b>{item.ask}</b>{rev ? <p>{item.answer}</p> : <button className="ex-btn sm" onClick={() => { setRev(true); say(item.answer); }}>Tell me</button>}</div>
      {data && data.length > 1 && <button className="ex-link" onClick={() => setK((k + 1) % data.length)}>Another picture ({k + 1} of {data.length})</button>}
      {it && <p className="ex-credit">{it.title} · {it.credit}</p>}
    </div>
  </div>;
}

/* ---------------- Videos (NASA) ---------------- */
function Videos() {
  const [open, setOpen] = useState(null);
  return <>
    <h1 className="ex-h1">Space videos</h1>
    <div className="vids">{VIDEOS.map(v => <VidCard key={v.id} v={v} onOpen={setOpen} />)}</div>
    {open && <div className="vid-full"><button className="ex-x light" onClick={() => setOpen(null)} aria-label="Close"><X /></button><video src={open.src} poster={open.poster} controls autoPlay playsInline /><p>{open.title} · {open.credit}</p></div>}
    <p className="ex-credit">Videos from NASA’s library (public domain). A grown-up may want to watch one first — some are explained by scientists for older viewers.</p>
  </>;
}
function VidCard({ v, onOpen }) {
  const { data, err } = useNasa({ q: v.q, id: v.nid, must: v.must }, 'video'); const it = data && data[0];
  return <button className="vid" disabled={!it} onClick={() => it && onOpen(it)}>{it && it.poster ? <img src={it.poster} alt="" loading="lazy" /> : <span className="pic-wait">{err ? 'Not available right now' : 'Loading…'}</span>}<span className="vid-play">▶</span><b>{v.name}</b>{it && <small>{it.title}</small>}</button>;
}

/* ---------------- Dinosaur eras ---------------- */
function Era({ id, go }) {
  const e = ERAS.find(x => x.id === id), list = DINOS.filter(d => d.era === id);
  const film = { triassic: 'dawn', jurassic: 'giants', cretaceous: 'kings' }[id];
  useEffect(() => { auto(`The ${e.name}, from ${e.from} to ${e.to} million years ago. ${e.land}`); }, [id]);
  return <div className="era">
    <div className="era-hero" style={{ '--a': e.sky[0], '--b': e.sky[1] }}><div className="era-sun" /><div className="era-hills" /><div><small>{e.from}–{e.to} million years ago</small><h1>{e.name}</h1></div></div>
    <div className="era-facts">
      <div><b>The land</b><p>{e.land}</p></div><div><b>Who lived here</b><p>{e.life}</p></div><div><b>Plants</b><p>{e.plants}</p></div>
    </div>
    <button className="ex-btn" onClick={() => go({ v: 'film', id: film })}><Clapperboard /> Watch the film</button>
    <h2 className="ex-h2">Dinosaurs of the {e.name}</h2>
    <div className="dgrid">{list.map(d => <DinoCard key={d.id} d={d} onClick={() => go({ v: 'dinopage', id: d.id })} />)}</div>
    {id === 'cretaceous' && <button className="ex-btn" onClick={() => go({ v: 'film', id: 'lastday' })}><Clapperboard /> What happened next: the asteroid</button>}
  </div>;
}
function DinoGrid({ go }) {
  return <>
    <h1 className="ex-h1">All the dinosaurs</h1>
    {ERAS.map(e => <div key={e.id}><h2 className="ex-h2" style={{ color: e.color }}>{e.name} · {e.from}–{e.to} million years ago</h2>
      <div className="dgrid">{DINOS.filter(d => d.era === e.id).map(d => <DinoCard key={d.id} d={d} onClick={() => go({ v: 'dinopage', id: d.id })} />)}</div></div>)}
    <p className="ex-credit">Pictures from Wikipedia and Wikimedia Commons, by their photographers and palaeoartists.</p>
  </>;
}
function DinoCard({ d, onClick }) {
  const pic = dinoPic(d.wiki, 'art');
  return <button className="dcard" onClick={onClick}>{pic ? <img src={pic.src} alt="" loading="lazy" /> : <span className="pic-wait" />}<span className="dcard-l"><b>{d.name}</b><small>{d.len} m · {d.diet}</small></span></button>;
}
function DinoPage({ d, go }) {
  const { data } = useWiki(d.wiki); const [view, setView] = useState('art');
  const art = dinoPic(d.wiki, 'art', data), fossil = IMG[d.wiki] ? { src: IMG[d.wiki].fossil } : data && data.lead ? { src: data.lead } : null;
  const pic = view === 'art' ? (art || fossil) : (fossil || art);
  const e = ERAS.find(x => x.id === d.era);
  useEffect(() => { auto(`${d.name}. ${d.fact} ${d.wow}`); markSeen('dino:' + d.id); }, [d.id]);
  return <div className="dp">
    <div className="dp-img">{pic ? <img src={pic.src} alt={d.name} /> : <div className="pic-wait">Loading…</div>}
      {art && fossil && art.src !== fossil.src && <div className="seg-dark"><button className={view === 'art' ? 'on' : ''} onClick={() => setView('art')}>How it looked</button><button className={view === 'fossil' ? 'on' : ''} onClick={() => setView('fossil')}>Real fossil / photo</button></div>}</div>
    <div className="dp-body">
      <div className="row-h"><h1 className="ex-h1" style={{ margin: 0 }}>{d.name}</h1><button className="ex-say" onClick={() => say(`${d.name}. ${d.fact} ${d.wow}`)} aria-label="Read it"><Volume2 /></button></div>
      <p className="pv-fact">{d.fact}</p><p className="s3-wow">{d.wow}</p>
      <div className="dp-stats"><div><small>Lived</small><b>{e.name}</b></div><div><small>Length</small><b>{d.len} m</b></div><div><small>Ate</small><b>{d.diet}</b></div><div><small>Found in</small><b>{d.where}</b></div></div>
      <SizeBar d={d} />
      {data && data.extract && <details className="dp-more"><summary>More for grown-ups</summary><p>{data.extract}</p>{data.page && <a href={data.page} target="_blank" rel="noopener">Read on Wikipedia</a>}</details>}
      <button className="ex-btn" onClick={() => go({ v: 'era', id: d.era })}>Visit the {e.name}</button>
    </div>
  </div>;
}

/* Size next to Eli (about 1 metre tall at 4) */
const ELI = 1.03;
function EliFig({ h }) { return <svg height={h} viewBox="0 0 20 52" aria-label="Eli"><circle cx="10" cy="7" r="6" fill="#F2C9A0" /><rect x="4" y="14" width="12" height="18" rx="5" fill="#3E66F9" /><rect x="5" y="31" width="4.5" height="19" rx="2" fill="#203A6B" /><rect x="10.5" y="31" width="4.5" height="19" rx="2" fill="#203A6B" /></svg>; }
function SizeBar({ d }) {
  const max = Math.max(d.len, 3), W = 100;
  return <div className="size">
    <b>{d.name} next to you</b>
    <div className="size-row"><div className="size-dino" style={{ width: (d.len / max) * W + '%' }}><span>{d.len} m long</span></div></div>
    <div className="size-row"><div className="size-eli" style={{ width: (ELI / max) * W + '%' }}><EliFig h={30} /><span>You · about 1 m</span></div></div>
    <p className="muted-l">{d.len >= 2 ? `That’s about ${Math.round(d.len / ELI)} Elis lying head to toe!` : d.len < ELI ? 'It was smaller than you!' : 'About as long as you are tall.'}</p>
  </div>;
}
function SizeLab() {
  const [id, setId] = useState('trex'); const d = DINOS.find(x => x.id === id); const pic = dinoPic(d.wiki, 'art');
  useEffect(() => { auto(`${d.name} was ${d.len} metres long. That’s about ${Math.max(1, Math.round(d.len / ELI))} of you lying head to toe!`); }, [id]);
  return <>
    <h1 className="ex-h1">How big next to me?</h1>
    <div className="chips-row">{DINOS.map(x => <button key={x.id} className={'chip-s' + (x.id === id ? ' on' : '')} onClick={() => setId(x.id)}>{x.name}</button>)}</div>
    <div className="sizelab">
      {pic && <img src={pic.src} alt="" />}
      <SizeBar d={d} />
      <div className="elis">{[...Array(Math.min(40, Math.max(1, Math.round(d.len / ELI))))].map((_, k) => <EliFig key={k} h={34} />)}</div>
    </div>
  </>;
}

function NotDinos() {
  const [k, setK] = useState(null);
  return <>
    <h1 className="ex-h1">Dinosaur or not?</h1>
    <p className="muted-l">These are famous… but are they really dinosaurs? Tap to find out.</p>
    <div className="dgrid">{NOT_DINOS.map(n => <NotCard key={n.id} n={n} open={k === n.id} onClick={() => { setK(n.id); say(`${n.name} was not a dinosaur! It was ${n.what}. ${n.fact}`); }} />)}</div>
  </>;
}
function NotCard({ n, open, onClick }) {
  const pic = dinoPic(n.wiki, 'art');
  return <button className={'dcard' + (open ? ' open' : '')} onClick={onClick}>{pic ? <img src={pic.src} alt="" loading="lazy" /> : <span className="pic-wait" />}<span className="dcard-l"><b>{n.name}</b>{open ? <small>Not a dinosaur — {n.what}. {n.fact}</small> : <small>Tap: dinosaur or not?</small>}</span></button>;
}
