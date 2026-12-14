import React, { useEffect, useMemo, useState } from 'react';
import { SHELVES, ATLAS_COUNT, STATUS } from './atlas.js';
import { useJSON, markSeen, auto } from './media.js';
import { say } from './speech.js';
import { Search, Volume2, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';

/* Space encyclopedia: every object Eli asked for, on shelves, with a live picture and a children's
 * encyclopedia entry (Simple English Wikipedia) for each. */
const cardUrl = it => '/api/pub/card?t=' + encodeURIComponent(it[2] || it[0]) + '&q=' + encodeURIComponent(it[3] || it[0].replace(/’/g, "'"));
export const atlasLine = it => `${it[0]}. ${it[1]}`;

export default function Atlas({ go, open }) {
  const [q, setQ] = useState('');
  const all = useMemo(() => SHELVES.flatMap(s => s.items.map((it, k) => ({ it, s, k }))), []);
  const hits = q.trim().length > 1 ? all.filter(x => x.it[0].toLowerCase().includes(q.trim().toLowerCase())) : null;
  useEffect(() => { auto(`The space encyclopedia! ${ATLAS_COUNT} things to discover. Tap any name.`); }, []);
  if (open) return <AtlasCard shelf={SHELVES.find(s => s.id === open.s)} k={open.k} go={go} />;
  const chip = ({ it, s, k }) => <button key={s.id + k} onClick={() => go({ v: 'atlas', open: { s: s.id, k } })}><span className="dot" style={{ background: s.col }} />{it[0]}{it[4] ? <small>{it[4] === 'story' ? 'story' : it[4] === 'kind' ? 'kind' : 'maybe'}</small> : null}</button>;
  return <>
    <h1 className="ex-h1">Space encyclopedia</h1>
    <p className="muted-l">{ATLAS_COUNT} planets, moons, stars, black holes, galaxies, nebulae and big ideas. Tap one to find out more.</p>
    <label className="at-search"><Search /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search, e.g. Pulsar or Pan" /></label>
    {hits ? <div className="at-chips">{hits.length ? hits.map(chip) : <p className="muted-l">Nothing called that yet. Ask Dada to add it!</p>}</div>
      : SHELVES.map(s => <section key={s.id} className="at-shelf"><h2><span className="dot" style={{ background: s.col }} />{s.label} <small>{s.items.length}</small></h2><div className="at-chips">{s.items.map((it, k) => chip({ it, s, k }))}</div></section>)}
  </>;
}

function AtlasCard({ shelf, k, go }) {
  const it = shelf.items[k];
  const { data, err } = useJSON(cardUrl(it));
  const [more, setMore] = useState(false);
  useEffect(() => { setMore(false); markSeen('atlas:' + it[0]); auto(atlasLine(it)); }, [shelf.id, k]);
  const text = data && (data.simple || data.en), jump = n => go({ v: 'atlas', open: { s: shelf.id, k: n } }, true);
  return <div className="at-card">
    <div className="at-pic">{data && data.img ? <img src={data.img} alt={it[0]} /> : <div className="at-noimg" style={{ background: `radial-gradient(circle at 35% 30%, ${shelf.col}, #0B1230 70%)` }}>{!data && !err ? 'Finding a picture…' : ''}</div>}</div>
    <div className="at-body">
      <small className="ss-kind" style={{ color: shelf.col }}>{shelf.label}{it[4] ? ' · ' + STATUS[it[4]] : ''}</small>
      <div className="row-h"><h1 className="ex-h1" style={{ margin: 0 }}>{it[0]}</h1><button className="ex-say" onClick={() => say(atlasLine(it))} aria-label="Read it"><Volume2 /></button></div>
      <p className="at-line">{it[1]}</p>
      {text && <div className="at-more">
        <b>{data.simple ? 'From the children’s encyclopedia' : 'From the encyclopedia'}</b>
        <p>{more || text.extract.length < 420 ? text.extract : text.extract.slice(0, 400).replace(/\s\S*$/, '') + '…'}</p>
        {text.extract.length >= 420 && !more && <button className="ex-btn sm" onClick={() => setMore(true)}>Read more</button>}
        {text.page && <a className="at-src" href={text.page} target="_blank" rel="noreferrer">Wikipedia <ExternalLink /></a>}
      </div>}
      {data && data.miss && <p className="muted-l">The encyclopedia doesn’t have a page for this one yet.</p>}
      {err && <p className="muted-l">The encyclopedia is busy right now. Come back to this one in a minute.</p>}
      <div className="at-nav">
        <button className="ex-btn sm" disabled={!k} onClick={() => jump(k - 1)}><ChevronLeft /> {k ? shelf.items[k - 1][0] : ''}</button>
        <button className="ex-btn sm" disabled={k >= shelf.items.length - 1} onClick={() => jump(k + 1)}>{k < shelf.items.length - 1 ? shelf.items[k + 1][0] : ''} <ChevronRight /></button>
      </div>
    </div>
  </div>;
}
