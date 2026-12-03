import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, collection, onSnapshot, setDoc, updateDoc, deleteDoc, getDoc, arrayUnion, arrayRemove, serverTimestamp, query, orderBy, limit } from 'firebase/firestore';
import { auth, db, FAMILY } from './fb.js';
import { api, apiJSON } from './api.js';
import { uid, COLORS, first } from './util.js';
import { currentLocation } from './location.js';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const famRef = () => doc(db, 'families', FAMILY);
const col = name => collection(db, 'families', FAMILY, name);
const item = (name, id) => doc(db, 'families', FAMILY, name, id);
const announce = (c, id) => apiJSON('/api/notify', { c, id }).catch(() => {});

function isoWeek() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const w1 = new Date(d.getFullYear(), 0, 4); return d.getFullYear() + '-W' + String(1 + Math.round(((d - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7)).padStart(2, '0'); }
export { isoWeek };

export function StoreProvider({ children }) {
  const [user, setUser] = useState(undefined);         // undefined = loading
  const [access, setAccess] = useState(undefined);     // my access doc
  const [famExists, setFamExists] = useState(undefined);
  const [family, setFamily] = useState(null);
  const [invite, setInvite] = useState(null);
  const [data, setData] = useState({ members: [], events: [], ideas: [], posts: [], photos: [], tripItems: [], todos: [], wishes: [], kids: [], accessList: [], visits: [] });

  useEffect(() => onAuthStateChanged(auth, u => { setUser(u || null); if (!u) { setAccess(undefined); setFamExists(undefined); } }), []);

  // my access + whether the family exists
  useEffect(() => {
    if (!user) return;
    const offA = onSnapshot(item('access', user.uid), s => setAccess(s.exists() ? { id: s.id, ...s.data() } : null), () => setAccess(null));
    getDoc(famRef()).then(s => setFamExists(s.exists())).catch(() => setFamExists(false));
    return offA;
  }, [user]);

  // live family data once I'm in
  useEffect(() => {
    if (!user || !access) return;
    const offs = [onSnapshot(famRef(), s => setFamily(s.exists() ? s.data() : null))];
    offs.push(onSnapshot(item('private', 'invite'), s => setInvite(s.exists() ? s.data().code : null), () => setInvite(null)));
    ['members', 'events', 'ideas', 'posts', 'photos', 'tripItems', 'todos', 'wishes', 'kids'].forEach(name => {
      offs.push(onSnapshot(col(name), snap => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setData(prev => ({ ...prev, [name]: list }));
      }, () => {}));
    });
    return () => offs.forEach(f => f());
  }, [user, access && access.id]);

  // join log: only admins can read everyone's access record (with join date/time)
  const amAdmin = !!(user && family && (family.admins || []).includes(user.uid));
  useEffect(() => {
    if (!user || !access || !amAdmin) { setData(prev => ({ ...prev, accessList: [], visits: [] })); return; }
    const a = onSnapshot(col('access'), snap => setData(prev => ({ ...prev, accessList: snap.docs.map(d => ({ id: d.id, ...d.data() })) })), () => {});
    const v = onSnapshot(query(col('visits'), orderBy('at', 'desc'), limit(300)), snap => setData(prev => ({ ...prev, visits: snap.docs.map(d => ({ id: d.id, ...d.data() })) })), () => {});
    return () => { a(); v(); };
  }, [user, access && access.id, amAdmin]);

  const me = useMemo(() => access && data.members.find(m => m.id === access.memberId) || null, [access, data.members]);
  const isAdmin = !!(user && family && (family.admins || []).includes(user.uid));
  const by = me ? me.id : '';
  const live = useRef(data); live.current = data;

  const actions = useMemo(() => ({
    /* ---- first-time family creation (becomes admin) ---- */
    async createFamily(name, seed, myIndex) {
      const u = auth.currentUser;
      await setDoc(famRef(), { name, admins: [u.uid], createdAt: serverTimestamp() });
      const code = Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      await setDoc(item('private', 'invite'), { code });
      const ids = seed.map(() => uid());
      const mine = ids[myIndex] || ids[0];
      await setDoc(item('access', u.uid), { memberId: mine, name: u.displayName || '', email: u.email || '', role: 'member', code: '', tokens: [], joinedAt: serverTimestamp() });
      for (let i = 0; i < seed.length; i++) {
        await setDoc(item('members', ids[i]), { ...seed[i], color: COLORS[i % COLORS.length], uid: i === myIndex ? u.uid : '', createdAt: serverTimestamp() });
      }
      setFamExists(true);
    },
    /* ---- joining with the family code ---- */
    async join(code) {
      const u = auth.currentUser;
      await setDoc(item('access', u.uid), { memberId: '', name: u.displayName || '', email: u.email || '', role: 'member', code: code.trim().toUpperCase(), tokens: [], joinedAt: serverTimestamp() });
    },
    async claim(memberId) {
      const u = auth.currentUser;
      await updateDoc(item('members', memberId), { uid: u.uid });
      await updateDoc(item('access', u.uid), { memberId });
      apiJSON('/api/joined', {}).catch(() => {});
    },
    async createSelf(d) {
      const u = auth.currentUser, id = uid();
      await setDoc(item('members', id), { ...d, color: COLORS[Math.floor(Math.random() * COLORS.length)], uid: u.uid, createdAt: serverTimestamp(), createdBy: u.uid });
      await updateDoc(item('access', u.uid), { memberId: id });
      apiJSON('/api/joined', {}).catch(() => {});
    },
    /* ---- people ---- */
    async saveMember(d) {
      const id = d.id || uid();
      const clean = { name: d.name, city: d.city, country: d.country, cc: d.cc, lat: +d.lat, lon: +d.lon, tz: d.tz, birthday: d.birthday || '', relation: d.relation || '', phone: d.phone || '' };
      if (d.id) await updateDoc(item('members', id), clean);
      else await setDoc(item('members', id), { ...clean, color: COLORS[Math.floor(Math.random() * COLORS.length)], uid: '', createdAt: serverTimestamp(), createdBy: auth.currentUser.uid });
    },
    deleteMember: id => deleteDoc(item('members', id)),
    /* ---- plans ---- */
    async saveEvent(e) {
      const id = e.id || uid();
      const d = { type: e.type, title: e.title, start: e.start, end: e.end || '', place: e.place || '', who: e.who || [], notes: e.notes || '' };
      if (e.id) await updateDoc(item('events', id), d);
      else { await setDoc(item('events', id), { ...d, by, createdAt: serverTimestamp() }); announce('events', id); }
      return id;
    },
    deleteEvent: id => deleteDoc(item('events', id)),
    // delete a trip with its places/notes (and, optionally, the to-dos imported with it)
    async deleteTrip(id, withTodos) {
      const { tripItems, todos } = live.current;
      const items = tripItems.filter(t => t.trip === id), srcs = new Set(items.map(t => t.src).filter(Boolean));
      const del = [...items.map(t => item('tripItems', t.id)), ...(withTodos ? todos.filter(t => t.src && srcs.has(t.src)).map(t => item('todos', t.id)) : [])];
      const res = await Promise.allSettled(del.map(r => deleteDoc(r)));
      await deleteDoc(item('events', id));
      return { failed: res.filter(r => r.status === 'rejected').length };
    },
    /* ---- wall ---- */
    async addPost(text) { const id = uid(); await setDoc(item('posts', id), { text, by, reactions: {}, createdAt: serverTimestamp() }); announce('posts', id); },
    deletePost: id => deleteDoc(item('posts', id)),
    react(post, emoji) {
      const has = ((post.reactions || {})[emoji] || []).includes(by);
      return updateDoc(item('posts', post.id), { ['reactions.' + emoji]: has ? arrayRemove(by) : arrayUnion(by) });
    },
    /* ---- ideas ---- */
    async addIdea(text, cat) { const id = uid(); await setDoc(item('ideas', id), { text, cat, by, votes: [by], createdAt: serverTimestamp() }); announce('ideas', id); },
    deleteIdea: id => deleteDoc(item('ideas', id)),
    vote(idea) { const has = (idea.votes || []).includes(by); return updateDoc(item('ideas', idea.id), { votes: has ? arrayRemove(by) : arrayUnion(by) }); },
    /* ---- photos ---- */
    // takenAt = the date the photo was taken (for "On this day"); quiet = don't notify (batch uploads notify once)
    async uploadPhoto(blob, caption, takenAt, quiet) {
      const r = await api('/api/photos', { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: blob });
      await setDoc(item('photos', r.id), { fileId: r.id, url: r.url, caption: caption || '', takenAt: takenAt || '', by, createdAt: serverTimestamp() });
      if (!quiet) announce('photos', r.id);
      return r.id;
    },
    announcePhotos: (id, n) => apiJSON('/api/notify', { c: 'photos', id, n }).catch(() => {}),
    setPhotoDate: (id, takenAt) => updateDoc(item('photos', id), { takenAt }),
    /* ---- birthday wishes (secret until the day) ---- */
    async uploadMedia(file) { return api('/api/media', { method: 'POST', headers: { 'content-type': file.type || 'video/mp4' }, body: file }); },
    async addWish(d) {
      const id = uid();
      await setDoc(item('wishes', id), { for: d.for, day: d.day, text: d.text || '', pic: d.pic || '', video: d.video || '', videoType: d.videoType || '', by, createdAt: serverTimestamp() });
      announce('wishes', id);
      return id;
    },
    editWish: (id, d) => updateDoc(item('wishes', id), d),
    async deleteWish(w) {
      if (w.video) { try { await api(w.video, { method: 'DELETE' }); } catch (e) { /* already gone */ } }
      await deleteDoc(item('wishes', w.id));
    },
    async deletePhoto(p) {
      try { await api('/api/photo/' + (p.fileId || p.id), { method: 'DELETE' }); } catch (e) { /* already gone */ }
      await deleteDoc(item('photos', p.id));
    },
    /* ---- admin ---- */
    setFamilyName: name => updateDoc(famRef(), { name }),
    async newInviteCode() {
      const code = Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
      await setDoc(item('private', 'invite'), { code });
      return code;
    },
    setAdmin: (uidX, on) => updateDoc(famRef(), { admins: on ? arrayUnion(uidX) : arrayRemove(uidX) }),
    removeAccess: uidX => deleteDoc(item('access', uidX)),
    /* ---- activity: each app open is logged (admins can see it) ---- */
    async logVisit(device) {
      const u = auth.currentUser; if (!u || !by) return;
      const id = uid();
      await setDoc(item('visits', id), { uid: u.uid, memberId: by, device, at: serverTimestamp() });
      await updateDoc(item('access', u.uid), { lastSeen: serverTimestamp() }).catch(() => {});
    },
    /* ---- one-tap import of a ready-made itinerary (no per-item notifications) ---- */
    async importTrip(b, targetId) {
      const { members, events, tripItems, todos } = live.current;
      // clear leftovers from an earlier import of the same file whose trip was deleted, so nothing is doubled
      const alive = new Set(events.map(e => e.id));
      const old = [...tripItems.filter(t => t.src === b.id && !alive.has(t.trip)).map(t => item('tripItems', t.id)), ...todos.filter(t => t.src === b.id).map(t => item('todos', t.id))];
      await Promise.allSettled(old.map(r => deleteDoc(r)));
      const byName = n => { const m = members.find(x => first(x.name).toLowerCase() === String(n).toLowerCase()); return m ? m.id : ''; };
      let id = targetId;
      if (!id) id = await this.saveEvent({ type: b.event.type, title: b.event.title, start: b.event.start, end: b.event.end, place: b.event.place, notes: b.event.note || '', who: b.event.who.map(byName).filter(Boolean) });
      else { const e = events.find(x => x.id === id); const who = [...new Set([...(e && e.who || []), ...b.event.who.map(byName).filter(Boolean)])]; await updateDoc(item('events', id), { who, end: (e && e.end) || b.event.end }); }
      const writes = [];
      b.places.forEach((p, i) => writes.push(setDoc(item('tripItems', uid()), { trip: id, kind: 'place', title: p.title, note: p.note || '', link: p.link || '', addr: p.addr || '', cat: p.cat || 'other', day: p.day || '', time: p.time || '', pic: '', color: '', votes: [], done: false, by, src: b.id, createdAt: serverTimestamp() })));
      b.notes.forEach(n => writes.push(setDoc(item('tripItems', uid()), { trip: id, kind: 'note', title: n.title || '', note: n.note || '', link: '', cat: '', day: '', time: '', pic: '', color: n.color || '', votes: [], done: false, by, src: b.id, createdAt: serverTimestamp() })));
      b.todos.forEach(t => writes.push(setDoc(item('todos', uid()), { title: t.title, note: t.note || '', list: t.list || 'travel', assignee: t.assignee ? byName(t.assignee) : '', due: t.due || '', link: t.link || '', linkTitle: '', linkImg: '', pic: '', done: false, doneBy: '', doneAt: null, by, src: b.id, createdAt: serverTimestamp() })));
      await Promise.all(writes);
      return id;
    },
    /* ---- Kids Corner: stars and level per child (doc id = the child's member id) ---- */
    async kidStars(memberId, n) {
      const k = live.current.kids.find(x => x.id === memberId) || {};
      const wk = isoWeek();
      await setDoc(item('kids', memberId), { stars: (k.stars || 0) + n, week: wk, weekStars: (k.week === wk ? k.weekStars || 0 : 0) + n, plays: (k.plays || 0) + 1, updatedAt: serverTimestamp() }, { merge: true });
    },
    setKidLevel: (memberId, level) => setDoc(item('kids', memberId), { level, updatedAt: serverTimestamp() }, { merge: true }),
    /* ---- shared to-do list ---- */
    async addTodo(d) {
      const id = uid();
      await setDoc(item('todos', id), { title: d.title, note: d.note || '', list: d.list || 'other', assignee: d.assignee || '', due: d.due || '', link: d.link || '', linkTitle: d.linkTitle || '', linkImg: d.linkImg || '', pic: d.pic || '', done: false, doneBy: '', doneAt: null, by, createdAt: serverTimestamp() });
      announce('todos', id);
      return id;
    },
    async editTodo(id, d, reassigned) { await updateDoc(item('todos', id), d); if (reassigned) apiJSON('/api/notify', { c: 'todos', id, assigned: true }).catch(() => {}); },
    async toggleTodo(t) {
      const done = !t.done;
      await updateDoc(item('todos', t.id), { done, doneBy: done ? by : '', doneAt: done ? serverTimestamp() : null });
      if (done && t.by !== by) apiJSON('/api/notify-done', { id: t.id }).catch(() => {});
    },
    async takeTodo(t) { await updateDoc(item('todos', t.id), { assignee: by }); },
    deleteTodo: id => deleteDoc(item('todos', id)),
    linkInfo: url => api('/api/linkinfo?url=' + encodeURIComponent(url)),
    /* ---- opt-in last location (only the person and admins can read it) ---- */
    async shareLocation(prec) {
      const u = auth.currentUser, loc = await currentLocation(prec);
      await updateDoc(item('access', u.uid), { locOn: true, locPrec: prec, loc: { ...loc, at: serverTimestamp() } });
    },
    async refreshLocation(prec) {
      const u = auth.currentUser, loc = await currentLocation(prec);
      await updateDoc(item('access', u.uid), { loc: { ...loc, at: serverTimestamp() } });
    },
    stopLocation: () => updateDoc(item('access', auth.currentUser.uid), { locOn: false, loc: null }),
    /* ---- pictures ---- */
    async uploadImage(blob) { const r = await api('/api/photos', { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: blob }); return r.url; },
    setPic: (memberId, url) => updateDoc(item('members', memberId), { pic: url }),
    /* ---- trip planner: places, notes and the day-by-day plan for a holiday ---- */
    async addTripItem(d) {
      const id = uid();
      await setDoc(item('tripItems', id), { trip: d.trip, kind: d.kind, title: d.title || '', note: d.note || '', link: d.link || '', cat: d.cat || '', day: d.day || '', time: d.time || '', pic: d.pic || '', color: d.color || '', votes: [by], done: false, by, createdAt: serverTimestamp() });
      announce('tripItems', id);
    },
    updateTripItem: (id, d) => updateDoc(item('tripItems', id), d),
    deleteTripItem: id => deleteDoc(item('tripItems', id)),
    voteTripItem(t) { const has = (t.votes || []).includes(by); return updateDoc(item('tripItems', t.id), { votes: has ? arrayRemove(by) : arrayUnion(by) }); },
    /* ---- notifications ---- */
    subscribePush: sub => apiJSON('/api/push/subscribe', { sub }),
    testPush: () => apiJSON('/api/push/test', {})
  }), [by]);

  const value = { user, access, famExists, family, invite, me, isAdmin, ...data, actions };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
