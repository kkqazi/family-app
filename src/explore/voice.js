/* Natural narration: every sentence the Explorer speaks was recorded in advance with a neural voice
 * (Kokoro, Apache-2.0 licence) and saved as a small MP3 under /explore/voice/. This file is shared by the
 * app and by the recording script, so both cut text into sentences and name the files the same way. */

// Clean text and cut it into sentences. "9.5 trillion" stays in one piece (a full stop only ends a
// sentence when a space or the end follows it).
export function sentences(text) {
  const clean = String(text || '').replace(/\bT\. ?rex/g, 'T-rex').replace(/°C/g, ' degrees Celsius').replace(/(\d)½/g, '$1 and a half').replace(/½/g, 'half').replace(/×/g, ' times ').replace(/[^\p{L}\p{N}\s.,!?'’:;—–\-%×]/gu, '').replace(/\s+/g, ' ').trim();
  return (clean.match(/(?:[^.!?]|[.!?](?=\S))+[.!?]*/g) || []).map(s => s.trim()).filter(s => /[\p{L}\p{N}]/u.test(s));
}
// File name for one sentence (FNV-1a hash of its letters and numbers)
export function keyOf(sentence) {
  const k = sentence.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  let h = 0x811c9dc5;
  for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}

// ---------------- Player (browser only) ----------------
// One shared <audio> element. iPhone and iPad only let a page play sound after a tap, so the first tap
// anywhere "unlocks" it; after that the narrator can talk by itself.
let index = null, loading = null, queue = [], onDoneCb = null, token = 0, el = null;
const SILENT = '/explore/voice/silence.mp3';
function audio() {
  if (el) return el;
  el = new Audio(); el.preload = 'auto';
  const unlock = () => { try { el.src = SILENT; const p = el.play(); p && p.then(() => el.pause()).catch(() => {}); } catch (e) { /* */ } window.removeEventListener('pointerdown', unlock, true); };
  window.addEventListener('pointerdown', unlock, true);
  return el;
}
if (typeof window !== 'undefined') audio();
export function loadIndex() {
  if (index) return Promise.resolve(index);
  if (!loading) loading = fetch('/explore/voice/index.json').then(r => r.ok ? r.json() : { voice: '', keys: [] }).then(j => { index = { voice: j.voice, keys: new Set(j.keys) }; return index; }).catch(() => { index = { voice: '', keys: new Set() }; return index; });
  return loading;
}
export const hasRecordings = () => !!(index && index.keys.size);
export function stopVoice() { token++; queue = []; onDoneCb = null; try { const a = audio(); a.onended = null; a.onerror = null; a.pause(); } catch (e) { /* */ } }
// Play text with the recorded voice. Sentences that were never recorded are skipped (the captions still
// show them) — the phone's robotic voice is never mixed in. Calls onEnd when finished.
export async function playText(text, onEnd) {
  stopVoice(); const my = token;
  const idx = await loadIndex(); if (my !== token) return;
  queue = sentences(text).map(keyOf).filter(k => idx.keys.has(k)); onDoneCb = onEnd || null;
  const a = audio();
  const next = () => {
    if (my !== token) return;
    const k = queue.shift();
    if (!k) { const cb = onDoneCb; onDoneCb = null; cb && cb(); return; }
    a.onended = () => setTimeout(next, 140); a.onerror = () => next();
    a.src = '/explore/voice/' + k + '.mp3';
    const p = a.play(); p && p.catch(() => next());
  };
  next();
}
