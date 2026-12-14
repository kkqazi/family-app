/* The cosmic size ladder: everything from a city-sized star to the whole universe, smallest to biggest.
 * d = width in kilometres. Figures checked 14-12-2026 against NASA, ESA, Wikipedia and the discovery teams.
 * Many are estimates; the app always says "about".
 *
 * TO ADD MORE: add one line in the right place (the list must stay smallest → biggest). Fields:
 *   id, name, cat (see CATS), d (km), look (how it is drawn), kind, fact, optional: tex, c (two colours), wiki (photo), dist
 * Ideas that are not measured (multiverse, omniverse) use idea: true and no d. */
export const LY = 9.4607e12, AU = 1.496e8, SUN = 1.3927e6;
export const CATS = {
  planet: { label: 'Planets and moons', col: '#5FA8FF' },
  star: { label: 'Stars', col: '#FFC25A' },
  bh: { label: 'Black holes', col: '#FF7A3D' },
  neb: { label: 'Nebulae', col: '#E86BD8' },
  near: { label: 'Our neighbourhood', col: '#8FE3C9' },
  gal: { label: 'Galaxies', col: '#B49BFF' },
  giant: { label: 'Giant structures', col: '#7FD0FF' },
  idea: { label: 'Beyond science', col: '#FF9BC7' },
};
export const COSMOS = [
  { id: 'neutron', name: 'A neutron star', cat: 'star', d: 20, look: 'neutron', kind: 'Dead star', fact: 'What is left after a giant star explodes: a ball only about 20 kilometres across, the size of a city, but heavier than the Sun. A spoonful of it would weigh as much as a mountain.' },
  { id: 'cygx1', name: 'Cygnus X-1', cat: 'bh', d: 124, look: 'bh', kind: 'Black hole', dist: 'about 7,000 light-years', fact: 'The first object scientists agreed was a black hole. It is about 21 times heavier than the Sun, but its edge, called the event horizon, is only about 120 kilometres across.' },
  { id: 'pluto', name: 'Pluto', cat: 'planet', d: 2377, look: 'disc', c: ['#F3DCC4', '#9C7B62'], kind: 'Dwarf planet', fact: 'A dwarf planet even smaller than our Moon, with a giant heart-shaped plain of ice.' },
  { id: 'moon', name: 'The Moon', cat: 'planet', d: 3475, look: 'disc', tex: 'moon', kind: 'Our moon', fact: 'Our Moon is about a quarter as wide as Earth. Twelve astronauts have walked on it.' },
  { id: 'mercury', name: 'Mercury', cat: 'planet', d: 4879, look: 'disc', tex: 'mercury', kind: 'Planet', fact: 'The smallest planet and the closest to the Sun.' },
  { id: 'mars', name: 'Mars', cat: 'planet', d: 6779, look: 'disc', tex: 'mars', kind: 'Planet', fact: 'The red planet, about half as wide as Earth. Robots are exploring it right now.' },
  { id: 'venus', name: 'Venus', cat: 'planet', d: 12104, look: 'disc', tex: 'venus_atmosphere', kind: 'Planet', fact: 'Almost the same size as Earth, but the hottest planet of all, wrapped in thick clouds.' },
  { id: 'earth', name: 'Earth', cat: 'planet', d: 12742, look: 'disc', tex: 'earth_daymap', kind: 'Our planet', fact: 'Our home: the only place we know of with life.' },
  { id: 'neptune', name: 'Neptune', cat: 'planet', d: 49244, look: 'disc', tex: 'neptune', kind: 'Ice giant', fact: 'The windiest planet, about four times wider than Earth.' },
  { id: 'uranus', name: 'Uranus', cat: 'planet', d: 50724, look: 'disc', tex: 'uranus', kind: 'Ice giant', fact: 'The planet that rolls around the Sun on its side.' },
  { id: 'saturn', name: 'Saturn', cat: 'planet', d: 116460, look: 'disc', tex: 'saturn', kind: 'Gas giant', fact: 'The planet with the beautiful rings, made of chunks of ice and rock.' },
  { id: 'jupiter', name: 'Jupiter', cat: 'planet', d: 139820, look: 'disc', tex: 'jupiter', kind: 'Biggest planet', fact: 'The biggest planet. More than 1,300 Earths could fit inside it.' },
  { id: 'sun', name: 'The Sun', cat: 'star', d: SUN, look: 'star', c: ['#FFF6C8', '#FFB52E'], kind: 'Our star', dist: '8 light-minutes', fact: 'Our star. About 109 Earths would fit across it. It looks huge to us, but it is a medium-sized star.' },
  { id: 'sgra', name: 'Sagittarius A-star', cat: 'bh', d: 2.54e7, look: 'bh', kind: 'Supermassive black hole', dist: 'about 26,000 light-years', fact: 'The giant black hole at the centre of our Milky Way, about 4 million times heavier than the Sun. Its edge is about 25 million kilometres across. It would fit inside the orbit of Mercury.' },
  { id: 'betelgeuse', name: 'Betelgeuse', cat: 'star', d: 760 * SUN, look: 'star', c: ['#FFB27A', '#B02A10'], kind: 'Red supergiant', fact: 'The red star on Orion’s shoulder, about 760 times wider than the Sun. One day it will explode as a supernova.' },
  { id: 'uyscuti', name: 'UY Scuti', cat: 'star', d: 909 * SUN, look: 'star', c: ['#FFA878', '#A0200C'], kind: 'Red supergiant', fact: 'About 909 times wider than the Sun. If it sat where our Sun is, it would reach past the asteroid belt.' },
  { id: 'st218', name: 'Stephenson 2-18', cat: 'star', d: 2150 * SUN, look: 'star', c: ['#FF9466', '#7E140A'], kind: 'Red supergiant', fact: 'One of the biggest stars ever measured, about 2,150 times wider than the Sun. It would reach past Saturn!' },
  { id: 'solar', name: 'Our Solar System', cat: 'near', d: 60.1 * AU, look: 'orbits', kind: 'The Sun and its planets', fact: 'All eight planets fit inside a circle about 9 billion kilometres across. Sunlight takes about 4 hours to reach Neptune.' },
  { id: 'm87', name: 'M87-star', cat: 'bh', d: 3.8e10, look: 'bh', kind: 'Supermassive black hole', dist: 'about 55 million light-years', fact: 'The first black hole ever photographed, in 2019. It is about 6.5 billion times heavier than the Sun, and so wide that our whole Solar System would fit inside its edge.' },
  { id: 'ton618', name: 'TON 618', cat: 'bh', d: 3.9e11, look: 'bh', kind: 'Ultramassive black hole', dist: 'about 10.8 billion light-years', fact: 'One of the heaviest black holes ever found: scientists think between 40 and 66 billion times the Sun. About 40 Solar Systems could line up across it.' },
  { id: 'ring', name: 'The Ring Nebula', cat: 'neb', d: 1 * LY, look: 'cloud', wiki: 'Ring Nebula', c: ['#7FE0FF', '#E0603A'], kind: 'Planetary nebula', dist: 'about 2,600 light-years', fact: 'What is left when a star like our Sun dies: a glowing ring of gas about 1 light-year across, with a tiny white dwarf star in the middle. Our Sun will make one too, in billions of years.' },
  { id: 'oort', name: 'The Oort Cloud', cat: 'near', d: 3 * LY, look: 'shell', kind: 'Home of comets', fact: 'A giant shell of icy comets around our whole Solar System, maybe 3 light-years across. Nobody has seen it yet: scientists think it is there because of the comets that come from it.' },
  { id: 'crab', name: 'The Crab Nebula', cat: 'neb', d: 11 * LY, look: 'cloud', wiki: 'Crab Nebula', c: ['#FFB070', '#4A7BFF'], kind: 'Supernova remnant', dist: 'about 6,500 light-years', fact: 'The cloud left by a star that exploded in the year 1054. People on Earth could see it in the daytime! At its heart a neutron star spins 30 times every second.' },
  { id: 'orion', name: 'The Orion Nebula', cat: 'neb', d: 24 * LY, look: 'cloud', wiki: 'Orion Nebula', c: ['#FF8FB8', '#5A8CFF'], kind: 'Star nursery', dist: 'about 1,300 light-years', fact: 'A giant cloud where new stars are being born. You can see it without a telescope, in the sword of Orion.' },
  { id: 'lmc', name: 'The Large Magellanic Cloud', cat: 'gal', d: 32000 * LY, look: 'cloud', wiki: 'Large Magellanic Cloud', c: ['#DDE6FF', '#7E6BFF'], kind: 'Small galaxy', dist: 'about 160,000 light-years', fact: 'A small galaxy that travels around our Milky Way. People in the southern half of the world can see it as a fuzzy cloud in the night sky.' },
  { id: 'milkyway', name: 'The Milky Way', cat: 'gal', d: 100000 * LY, look: 'spiral', kind: 'Our galaxy', fact: 'Our home galaxy: a spinning spiral of 100 to 400 billion stars. Light takes about 100,000 years to cross it.' },
  { id: 'andromeda', name: 'The Andromeda Galaxy', cat: 'gal', d: 220000 * LY, look: 'spiral', wiki: 'Andromeda Galaxy', tilt: 0.38, kind: 'Our biggest neighbour', dist: 'about 2.5 million light-years', fact: 'Our biggest neighbour, with about a trillion stars. In about 4 to 5 billion years it will crash into the Milky Way and the two will become one giant galaxy.' },
  { id: 'ic1101', name: 'IC 1101', cat: 'gal', d: 4e6 * LY, look: 'elliptical', kind: 'One of the biggest galaxies', dist: 'about 1 billion light-years', fact: 'One of the biggest galaxies we know: several million light-years across. Its edges fade out so slowly that scientists disagree on exactly how big it is.' },
  { id: 'local', name: 'The Local Group', cat: 'giant', d: 1e7 * LY, look: 'group', kind: 'Our family of galaxies', fact: 'The Milky Way, Andromeda, Triangulum and about 50 smaller galaxies, all held together by gravity, in a space about 10 million light-years across.' },
  { id: 'alcyoneus', name: 'Alcyoneus', cat: 'giant', d: 1.6e7 * LY, look: 'jets', kind: 'Galaxy with giant jets', dist: 'about 3 billion light-years', fact: 'A galaxy whose black hole blasts out two jets of gas, stretching about 16 million light-years from end to end.' },
  { id: 'porphyrion', name: 'Porphyrion', cat: 'giant', d: 2.3e7 * LY, look: 'jets', kind: 'Biggest black hole jets', dist: 'about 7.5 billion light-years', fact: 'The biggest black hole jets ever seen, about 23 million light-years long. That is like 140 Milky Ways lined up end to end!' },
  { id: 'virgo', name: 'The Virgo Supercluster', cat: 'giant', d: 1.1e8 * LY, look: 'web', kind: 'Supercluster', fact: 'Thousands of galaxies, including our Local Group, spread across about 110 million light-years.' },
  { id: 'laniakea', name: 'Laniakea', cat: 'giant', d: 5.2e8 * LY, look: 'web', kind: 'Our supercluster', fact: 'Our biggest home address: about 100,000 galaxies across 520 million light-years. Its name is Hawaiian for immense heaven.' },
  { id: 'hcb', name: 'The Hercules–Corona Borealis Great Wall', cat: 'giant', d: 1e10 * LY, look: 'web', kind: 'Biggest known structure', fact: 'The biggest thing ever found in the universe: a huge wall of galaxies about 10 billion light-years long. Scientists are still arguing about it.' },
  { id: 'universe', name: 'The observable universe', cat: 'giant', d: 9.3e10 * LY, look: 'universe', kind: 'Everything we can ever see', fact: 'Everything we could ever see, about 93 billion light-years across, with hundreds of billions of galaxies, maybe more. The real universe is probably much bigger, maybe even endless.' },
  { id: 'multiverse', name: 'The multiverse', cat: 'idea', idea: true, look: 'bubbles', kind: 'A scientific maybe', fact: 'Some scientists wonder if our universe is just one bubble among many, like bubbles in a bath. It is an idea, not a discovery: nobody has found any proof yet.' },
  { id: 'omniverse', name: 'The omniverse', cat: 'idea', idea: true, look: 'omni', kind: 'From stories and imagination', fact: 'The omniverse means everything that could ever exist: every universe and every multiverse. It comes from stories, comics and imagination, not from science. And imagining is how big questions begin!' },
];

