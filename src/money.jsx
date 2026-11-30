import React, { useEffect, useMemo, useState } from 'react';
import { Card, Empty, useSheet, useExt } from './ui.jsx';
import { useStore } from './store.jsx';
import { prefs, savePrefs, baseCurrency, dmy, CURRENCIES } from './util.js';
import { ext, convert, loadFx } from './ext.js';

/* Currencies: each device keeps its own list (e.g. CZK before a Prague trip) and can hide any it doesn't need. */
export const FX_POPULAR = ['GBP', 'EUR', 'USD', 'CAD', 'PKR', 'SAR', 'AED', 'CZK', 'TRY', 'CHF', 'PLN', 'HUF', 'RON', 'QAR', 'KWD', 'OMR', 'BHD', 'JOD', 'EGP', 'MAD', 'INR', 'BDT', 'LKR', 'MYR', 'SGD', 'THB', 'IDR', 'CNY', 'HKD', 'JPY', 'KRW', 'AUD', 'NZD', 'ZAR', 'NGN', 'KES', 'NOK', 'SEK', 'DKK', 'ISK', 'MXN', 'BRL'];
let names = null;
export function curName(c) {
  try { names = names || new Intl.DisplayNames(['en-GB'], { type: 'currency' }); const n = names.of(c); return n && n !== c ? n : c; } catch (e) { return c; }
}
export const curFlag = c => c === 'EUR' ? '🇪🇺' : /^[A-Z]{3}$/.test(c) ? String.fromCodePoint(...[...c.slice(0, 2)].map(x => 0x1F1E6 + x.charCodeAt(0) - 65)) : '💱';
export function myCurrencies(base) { return (Array.isArray(prefs.fx) ? prefs.fx : CURRENCIES).filter(c => c !== base); }
export function money(v, c) {
  if (v == null || !isFinite(v)) return '–';
  const whole = Number.isInteger(v) && Math.abs(v) >= 1;
  const d = whole || Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 1 ? 2 : Math.abs(v) >= 0.01 ? 3 : 5;
  try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol', minimumFractionDigits: Math.min(d, 2), maximumFractionDigits: d }).format(v); }
  catch (e) { return v.toLocaleString('en-GB', { maximumFractionDigits: d }) + ' ' + c; }
}
// a round amount of the foreign currency worth roughly 1–10 of the base currency (e.g. Kč 100, Rs 1,000, $10)
function niceAmount(rate) { return Math.pow(10, Math.max(0, Math.ceil(Math.log10(rate) - 0.0001))); }

export function useCurrencyPrefs() {
  const { me } = useStore(); const [, tick] = useState(0);
  const base = baseCurrency(me);
  useEffect(() => { loadFx(base); }, [base]);
  return { base, list: myCurrencies(base), refresh: () => tick(x => x + 1) };
}

