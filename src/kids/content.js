/* Kids Corner topics. Two reading levels:
 *   little   — Eli (3–4): one short sentence, read aloud automatically
 *   explorer — Amal & Saim (6–7): two or three facts
 * Facts are written in our own words and checked against NASA Space Place and the
 * Natural History Museum's Dino Directory (links below were checked on 03-12-2026). */

const SP = s => 'https://spaceplace.nasa.gov/all-about-' + s + '/';
const NHM = s => 'https://www.nhm.ac.uk/discover/dino-directory/' + s + '.html';

export const TOPICS = {
  planets: {
    title: 'Planets & space', short: 'Planets', color: '#1E2A5A', tint: '#E6E9F6',
    intro: { little: 'Let’s fly into space!', explorer: 'Visit the Sun, the planets, the Moon and a dwarf planet.' },
    more: [['NASA Space Place', 'https://spaceplace.nasa.gov/'], ['YouTube Kids', 'https://www.youtubekids.com/']],
    cards: [
      { id: 'sun', name: 'The Sun', art: { c1: '#FFD24D', c2: '#F08A24', glow: true }, link: SP('the-sun'),
        little: 'The Sun is a star. It gives us light and keeps us warm.',
        explorer: 'The Sun is a star — the closest star to Earth. About a million Earths could fit inside it. Its light takes about 8 minutes to reach us.' },
      { id: 'mercury', name: 'Mercury', art: { c1: '#B9B4AD', c2: '#77716B' }, link: SP('mercury'),
        little: 'Mercury is the closest planet to the Sun. It is the smallest planet.',
        explorer: 'Mercury races round the Sun in just 88 days — that is its whole year. It has no moons and almost no air, so it is baking hot by day and freezing at night.' },
      { id: 'venus', name: 'Venus', art: { c1: '#F4D9A0', c2: '#C99A4E' }, link: SP('venus'),
        little: 'Venus is the hottest planet. Thick clouds keep the heat in.',
        explorer: 'Venus is hotter than Mercury, even though it is further from the Sun, because its thick clouds trap the heat. It spins the opposite way to most planets.' },
      { id: 'earth', name: 'Earth', art: { c1: '#4C8FE8', c2: '#1F5BB5', land: '#4CAF6A' }, link: SP('earth'),
        little: 'Earth is our home! It has air, water and lots of living things.',
        explorer: 'Earth is the only planet where we know there is life. Most of it is covered by oceans. It takes one year — 365 days — to go all the way round the Sun.' },
      { id: 'moon', name: 'The Moon', art: { c1: '#E3E3E3', c2: '#9C9C9C', craters: true }, link: SP('the-moon'),
        little: 'The Moon goes round the Earth. People have walked on it!',
        explorer: 'In 1969 Neil Armstrong became the first person to walk on the Moon. There is no wind there, so astronauts’ footprints can stay for a very long time. We always see the same side of the Moon.' },
      { id: 'mars', name: 'Mars', art: { c1: '#E0643A', c2: '#9C2F12' }, link: SP('mars'),
        little: 'Mars is the red planet. Its dust is like rust.',
        explorer: 'Mars looks red because its ground has rusty iron in it. It has the biggest volcano in the solar system, called Olympus Mons. Robot rovers like Curiosity and Perseverance have explored it. It has two small moons.' },
      { id: 'jupiter', name: 'Jupiter', art: { c1: '#E9C39A', c2: '#B07A4F', bands: true }, link: SP('jupiter'),
        little: 'Jupiter is the biggest planet. It has a giant storm.',
        explorer: 'Jupiter is so big that all the other planets could fit inside it. Its Great Red Spot is a storm bigger than Earth. NASA counts 95 moons going round it.' },
      { id: 'saturn', name: 'Saturn', art: { c1: '#F1DCA0', c2: '#C7A35A', rings: true }, link: SP('saturn'),
        little: 'Saturn has beautiful rings made of ice and rock.',
        explorer: 'Saturn’s rings are made of billions of pieces of ice and rock — some as small as dust, some as big as a house. Its biggest moon, Titan, is bigger than the planet Mercury.' },
      { id: 'uranus', name: 'Uranus', art: { c1: '#A8E6EA', c2: '#4FB2BB' }, link: SP('uranus'),
        little: 'Uranus spins on its side, like a rolling ball.',
        explorer: 'Uranus is the only planet that spins on its side. It is an icy, blue-green giant. One year on Uranus lasts 84 Earth years.' },
      { id: 'neptune', name: 'Neptune', art: { c1: '#5F86F0', c2: '#2440A8' }, link: SP('neptune'),
        little: 'Neptune is the planet furthest from the Sun. It is cold and windy.',
        explorer: 'Neptune has the fastest winds in the solar system. It is so far away that it takes about 165 Earth years to go round the Sun once.' },
      { id: 'pluto', name: 'Pluto', art: { c1: '#E2C9AE', c2: '#9C7D60', heart: true }, link: SP('pluto'),
        little: 'Pluto is a small, icy dwarf planet.',
        explorer: 'Pluto used to be called the ninth planet. In 2006 scientists decided it is a dwarf planet. In 2015 a spacecraft called New Horizons found a huge heart-shaped patch of ice on it.' },
    ],
    quiz: {
      little: [
        { q: 'Tap the red planet', pick: ['mars', 'earth', 'neptune'], a: 'mars' },
        { q: 'Tap the planet with rings', pick: ['jupiter', 'saturn', 'venus'], a: 'saturn' },
        { q: 'Tap our home, Earth', pick: ['earth', 'mars', 'moon'], a: 'earth' },
        { q: 'Tap the Sun', pick: ['moon', 'sun', 'uranus'], a: 'sun' },
        { q: 'Tap the Moon', pick: ['moon', 'mercury', 'jupiter'], a: 'moon' },
      ],
      explorer: [
        { q: 'Which planet is closest to the Sun?', o: ['Mercury', 'Venus', 'Mars', 'Earth'], a: 0 },
        { q: 'Which planet is the hottest?', o: ['Mercury', 'Venus', 'Jupiter', 'Mars'], a: 1 },
        { q: 'Which is the biggest planet?', o: ['Saturn', 'Earth', 'Jupiter', 'Neptune'], a: 2 },
        { q: 'Why does Mars look red?', o: ['It is on fire', 'Rusty dust', 'Red paint', 'It is very hot'], a: 1 },
        { q: 'Who was the first person to walk on the Moon?', o: ['Neil Armstrong', 'Tim Peake', 'Isaac Newton', 'Buzz Lightyear'], a: 0 },
        { q: 'Which planet spins on its side?', o: ['Neptune', 'Uranus', 'Earth', 'Mercury'], a: 1 },
        { q: 'What is the Sun?', o: ['A planet', 'A moon', 'A star', 'A comet'], a: 2 },
        { q: 'What is Pluto now called?', o: ['A dwarf planet', 'A star', 'A moon of Earth', 'A comet'], a: 0 },
      ],
    },
  },
  dinosaurs: {
    title: 'Dinosaurs', short: 'Dinosaurs', color: '#2F5D3A', tint: '#E5F0E7',
    intro: { little: 'Stomp, stomp — let’s meet the dinosaurs!', explorer: 'Giants, speedsters and armoured tanks from millions of years ago.' },
    more: [['Natural History Museum', 'https://www.nhm.ac.uk/discover/dino-directory/tyrannosaurus.html'], ['YouTube Kids', 'https://www.youtubekids.com/']],
    cards: [
      { id: 'trex', name: 'T. rex', emoji: '🦖', len: 12, link: NHM('tyrannosaurus'), stat: '12 m long · meat-eater',
        little: 'T. rex was a giant meat-eater with huge, sharp teeth.',
        explorer: 'Tyrannosaurus rex was about 12 metres long — as long as a bus. It lived 68 to 66 million years ago, and some of its teeth were as long as a banana.' },
      { id: 'triceratops', name: 'Triceratops', emoji: '🦏', len: 9, link: NHM('triceratops'), stat: '9 m long · plant-eater',
        little: 'Triceratops had three horns and ate plants.',
        explorer: 'Triceratops means “three-horned face”. It was about 9 metres long, had a big bony frill round its neck, and lived at the same time as T. rex.' },
      { id: 'stegosaurus', name: 'Stegosaurus', emoji: '🦕', len: 9, link: NHM('stegosaurus'), stat: '9 m long · plant-eater',
        little: 'Stegosaurus had big plates on its back and spikes on its tail.',
        explorer: 'Stegosaurus lived about 150 million years ago and used its spiky tail to protect itself. It lived so long before T. rex that T. rex actually lived closer in time to us!' },
      { id: 'brachiosaurus', name: 'Brachiosaurus', emoji: '🦕', len: 22, link: NHM('brachiosaurus'), stat: '22 m long · plant-eater',
        little: 'Brachiosaurus had a very long neck to reach tall trees.',
        explorer: 'Brachiosaurus was about 22 metres long. Its front legs were longer than its back legs, so it stood tall like a giraffe and ate leaves from the treetops.' },
      { id: 'diplodocus', name: 'Diplodocus', emoji: '🦕', len: 26, link: NHM('diplodocus'), stat: '26 m long · plant-eater',
        little: 'Diplodocus had a super-long neck and an even longer tail.',
        explorer: 'Diplodocus was about 26 metres long — longer than two buses. London’s Natural History Museum had a famous cast of its skeleton, nicknamed Dippy.' },
      { id: 'velociraptor', name: 'Velociraptor', emoji: '🦤', len: 1.8, link: NHM('velociraptor'), stat: '1.8 m long · meat-eater',
        little: 'Velociraptor was small and fast, and it had feathers.',
        explorer: 'Real Velociraptors were only about 1.8 metres long — much smaller than in films — and covered in feathers. They lived in what is now Mongolia and had a big curved claw on each foot.' },
      { id: 'spinosaurus', name: 'Spinosaurus', emoji: '🐊', len: 14, link: NHM('spinosaurus'), stat: '14 m long · fish-eater',
        little: 'Spinosaurus had a tall sail on its back and caught fish.',
        explorer: 'Spinosaurus was about 14 metres long — even longer than T. rex. It had a sail on its back and a long, crocodile-like snout for catching fish.' },
      { id: 'ankylosaurus', name: 'Ankylosaurus', emoji: '🐢', len: 8, link: NHM('ankylosaurus'), stat: '8 m long · plant-eater',
        little: 'Ankylosaurus wore armour and had a club on its tail.',
        explorer: 'Ankylosaurus was about 8 metres long and built like a tank, with bony plates all over its back and a heavy club at the end of its tail.' },
      { id: 'iguanodon', name: 'Iguanodon', emoji: '🦎', len: 10, link: NHM('iguanodon'), stat: '10 m long · plant-eater',
        little: 'Iguanodon had a pointy spike on each thumb.',
        explorer: 'Iguanodon was one of the very first dinosaurs to be given a name, in the 1820s, from fossils found in England. It was about 10 metres long and had a sharp thumb spike.' },
      { id: 'pteranodon', name: 'Pteranodon', emoji: '🪽', stat: 'Flying reptile · not a dinosaur',
        little: 'Pteranodon could fly — but it was not a dinosaur!',
        explorer: 'Pteranodon was a pterosaur: a flying reptile that lived at the same time as the dinosaurs. Its wings were made of skin stretched over one very long finger.' },
      { id: 'birds', name: 'Birds are dinosaurs', emoji: '🐦', stat: 'Living dinosaurs',
        little: 'Birds are dinosaurs! The birds outside are their living family.',
        explorer: 'Scientists have found that birds came from small, feathered dinosaurs. That means the birds in your garden are living dinosaurs.' },
      { id: 'asteroid', name: 'What happened?', emoji: '☄️', stat: '66 million years ago',
        little: 'Long, long ago a giant space rock hit the Earth.',
        explorer: 'About 66 million years ago a huge asteroid hit the Earth near what is now Mexico. It changed the weather all over the world, and most dinosaurs died out — except the ones that became birds.' },
    ],
    quiz: {
      little: [
        { q: 'Which dinosaur had a long neck?', pick: ['🦕', '🦖'], a: '🦕' },
        { q: 'Which dinosaur was a big meat-eater?', pick: ['🦕', '🦖'], a: '🦖' },
        { q: 'Which one is a living dinosaur?', pick: ['🐟', '🐦', '🐱'], a: '🐦' },
        { q: 'What did Brachiosaurus eat?', pick: ['🍖', '🌿'], a: '🌿' },
        { q: 'Baby dinosaurs came out of…', pick: ['🎁', '🥚', '📦'], a: '🥚' },
      ],
      explorer: [
        { q: 'Which dinosaur had three horns?', o: ['Stegosaurus', 'Triceratops', 'Diplodocus', 'T. rex'], a: 1 },
        { q: 'Which one was NOT a dinosaur?', o: ['T. rex', 'Stegosaurus', 'Pteranodon', 'Iguanodon'], a: 2 },
        { q: 'What did Spinosaurus mostly eat?', o: ['Leaves', 'Fish', 'Rocks', 'Ice cream'], a: 1 },
        { q: 'Which dinosaur had plates on its back?', o: ['Stegosaurus', 'Velociraptor', 'Brachiosaurus', 'Triceratops'], a: 0 },
        { q: 'Birds are…', o: ['Flying fish', 'Living dinosaurs', 'Tiny dragons', 'Insects'], a: 1 },
        { q: 'What made most dinosaurs die out?', o: ['A huge asteroid', 'Too much rain', 'They got bored', 'People hunted them'], a: 0 },
        { q: 'Which dinosaur had a club on its tail?', o: ['Diplodocus', 'Ankylosaurus', 'Spinosaurus', 'T. rex'], a: 1 },
        { q: 'Real Velociraptors were about as big as…', o: ['A bus', 'A house', 'A big dog', 'A mouse'], a: 2 },
      ],
    },
  },
};

