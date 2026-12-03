const KEY = 'mockDB';
const db = JSON.parse(localStorage.getItem(KEY) || '{}');   // path -> data
const subs = new Set();
const save = () => { localStorage.setItem(KEY, JSON.stringify(db)); setTimeout(() => subs.forEach(s => s()), 0); };
export const initializeFirestore = () => ({}); export const persistentLocalCache = () => ({}); export const persistentMultipleTabManager = () => ({});
export const connectFirestoreEmulator = () => {};
export const doc = (d, ...p) => ({ path: p.join('/'), id: p[p.length - 1] });
export const collection = (d, ...p) => ({ path: p.join('/'), coll: true });
const snapDoc = path => ({ id: path.split('/').pop(), exists: () => !!db[path], data: () => db[path] && JSON.parse(JSON.stringify(db[path])) });
export async function getDoc(r) { return snapDoc(r.path); }
export const orderBy = (f, dir) => ({ ob: [f, dir] }); export const limit = n => ({ lim: n });
export const query = (r, ...q) => ({ ...r, q });
export function onSnapshot(r, next) {
  const run = () => {
    if (r.coll) { const pre = r.path + '/'; let docs = Object.keys(db).filter(k => k.startsWith(pre) && !k.slice(pre.length).includes('/')).map(snapDoc);
      (r.q || []).forEach(x => { if (x.ob) { const [f, d] = x.ob; docs.sort((a, b) => ((a.data()[f] || 0) - (b.data()[f] || 0)) * (d === 'desc' ? -1 : 1)); } if (x.lim) docs = docs.slice(0, x.lim); });
      next({ docs }); }
    else next(snapDoc(r.path));
  };
  subs.add(run); setTimeout(run, 0); return () => subs.delete(run);
}
const TS = { __ts: 1 };
export const serverTimestamp = () => TS;
export const arrayUnion = (...v) => ({ __union: v });
export const arrayRemove = (...v) => ({ __remove: v });
function resolve(cur, v) {
  if (v === TS) return Date.now();
  if (v && v.__union) { const a = Array.isArray(cur) ? cur.slice() : []; v.__union.forEach(x => { if (!a.includes(x)) a.push(x); }); return a; }
  if (v && v.__remove) return (Array.isArray(cur) ? cur : []).filter(x => !v.__remove.includes(x));
  return v;
}
export async function setDoc(r, data, opts) { const o = opts && opts.merge ? { ...(db[r.path] || {}) } : {}; Object.keys(data).forEach(k => { o[k] = resolve(undefined, data[k]); }); db[r.path] = o; save(); }
export async function updateDoc(r, data) {
  const o = db[r.path]; if (!o) throw Object.assign(new Error('not-found'), { code: 'not-found' });
  Object.keys(data).forEach(k => { const parts = k.split('.'); let t = o; for (let i = 0; i < parts.length - 1; i++) { t[parts[i]] = t[parts[i]] || {}; t = t[parts[i]]; } const last = parts[parts.length - 1]; t[last] = resolve(t[last], data[k]); });
  save();
}
export async function deleteDoc(r) { delete db[r.path]; save(); }
