import { say as deviceSay, hush as deviceHush } from '../kids/kit.jsx';
import { playText, stopVoice, loadIndex, sentences, keyOf } from './voice.js';
/* say(): a tapped speaker button. Uses the recorded natural voice; only if a line was never recorded
 * (for example today's AI news) does it fall back to the device voice, because the child asked for it. */
let idx = null; loadIndex().then(i => { idx = i; });
export function covered(text) { return !!(idx && idx.keys.size && sentences(text).every(s => idx.keys.has(keyOf(s)))); }
export function say(text, rate, onEnd) { deviceHush(); if (!idx || covered(text) || (idx.keys.size && sentences(text).some(s => idx.keys.has(keyOf(s))))) playText(text, onEnd); else deviceSay(text, rate, onEnd); }
export function hush() { deviceHush(); stopVoice(); }
