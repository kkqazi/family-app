import React, { useEffect, useMemo, useState } from 'react';
import { SHELVES, ATLAS_COUNT, STATUS } from './atlas.js';
import { markSeen, auto } from './media.js';
import { say } from './speech.js';
import { Search, Volume2, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';

/* Space encyclopedia: every object Eli asked for, on shelves, with a live picture and a children's
 * encyclopedia entry (Simple English Wikipedia) for each. */
/* Look-ups go straight from the device to Wikipedia (it allows this), so busy shared servers are never rate-limited.
 * Order: the exact page → a search (only accepted if it mentions the name) → the Simple English version of that page. */
const CK = 'fam_atlas_cards_v1';
let cards = {}; try { cards = JSON.parse(localStorage.getItem(CK) || '{}'); } catch (e) { cards = {}; }
const WP = (host, path) => fetch(`https://${host}.wikipedia.org${path}`).then(r => r.ok ? r.json() : r.status === 404 ? null : Promise.reject(new Error(r.status)));
const sum = (host, t) => WP(host, '/api/rest_v1/page/summary/' + encodeURIComponent(t.replace(/ /g, '_')));
const good = s => s && s.type !== 'disambiguation' && s.extract;
const norm = x => x.toLowerCase().replace(/[’']/g, '').replace(/[−–]/g, '-');
async function lookCard(it) {
  const name = it[0].replace(/’/g, "'"), key = it[2] || name;
  if (cards[key] && Date.now() - cards[key].at < 30 * 86400000) return cards[key].v;
  let en = await sum('en', key);
  if (!good(en)) {
    const j = await WP('en', '/w/api.php?action=query&list=search&srlimit=3&format=json&origin=*&srsearch=' + encodeURIComponent(it[3] || name));
    const word = norm(name.split(/[ (]/)[0]);
    for (const h of (j && j.query && j.query.search) || []) { const s = await sum('en', h.title); if (good(s) && (norm(s.title).includes(word) || norm(s.extract).includes(word))) { en = s; break; } }
    if (!good(en)) en = null;
  }
  let simple = await sum('simple', en ? en.title : key).catch(() => null); if (!good(simple)) simple = null;
  const pick = s => s && { title: s.title, extract: s.extract, page: s.content_urls && s.content_urls.desktop && s.content_urls.desktop.page };
  const img = s => s && (s.thumbnail ? s.thumbnail.source.replace(/\/\d+px-/, '/800px-') : s.originalimage ? s.originalimage.source : '');
  const v = en || simple ? { simple: pick(simple), en: pick(en), img: img(en) || img(simple) || '' } : { miss: true };
  if (!v.miss) { cards[key] = { v, at: Date.now() }; try { localStorage.setItem(CK, JSON.stringify(cards)); } catch (e) { cards = {}; } }
  return v;
}
function useCard(it) {
  const [s, setS] = useState({ data: null, err: null });
  useEffect(() => { let live = true; setS({ data: null, err: null }); lookCard(it).then(d => live && setS({ data: d, err: null })).catch(e => live && setS({ data: null, err: e })); return () => { live = false; }; }, [it[0]]);
  return s;
}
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
  const { data, err } = useCard(it);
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
