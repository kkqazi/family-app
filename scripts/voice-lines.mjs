// Lists every sentence Eli's Explorer can say, using the same wording templates as the app.
// Run: node scripts/voice-lines.mjs > /tmp/lines.json   (then scripts/record_voice.py records the missing ones)
import { PLANETS, MOON, DEEP, FILMS, ERAS, DINOS, NOT_DINOS, CHATS, GRAV, BH_TIPS } from '../src/explore/data.js';
import { COSMOS, STARS } from '../src/explore/cosmos.js';
import { sentences, keyOf } from '../src/explore/voice.js';
import { SHELVES, ATLAS_COUNT } from '../src/explore/atlas.js';

const T = [];
const add = (...xs) => xs.forEach(x => x && T.push(x));
add('Hello Commander Eli! Where shall we explore today? Space, or the dinosaurs?',
  'Space! Spin the solar system, see real telescope pictures, or chat with Nova.',
  'Dinosaurs! Travel back in time, watch the films, dig for fossils, or chat with Rex.',
  'Dig for the fossil! Rub the sand away with your finger.', 'Let’s go again! New riddles coming up…');
[...PLANETS, MOON].forEach(p => { add(p.name + '. ' + p.facts.join(' ') + (p.wow ? ' ' + p.wow : ''), p.answer); });
DEEP.forEach(d => add(d.name + '. ' + d.fact, d.answer));
Object.values(FILMS).forEach(f => f.scenes.forEach(s => add(s.text)));
ERAS.forEach(e => add(`The ${e.name}, from ${e.from} to ${e.to} million years ago. ${e.land}`));
const ELI = 1.03;
DINOS.forEach(d => { add(`${d.name}. ${d.fact} ${d.wow}`); if (d.len) add(`${d.name} was ${d.len} metres long. That’s about ${Math.max(1, Math.round(d.len / ELI))} of you lying head to toe!`);
  add(`Yes! It’s ${d.name}. ${d.fact}`, `Not quite — it’s ${d.name}. ${d.fact}`); });
NOT_DINOS.forEach(n => add(`${n.name} was not a dinosaur! It was ${n.what}. ${n.fact}`));
Object.values(CHATS).forEach(C => { add(C.intro); C.bank.forEach(q => {
  add(q.think ? 'Big question: ' + q.think : q.q, q.why ? 'What a great idea! ' + q.why : null);
  if (q.o) q.o.forEach(o => add('Good try! The answer is ' + o + '. '));
}); });
add('Yes! Spot on! Brilliant! You got it!');
for (let right = 0; right <= 10; right++) for (let th = 0; th <= 3; th++) for (const s of [2, 3]) add(`That was brilliant, Eli! You got ${right} riddles right and shared ${th} big ideas. You earned ${s} stars!`);
add(...BH_TIPS);
GRAV.forEach(([w, g]) => { const h = 30 * 9.81 / g; const like = h > 150 ? 'higher than a grown-up!' : h > 90 ? 'as high as a kitchen table and more!' : h > 45 ? 'over a big box' : h > 25 ? 'about the same as on Earth' : 'only a tiny hop';
  add(`On ${w === 'Moon' ? 'the Moon' : w}, if you jump as hard as you can, you go about ${Math.round(h)} centimetres high — ${like}`); });
[...STARS, ...COSMOS].forEach(s => add(`${s.name}. ${s.fact}`));
add(`The space encyclopedia! ${ATLAS_COUNT} things to discover. Tap any name.`);
SHELVES.forEach(sh => sh.items.forEach(it => add(`${it[0]}. ${it[1]}`)));

const seen = new Map();
T.forEach(t => sentences(t).forEach(s => { const k = keyOf(s); if (!seen.has(k)) seen.set(k, s); }));
process.stdout.write(JSON.stringify([...seen].map(([key, text]) => ({ key, text })), null, 0));
