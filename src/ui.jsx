import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { initials, flag, timeIn, dayShift, parts, temp } from './util.js';
import { onExt, wxFor, wxIcon } from './ext.js';

export function Avatar({ m, size = 40, ring }) {
  const st = { background: (m && m.color) || '#9AA5AD', width: size, height: size, fontSize: Math.round(size * 0.36), boxShadow: ring ? '0 0 0 2px rgba(255,255,255,.85)' : undefined };
  if (m && m.pic) return <span className="av pic" style={st}><img src={m.pic} alt="" loading="lazy" /></span>;
  return <span className="av" style={st}>{initials(m && m.name)}</span>;
}

/* re-render every n ms (clocks) */
export function useTick(ms = 20000) {
  const [, set] = useState(0);
  useEffect(() => { const t = setInterval(() => set(x => x + 1), ms); return () => clearInterval(t); }, [ms]);
}
/* re-render when weather / prayer / currency / news arrive */
export function useExt() {
  const [, set] = useState(0);
  useEffect(() => onExt(() => set(x => x + 1)), []);
}

/* ---------- bottom sheet ---------- */
const SheetCtx = createContext(null);
export const useSheet = () => useContext(SheetCtx);
const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

export function Overlays({ children }) {
  const [sheet, setSheet] = useState(null); const [full, setFull] = useState(false);
  const [toast, setToast] = useState('');
  const open = useCallback((node, o) => { setFull(!!(o && o.full)); setSheet(node); }, []);
  const close = useCallback(() => setSheet(null), []);
  const show = useCallback(msg => { setToast(msg); clearTimeout(show.t); show.t = setTimeout(() => setToast(''), 2800); }, []);
  useEffect(() => { document.body.style.overflow = sheet ? 'hidden' : ''; }, [sheet]);
  return (
    <SheetCtx.Provider value={{ open, close }}>
      <ToastCtx.Provider value={show}>
        {children}
        {sheet && !full && <div className="ov" onClick={e => { if (e.target === e.currentTarget) close(); }}><div className="sheet"><div className="grab" />{sheet}</div></div>}
        {sheet && full && <div className="ovfull">{sheet}</div>}
        {toast && <div className="toast">{toast}</div>}
      </ToastCtx.Provider>
    </SheetCtx.Provider>
  );
}

const EMOJI_LEAD = /^(?:[\p{Extended_Pictographic}\uFE0F\u200D]|\p{Regional_Indicator})+\s*/u;
export function Card({ title, action, onAction, children, className = '', style }) {
  if (typeof title === 'string') title = title.replace(EMOJI_LEAD, '');
  return (
    <section className={'card ' + className} style={style}>
      {(title || action) && <div className="ch"><h3>{title}</h3>{action && <button className="lk" onClick={onAction}>{action}</button>}</div>}
      {children}
    </section>
  );
}
export const Empty = ({ children }) => <div className="empty">{children}</div>;

/* ---------- world strip ---------- */
export function WorldStrip({ places, onOpen }) {
  useTick(20000); useExt();
  return (
    <div className="strip">
      {places.map(p => {
        const pt = parts(p.tz), h = pt.h;
        const cls = h >= 7 && h < 17 ? 'day' : (h >= 17 && h < 20) || (h >= 5 && h < 7) ? 'dusk' : 'night';
        const w = wxFor(p), asleep = h < 7 || h >= 23, sh = dayShift(p.tz);
        return (
          <button key={p.key} className={'tile ' + cls} onClick={() => onOpen && onOpen(p)} aria-label={`${p.city}: ${timeIn(p.tz)}${w ? ', ' + temp(w.t) : ''}. Open forecast`} title={p.members.map(m => m.name).join(', ')}>
            <div className="c">{flag(p)} {p.city}</div>
            <div className="t">{timeIn(p.tz)}{sh && <small>{sh}</small>}</div>
            <div className="w"><span className="sky" />{w ? wxIcon(w.code, w.day) + ' ' + temp(w.t) : '—'}{asleep ? ' · asleep' : ''}</div>
          </button>
        );
      })}
    </div>
  );
}
