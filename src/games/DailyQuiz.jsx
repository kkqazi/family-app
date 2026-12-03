import React, { useEffect, useMemo, useState } from 'react';
import { useToday } from '../today.js';
import { say, hush, chime } from '../kids/kit.jsx';
import { Volume2, Sparkles } from 'lucide-react';

/* Today's quiz: new questions every day, written by Claude from that morning's science, technology
 * and world news plus general knowledge. Grown-ups get 10 harder questions, children 8 easier ones. */
export default function DailyQuiz({ kids, onDone, onHome }) {
  const { today, err } = useToday();
  const qs = useMemo(() => (today && (kids ? today.kidsQuiz : today.quiz)) || [], [today, kids]);
  const [i, setI] = useState(0); const [right, setRight] = useState(0); const [picked, setPicked] = useState(null);
  const q = qs[i];
  useEffect(() => { if (kids && q) say(q.q); }, [i, qs.length]);
  const doneKey = 'fam_quizdone_' + (kids ? 'k' : 'a') + (today && today.date);
  if (!today) return <p className="muted">{err ? 'Could not load today’s quiz: ' + err : 'Loading today’s quiz…'}</p>;
  if (!qs.length) return <div className="card"><b>Today’s quiz isn’t ready</b><p className="muted sm">{today.ai === false ? 'The AI isn’t connected yet, so there is no daily quiz. A grown-up needs to add the AI key in Cloudflare first.' : 'It is being written now — try again in a minute.'}</p>{onHome && <button className="btn" onClick={onHome}>Back</button>}</div>;
  if (i >= qs.length) {
    const s = right === qs.length ? 3 : right >= qs.length * .7 ? 2 : 1;
    return <div className="fg-end"><div className="fg-score">{right}<small>/{qs.length}</small></div><p>{right === qs.length ? 'Full marks!' : 'Well played.'} A new quiz arrives every morning.</p>
      {onHome && <div className="acts"><button className="btn" onClick={onHome}>Done</button></div>}</div>;
  }
  const pick = k => {
    if (picked !== null) return; const good = k === q.a; chime(good); setPicked(k);
    if (good) setRight(r => r + 1);
    if (kids) say((good ? 'Yes! ' : 'The answer is ' + q.o[q.a] + '. ') + (q.why || ''));
  };
  const next = () => { hush(); const ni = i + 1; setPicked(null); setI(ni); if (ni >= qs.length) { localStorage.setItem(doneKey, '1'); const r = right; onDone && onDone(r === qs.length ? 3 : r >= qs.length * .7 ? 2 : 1); } };
  return <div className={'dq' + (kids ? ' kids' : '')}>
    <div className="fg-bar"><div className="k-prog grow"><span style={{ width: (i / qs.length * 100) + '%' }} /></div><span className="fg-stat">{i + 1}/{qs.length}</span></div>
    {q.topic && <span className="pill">{q.topic}</span>}
    <div className="dq-q">{q.q}{kids && <button className="k-say" aria-label="Read it" onClick={() => say(q.q)}><Volume2 className="ico" /></button>}</div>
    <div className="dq-o">{q.o.map((o, k) => <button key={k} className={'dq-a' + (picked !== null ? (k === q.a ? ' good' : k === picked ? ' bad' : ' dim') : '')} onClick={() => pick(k)}>{o}</button>)}</div>
    {picked !== null && <div className="dq-why">{q.why && <p>{q.why}</p>}<button className="btn" onClick={next}>{i + 1 < qs.length ? 'Next' : 'Finish'}</button></div>}
    <p className="muted xs dq-ai"><Sparkles className="ico" /> Written by AI this morning — it can occasionally get things wrong.</p>
  </div>;
}