// Picture-word pairs for the English games (first sounds for Eli, spelling for Amal & Saim)
export const WORDS = [
  ['apple', '🍎'], ['ball', '⚽'], ['cat', '🐱'], ['dog', '🐶'], ['egg', '🥚'], ['fish', '🐟'], ['goat', '🐐'], ['hat', '🎩'],
  ['igloo', '🛖'], ['jam', '🍯'], ['kite', '🪁'], ['lion', '🦁'], ['moon', '🌙'], ['nest', '🪺'], ['owl', '🦉'], ['pig', '🐷'],
  ['queen', '👑'], ['rocket', '🚀'], ['sun', '☀️'], ['tree', '🌳'], ['umbrella', '☂️'], ['van', '🚐'], ['web', '🕸️'], ['yo-yo', '🪀'], ['zebra', '🦓'],
];
export const SPELL = [['cat', '🐱'], ['dog', '🐶'], ['sun', '☀️'], ['pig', '🐷'], ['bus', '🚌'], ['hat', '🎩'], ['fish', '🐟'], ['star', '⭐'], ['moon', '🌙'], ['frog', '🐸'],
  ['duck', '🦆'], ['cake', '🎂'], ['book', '📖'], ['tree', '🌳'], ['bird', '🐦'], ['ship', '🚢'], ['egg', '🥚'], ['bed', '🛏️'], ['milk', '🥛'], ['lion', '🦁'], ['rocket', '🚀'], ['planet', '🪐']];