export function MoneyCard({ onMore }) {
  useExt(); const { open } = useSheet();
  const { base, list, refresh } = useCurrencyPrefs();
  const fx = ext.fx, ready = fx && fx.base === base.toLowerCase();
  const edit = () => open(<CurrencyPicker onChange={refresh} />);
  return <Card title={'💱 Money · ' + curFlag(base) + ' ' + base} action={onMore ? 'Convert' : 'Edit list'} onAction={onMore || edit}>
    {!ready ? <Empty>Loading rates…</Empty> : <>
      <table className="tbl fxt"><tbody>{list.map(c => {
        const r = convert(1, base, c), back = r ? niceAmount(r) : 1;
        return <tr key={c}>
          <td><span className="fl">{curFlag(c)}</span><b>{c}</b><div className="sm muted">{curName(c)}</div></td>
          <td style={{ textAlign: 'right' }}><b>{money(r, c)}</b><div className="sm muted">per {money(1, base)}</div></td>
          <td style={{ textAlign: 'right' }}><b>{money(r ? back / r : null, base)}</b><div className="sm muted">per {money(back, c)}</div></td>
        </tr>;
      })}</tbody></table>
      {!list.length && <Empty>No currencies chosen — tap Edit list.</Empty>}
      <div className="sm muted" style={{ marginTop: 6, display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
        <span>Daily reference rates ({dmy(fx.date)}) — banks and exchange shops give less.</span>
        {onMore && <button className="btn sm link" onClick={edit}>Edit list</button>}
      </div>
    </>}
  </Card>;
}

export function CurrencyPicker({ onChange }) {
  useExt(); const { me } = useStore(); const { close } = useSheet();
  const [base, setBase] = useState(baseCurrency(me));
  const [list, setList] = useState(myCurrencies(baseCurrency(me)));
  const [q, setQ] = useState('');
  const save = (l, b = base) => { setList(l); savePrefs({ fx: l }); onChange && onChange(); };
  const all = useMemo(() => {
    const extra = ext.fx ? Object.keys(ext.fx.rates).map(c => c.toUpperCase()).filter(c => /^[A-Z]{3}$/.test(c) && curName(c) !== c && !FX_POPULAR.includes(c)).sort() : [];
    return [...FX_POPULAR, ...extra];
  }, [ext.fx && ext.fx.date]);
  const qq = q.trim().toLowerCase();
  const found = all.filter(c => c !== base && !list.includes(c) && (!qq || c.toLowerCase().includes(qq) || curName(c).toLowerCase().includes(qq)));
  const move = (i, d) => { const l = list.slice(); const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; save(l); };
  return <div>
    <h2>Your currencies</h2>
    <label className="l">Show rates against</label>
    <select className="f" value={base} onChange={e => { const b = e.target.value; setBase(b); savePrefs({ base: b }); const l = list.filter(c => c !== b); save(l, b); loadFx(b); }}>
      {all.map(c => <option key={c} value={c}>{curFlag(c)} {c} · {curName(c)}</option>)}
    </select>
    <label className="l">Shown on your list · {list.length}</label>
    {list.map((c, i) => <div className="row" key={c} style={{ padding: '8px 0' }}>
      <span className="fl">{curFlag(c)}</span><div className="grow"><b>{c}</b> <span className="sm muted">{curName(c)}</span></div>
      <button className="btn sm link" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">↑</button>
      <button className="btn sm ghost" onClick={() => save(list.filter(x => x !== c))}>Hide</button>
    </div>)}
    {!list.length && <div className="sm muted">Nothing on your list yet.</div>}
    <label className="l">Add a currency</label>
    <input className="f" value={q} onChange={e => setQ(e.target.value)} placeholder="Search: koruna, CZK, Czech, dirham…" />
    <div style={{ maxHeight: 280, overflowY: 'auto', marginTop: 6 }}>
      {found.slice(0, 60).map(c => <button key={c} className="row left" style={{ width: '100%', padding: '8px 0' }} onClick={() => { save([...list, c]); setQ(''); }}>
        <span className="fl">{curFlag(c)}</span><div className="grow"><b>{c}</b> <span className="sm muted">{curName(c)}</span></div><span className="btn sm">+ Add</span>
      </button>)}
      {!found.length && <div className="sm muted" style={{ padding: 8 }}>No match</div>}
    </div>
    <div className="sm muted" style={{ marginTop: 8 }}>Saved on this device only, so each person (and the tablet) can have their own list.</div>
    <div className="acts"><button className="btn" onClick={close}>Done</button></div>
  </div>;
}

// Quick price guide, e.g. CZK prices in pounds for shopping on holiday
export function CheatSheet() {
  useExt(); const { base, list } = useCurrencyPrefs();
  const [cur, setCur] = useState(null); const c = cur && list.includes(cur) ? cur : list[0];
  const fx = ext.fx; if (!c || !fx || fx.base !== base.toLowerCase()) return null;
  const r = convert(1, base, c); if (!r) return null;
  const unit = niceAmount(r), steps = [1, 2, 5, 10, 20, 50, 100].map(x => x * unit);
  const baseSteps = [1, 5, 10, 20, 50, 100, 500];
  return <Card title="🧾 Price guide">
    <div className="chips" style={{ marginBottom: 10 }}>{list.map(x => <button key={x} className={'chip' + (x === c ? ' on' : '')} onClick={() => setCur(x)}>{curFlag(x)} {x}</button>)}</div>
    <div className="grid two" style={{ gap: 12 }}>
      <table className="tbl"><tbody><tr><th>{c}</th><th style={{ textAlign: 'right' }}>{base}</th></tr>{steps.map(v => <tr key={v}><td>{money(v, c)}</td><td style={{ textAlign: 'right' }}><b>{money(v / r, base)}</b></td></tr>)}</tbody></table>
      <table className="tbl"><tbody><tr><th>{base}</th><th style={{ textAlign: 'right' }}>{c}</th></tr>{baseSteps.map(v => <tr key={v}><td>{money(v, base)}</td><td style={{ textAlign: 'right' }}><b>{money(v * r, c)}</b></td></tr>)}</tbody></table>
    </div>
  </Card>;
}