/* From Earth to the biggest stars we know — a zoom-out journey, smallest to biggest, all to true scale.
 * r = radius in Suns (solar radii). Sources: Wikipedia / NASA, checked 14-12-2026. Giant stars' sizes are
 * uncertain because their edges are fuzzy and they are far away — the app says "about". */
export const STARS = [
  { id: 'earth', name: 'Earth', r: 0.0092, tex: 'earth_daymap', kind: 'Our planet', fact: 'Our home. 109 Earths would fit across the Sun.' },
  { id: 'jupiter', name: 'Jupiter', r: 0.1005, tex: 'jupiter', kind: 'Biggest planet', fact: 'About 11 Earths would fit across Jupiter. But it is still tiny next to a star.' },
  { id: 'proxima', name: 'Proxima Centauri', r: 0.154, c: ['#FFB08A', '#E0502A'], kind: 'Red dwarf star', dist: 'about 4.2 light-years', fact: 'The closest star to the Sun — only a little bigger than Jupiter. Small stars like this can shine for trillions of years.' },
  { id: 'sun', name: 'The Sun', r: 1, c: ['#FFF6C8', '#FFB52E'], kind: 'Yellow dwarf star', dist: '8 light-minutes', fact: 'Our star. It looks huge to us, but it is a medium-sized star.' },
  { id: 'sirius', name: 'Sirius', r: 1.71, c: ['#FFFFFF', '#9CC8FF'], kind: 'White star', dist: 'about 8.6 light-years', fact: 'The brightest star in our night sky, nearly twice as wide as the Sun.' },
  { id: 'pollux', name: 'Pollux', r: 8.97, c: ['#FFE2B0', '#F08A2E'], kind: 'Orange giant star', dist: 'about 34 light-years', fact: 'The closest giant star to us, in the Gemini twins. It is about 9 times wider than the Sun and has its own planet, called Thestias.' },
  { id: 'arcturus', name: 'Arcturus', r: 25.4, c: ['#FFD9A0', '#E8742A'], kind: 'Orange giant star', dist: 'about 37 light-years', fact: 'The brightest star in the northern half of the sky, about 25 times wider than the Sun.' },
  { id: 'aldebaran', name: 'Aldebaran', r: 44, c: ['#FFC890', '#D9561F'], kind: 'Orange giant star', dist: 'about 65 light-years', fact: 'The red eye of Taurus the bull, about 44 times wider than the Sun.' },
  { id: 'rigel', name: 'Rigel', r: 79, c: ['#FFFFFF', '#7FB2FF'], kind: 'Blue supergiant', dist: 'about 860 light-years', fact: 'The bright blue-white star in Orion’s foot — about 79 times wider than the Sun and over 100,000 times brighter.' },
  { id: 'antares', name: 'Antares', r: 680, c: ['#FFB38A', '#B8260F'], kind: 'Red supergiant', dist: 'about 550 light-years', fact: 'The red heart of the Scorpion, about 680 times wider than the Sun.' },
  { id: 'betelgeuse', name: 'Betelgeuse', r: 760, c: ['#FFB27A', '#B02A10'], kind: 'Red supergiant', dist: 'several hundred light-years', fact: 'The red star on Orion’s shoulder, about 760 times wider than the Sun. One day — within about 100,000 years — it will explode as a supernova.' },
  { id: 'uyscuti', name: 'UY Scuti', r: 909, c: ['#FFA878', '#A0200C'], kind: 'Red supergiant', dist: 'about 5,900 light-years', fact: 'Once called the biggest star of all — about 1,700 times the Sun. When scientists measured its distance better, they found it is smaller: about 909 times the Sun. Still enormous!' },
  { id: 'vycma', name: 'VY Canis Majoris', r: 1420, c: ['#FF9E6E', '#8E1A0A'], kind: 'Red hypergiant', dist: 'several thousand light-years', fact: 'About 1,400 times wider than the Sun. It is puffing huge clouds of gas and dust into space.' },
  { id: 'st218', name: 'Stephenson 2-18', r: 2150, c: ['#FF9466', '#7E140A'], kind: 'Red supergiant', dist: 'about 20,000 light-years', fact: 'One of the biggest stars ever measured — about 2,150 times wider than the Sun. Scientists are still checking just how big it is.' },
];