export const STICKERS = [[5, '🚀', 'Lift-off'], [15, '🦖', 'Dino friend'], [30, '🪐', 'Ring master'], [50, '🦕', 'Long neck'], [80, '👩‍🚀', 'Astronaut'], [120, '🏆', 'Champion'], [170, '🌟', 'Superstar'], [230, '🦄', 'Legend']];

/* ---------------- History and the world (checked 03-12-2026) ----------------
 * y = year (negative = BC). Dates are well-established; "about" marks rounded ones. */
export const EVENTS = [
  { e: '🦕', t: 'Dinosaurs died out', y: -66000000, when: 'about 66 million years ago' },
  { e: '🪨', t: 'Stonehenge was started', y: -3000, when: 'about 5,000 years ago' },
  { e: '🔺', t: 'The Great Pyramid was built', y: -2560, when: 'about 4,500 years ago' },
  { e: '🏃', t: 'The first Olympic Games in Greece', y: -776, when: 'about 2,800 years ago' },
  { e: '🛡️', t: 'The Romans came to Britain', y: 43, when: 'in the year 43' },
  { e: '👑', t: 'William the Conqueror became king of England', y: 1066, when: 'in 1066' },
  { e: '📖', t: 'The printing press was invented', y: 1450, when: 'about 1450' },
  { e: '⛵', t: 'Columbus sailed across the Atlantic', y: 1492, when: 'in 1492' },
  { e: '🕌', t: 'Work began on the Taj Mahal', y: 1632, when: 'in 1632' },
  { e: '🚂', t: 'The first public steam railway opened', y: 1825, when: 'in 1825' },
  { e: '🍁', t: 'Canada became a country', y: 1867, when: 'in 1867' },
  { e: '☎️', t: 'The telephone was invented', y: 1876, when: 'in 1876' },
  { e: '🚗', t: 'The first car was made', y: 1886, when: 'in 1886' },
  { e: '✈️', t: 'The first aeroplane flight', y: 1903, when: 'in 1903' },
  { e: '🌴', t: 'Saudi Arabia became one kingdom', y: 1932, when: 'in 1932' },
  { e: '🌙', t: 'Pakistan became a country', y: 1947, when: 'in 1947' },
  { e: '👨‍🚀', t: 'People walked on the Moon', y: 1969, when: 'in 1969' },
  { e: '🏙️', t: 'The United Arab Emirates became a country', y: 1971, when: 'in 1971' },
  { e: '🌐', t: 'The World Wide Web was invented', y: 1989, when: 'in 1989' },
  { e: '📱', t: 'The first iPhone came out', y: 2007, when: 'in 2007' },
];
// Old or new? [long-ago picture, its name, today picture, its name]
export const OLDNEW = [
  ['🕯️', 'a candle', '💡', 'a light bulb'], ['🐎', 'a horse', '🚗', 'a car'], ['🚂', 'a steam train', '🚄', 'a fast train'],
  ['⛵', 'a sailing boat', '🛳️', 'a big ship'], ['✉️', 'a letter', '📱', 'a phone'], ['🦕', 'a dinosaur', '🐈', 'a cat'],
  ['📜', 'a scroll', '💻', 'a computer'], ['⌛', 'an hourglass', '⌚', 'a watch'], ['🏰', 'a castle', '🏢', 'an office block'],
];
// Landmarks: name, city, country code, one fact
export const LANDMARKS = [
  { n: 'Eiffel Tower', c: 'Paris', cc: 'FR', f: 'It was built for a big fair in 1889 and is made of iron.' },
  { n: 'Pyramids of Giza', c: 'near Cairo', cc: 'EG', f: 'They are about 4,500 years old and were tombs for kings called pharaohs.' },
  { n: 'Taj Mahal', c: 'Agra', cc: 'IN', f: 'Emperor Shah Jahan built it in memory of his wife, Mumtaz Mahal.' },
  { n: 'Big Ben', c: 'London', cc: 'GB', f: 'Big Ben is really the name of the giant bell inside the clock tower.' },
  { n: 'Statue of Liberty', c: 'New York', cc: 'US', f: 'It was a present from the people of France and arrived in 1886.' },
  { n: 'CN Tower', c: 'Toronto', cc: 'CA', f: 'It is 553 metres tall and has a glass floor you can stand on.' },
  { n: 'Burj Khalifa', c: 'Dubai', cc: 'AE', f: 'It is 828 metres tall, with more than 160 floors.' },
  { n: 'Badshahi Mosque', c: 'Lahore', cc: 'PK', f: 'Emperor Aurangzeb built it more than 350 years ago, in 1673.' },
  { n: 'Masjid al-Haram', c: 'Makkah', cc: 'SA', f: 'The Kaaba is in its courtyard. Muslims all over the world face it when they pray.' },
  { n: 'Great Wall of China', c: 'northern China', cc: 'CN', f: 'It was built over hundreds of years and is thousands of kilometres long.' },
  { n: 'Colosseum', c: 'Rome', cc: 'IT', f: 'It is nearly 2,000 years old. Tens of thousands of people watched shows there.' },
  { n: 'Sydney Opera House', c: 'Sydney', cc: 'AU', f: 'Its roof looks like the sails of a boat. It opened in 1973.' },
  { n: 'Charles Bridge', c: 'Prague', cc: 'CZ', f: 'This stone bridge over the river Vltava was started in 1357.' },
  { n: 'Edinburgh Castle', c: 'Edinburgh, Scotland', cc: 'GB', f: 'It sits on top of an old volcano that stopped erupting millions of years ago.' },
  { n: 'Mount Fuji', c: 'near Tokyo', cc: 'JP', f: 'It is Japan’s tallest mountain, and it is a volcano.' },
  { n: 'Christ the Redeemer', c: 'Rio de Janeiro', cc: 'BR', f: 'This huge statue stands on top of a mountain and was finished in 1931.' },
];
export const FLAG_POOL = ['GB', 'CA', 'PK', 'AE', 'SA', 'US', 'CZ', 'FR', 'IN', 'CN', 'IT', 'JP', 'AU', 'BR', 'EG'];
