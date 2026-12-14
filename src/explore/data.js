/* Eli's Explorer — content. Facts checked against NASA, the Natural History Museum and Wikipedia (14-12-2026).
 * Pictures and videos are fetched live: NASA's image library (public domain) and Wikipedia/Wikimedia Commons. */

// ---------------- Space ----------------
// r = drawn radius, d = orbit distance (not to scale), p = orbit speed, tex = Solar System Scope texture (CC BY 4.0)
export const PLANETS = [
  { id: 'sun', name: 'The Sun', tex: 'sun', r: 5.5, d: 0, p: 0, g: null, color: '#FDB813', wiki: 'Sun',
    facts: ['The Sun is a star — the closest star to us.', 'About 109 Earths would fit across its middle.', 'Its light takes about 8 minutes to reach us.'],
    wow: 'The Sun is so big that about a million Earths could fit inside it.', ask: 'If the Sun is a star, why does it look so much bigger than the stars at night?', answer: 'Because it is much, much closer to us. The other stars are suns too — just very far away.' },
  { id: 'mercury', name: 'Mercury', tex: 'mercury', r: 0.55, d: 9, p: 4.15, g: 3.7, color: '#9C8E80', wiki: 'Mercury (planet)',
    facts: ['Mercury is the closest planet to the Sun and the smallest.', 'A year on Mercury is only 88 days.', 'It has almost no air, so days are scorching and nights are freezing.'],
    wow: 'Your birthday would come round four times in one Earth year on Mercury!', ask: 'Mercury is closest to the Sun. Do you think it is the hottest planet?', answer: 'No! Venus is hotter, because its thick air traps the heat like a blanket.' },
  { id: 'venus', name: 'Venus', tex: 'venus_atmosphere', r: 1.0, d: 12.5, p: 1.62, g: 8.87, color: '#E6C27A', wiki: 'Venus',
    facts: ['Venus is the hottest planet — about 465°C, hot enough to melt lead.', 'It is covered in thick yellow clouds.', 'Venus spins backwards compared with most planets.'],
    wow: 'A day on Venus is longer than its whole year!', ask: 'Why do you think Venus is hotter than Mercury?', answer: 'Its thick clouds trap the Sun’s heat and never let it escape.' },
  { id: 'earth', name: 'Earth', tex: 'earth_daymap', clouds: 'earth_clouds', r: 1.05, d: 16.5, p: 1, g: 9.81, color: '#3B7DD8', wiki: 'Earth',
    facts: ['Earth is the only planet we know that has life.', 'About 71% of Earth is covered by water.', 'It takes one year — 365 days — to go round the Sun.'],
    wow: 'Earth is spinning so fast that you travel about 1,600 km every hour without feeling it — near the equator.', ask: 'What do you think makes Earth special for animals and people?', answer: 'Liquid water, air to breathe, and being just the right distance from the Sun — not too hot, not too cold.' },
  { id: 'mars', name: 'Mars', tex: 'mars', r: 0.75, d: 21, p: 0.53, g: 3.71, color: '#C1440E', wiki: 'Mars',
    facts: ['Mars is red because its dust is full of rusty iron.', 'It has Olympus Mons, the biggest volcano in the solar system — about 2½ times taller than Mount Everest.', 'Robots called rovers, like Perseverance, are exploring it right now.'],
    wow: 'Sunsets on Mars are blue!', ask: 'If you went to Mars, what would you need to take with you?', answer: 'Air to breathe, water, food and a warm spacesuit — Mars is very cold and its air is too thin.' },
  { id: 'jupiter', name: 'Jupiter', tex: 'jupiter', r: 3.0, d: 29, p: 0.084, g: 24.79, color: '#D8A367', wiki: 'Jupiter',
    facts: ['Jupiter is the biggest planet — more than 1,300 Earths could fit inside.', 'The Great Red Spot is a storm bigger than Earth.', 'It has more than 90 moons.'],
    wow: 'Jupiter is a gas giant — there is no ground to stand on.', ask: 'Could a spaceship land on Jupiter?', answer: 'No — there is no solid ground. It would sink into deeper and deeper clouds until the pressure crushed it.' },
  { id: 'saturn', name: 'Saturn', tex: 'saturn', ring: 'saturn_ring_alpha', r: 2.5, d: 38, p: 0.034, g: 10.44, color: '#E3CB8E', wiki: 'Saturn',
    facts: ['Saturn’s rings are made of billions of pieces of ice and rock.', 'Saturn is so light for its size that it would float in a giant bathtub.', 'It has more than 200 moons.'],
    wow: 'Some pieces in Saturn’s rings are as small as sand, some as big as a house.', ask: 'What do you think Saturn’s rings are made of?', answer: 'Ice and rock — billions of chunks, all going round Saturn together.' },
  { id: 'uranus', name: 'Uranus', tex: 'uranus', r: 1.7, d: 46, p: 0.012, g: 8.69, color: '#9FE3E8', wiki: 'Uranus',
    facts: ['Uranus spins on its side, like a rolling ball.', 'It is an ice giant, very cold and blue-green.', 'One year on Uranus lasts 84 Earth years.'],
    wow: 'Each pole of Uranus has about 42 years of sunshine, then 42 years of darkness.', ask: 'Why do you think Uranus spins on its side?', answer: 'Scientists think something huge crashed into it long ago and knocked it over.' },
  { id: 'neptune', name: 'Neptune', tex: 'neptune', r: 1.65, d: 53, p: 0.006, g: 11.15, color: '#3E66F9', wiki: 'Neptune',
    facts: ['Neptune is the farthest planet from the Sun.', 'It has the fastest winds in the solar system — over 2,000 km per hour.', 'One year on Neptune is 165 Earth years.'],
    wow: 'Neptune was found using maths before anyone saw it through a telescope.', ask: 'Why is Neptune so cold?', answer: 'It is so far away that the Sun looks like a bright star from there.' },
];
export const MOON = { id: 'moon', name: 'The Moon', tex: 'moon', r: 0.3, wiki: 'Moon', g: 1.62,
  facts: ['The Moon goes round Earth about once a month.', '12 astronauts have walked on the Moon.', 'Footprints on the Moon can last millions of years because there is no wind.'] };

// Real telescope pictures (NASA image library — searched live, public domain)
export const DEEP = [
  { id: 'pillars', name: 'Pillars of Creation', q: 'Pillars of Creation', nid: 'GSFC_20171208_Archive_e000842', must: 'pillar', kind: 'Star nursery',
    fact: 'These towers of gas and dust are so tall that light takes years to cross them. New stars are being born inside.', ask: 'What do you think is hiding inside the pillars?', answer: 'Baby stars! The glowing red dots at the tips are new stars switching on.' },
  { id: 'carina', name: 'Cosmic Cliffs', q: 'Carina Nebula Webb cosmic cliffs', must: 'carina', kind: 'Star nursery',
    fact: 'Webb’s first pictures in 2022 showed these glowing “mountains” of gas in the Carina Nebula.', ask: 'Do they look like mountains to you?', answer: 'They are not mountains — they are clouds of gas lit up by hot young stars.' },
  { id: 'crab', name: 'Crab Nebula', q: 'Crab Nebula', must: 'crab', kind: 'Supernova remnant',
    fact: 'This is what is left of a star that exploded. People in China saw the explosion in the year 1054.', ask: 'What is spinning in the middle of the Crab Nebula?', answer: 'A neutron star — a tiny dead star that spins about 30 times every second.' },
  { id: 'ring', name: 'Southern Ring Nebula', q: 'Southern Ring Nebula', nid: 'southern_ring_nebula', must: 'ring nebula', kind: 'Dying star',
    fact: 'A star like our Sun puffed off its outer layers here, making a glowing bubble.', ask: 'Will our Sun do this one day?', answer: 'Yes — in about 5 billion years it will puff away its layers like this and become a white dwarf.' },
  { id: 'm87', name: 'First picture of a black hole', wiki: 'Black hole', kind: 'Black hole',
    fact: 'In 2019 scientists showed the first ever picture of a black hole, in a galaxy called M87. The dark middle is its shadow.', ask: 'How do you take a picture of something that gives off no light?', answer: 'You photograph the glowing hot gas around it — the black hole makes a dark shadow in the middle.' },
  { id: 'andromeda', name: 'Andromeda Galaxy', q: 'Andromeda galaxy', must: 'andromeda', kind: 'Galaxy',
    fact: 'Andromeda is our nearest big galaxy neighbour, with hundreds of billions of stars. On a very dark night you can see it without a telescope.', ask: 'How long does Andromeda’s light take to reach us?', answer: 'About 2.5 million years! You are seeing it as it was before there were any people.' },
  { id: 'deepfield', name: 'Webb’s Deep Field', q: 'SMACS 0723', nid: 'webb_first_deep_field', must: 'deep field|smacs', kind: 'Galaxies',
    fact: 'Almost every dot and smudge in this picture is a whole galaxy, full of billions of stars.', ask: 'How many galaxies do you think there are in the universe?', answer: 'Scientists think there are hundreds of billions — maybe even more!' },
  { id: 'jupiterjuno', name: 'Jupiter’s storms', q: 'Jupiter Juno JunoCam', must: 'jupiter', kind: 'Planet',
    fact: 'NASA’s Juno spacecraft flies close to Jupiter and photographs its swirling storms.', ask: 'What are the swirls made of?', answer: 'Clouds of gas whizzing round in giant storms — some are bigger than Earth.' },
  { id: 'earthrise', name: 'Earthrise', q: 'Earthrise', nid: 'as08-14-2383', must: 'earth', kind: 'Our home',
    fact: 'Astronauts on Apollo 8 took this photo of Earth rising over the Moon on Christmas Eve 1968.', ask: 'How would Earth look if you stood on the Moon?', answer: 'Like a big blue-and-white marble hanging in a black sky.' },
];

// NASA videos (searched live; the newest NASA clip that matches is shown)
export const VIDEOS = [
  { id: 'bhviz', name: 'Two giant black holes', q: 'black hole simulation', nid: 'GSFC_20181002_SMBH_m13043_Simulation', must: 'black hole' },
  { id: 'webb', name: 'Webb telescope: launch and unfold', q: 'Webb Telescope Launch and Deploy', nid: '1511201_JWST_L-D_Apvd_Final', must: 'webb' },
  { id: 'percy', name: 'Landing on Mars', q: 'Perseverance rover landing', must: 'perseverance' },
  { id: 'artemis', name: 'Rocket launch to the Moon', q: 'Artemis I launch', must: 'artemis' },
  { id: 'sun', name: 'Our busy Sun', q: 'SDO sun', must: 'sun|solar|SDO' },
  { id: 'supernova', name: 'A star explodes', q: 'supernova', nid: 'GSFC_20100126_Nova_m10547_SuperNova', must: 'supernova' },
  { id: 'saturnstorm', name: 'A giant storm on Saturn', q: 'Saturn storm', nid: 'GSFC_20121025_Saturn_m11038_Storm', must: 'saturn' },
];

// ---------------- Films (narrated slideshows of real pictures, like a short documentary) ----------------
// src: { nasa: query } | { wiki: title, prefer: 'art' } | { art: kind } (drawn animation)
export const FILMS = {
  star: { world: 'space', title: 'The life of a star', scenes: [
    { src: { nasa: 'Orion Nebula', id: 'PIA01322', must: 'orion' }, text: 'Every star begins inside a giant cloud of gas and dust, called a nebula. This one is the Orion Nebula.' },
    { src: { art: 'collapse' }, text: 'Gravity pulls the gas together, tighter and tighter, until it gets so hot in the middle that it starts to shine. A star is born!' },
    { src: { nasa: 'Solar Dynamics Observatory sun', must: 'sun|solar' }, text: 'Stars like our Sun shine for about ten billion years, squeezing hydrogen into helium.' },
    { src: { nasa: 'Betelgeuse', id: 'PIA16680', must: 'betelgeuse' }, text: 'Giant stars live fast. When they run low on fuel they swell into red supergiants, like Betelgeuse.' },
    { src: { nasa: 'Crab Nebula', must: 'crab' }, text: 'Then — BOOM! A supernova. The explosion scatters new elements into space. The iron in your blood was made inside stars.' },
    { src: { art: 'blackhole' }, text: 'The crushed core can become a neutron star, or, for the very biggest stars, a black hole, where not even light can escape.' },
    { src: { wiki: 'Black hole' }, text: 'In 2019, scientists took the first picture of a real black hole. Maybe one day you will discover something new up there.' },
  ] },
  journey: { world: 'space', title: 'A journey to the edge of the universe', scenes: [
    { src: { nasa: 'Earthrise', id: 'as08-14-2383', must: 'earth' }, text: 'We start at home. This is Earth, seen from the Moon.' },
    { src: { nasa: 'Mars Perseverance panorama', must: 'panorama' }, text: 'Next stop, Mars — the red planet, where robot rovers are exploring right now.' },
    { src: { nasa: 'Jupiter Juno JunoCam', must: 'jupiter' }, text: 'Past the asteroids to Jupiter, the giant, with storms bigger than our whole planet.' },
    { src: { nasa: 'Greatest Saturn Portrait', must: 'saturn' }, text: 'Saturn, with its rings of ice and rock.' },
    { src: { nasa: 'Milky Way center', id: 'PIA03653', must: 'milky way' }, text: 'Our Sun is just one star among at least a hundred billion in the Milky Way galaxy.' },
    { src: { nasa: 'Andromeda galaxy', must: 'andromeda' }, text: 'Our neighbour, the Andromeda galaxy. Its light took two and a half million years to get here.' },
    { src: { nasa: 'SMACS 0723', id: 'webb_first_deep_field', must: 'deep field|smacs' }, text: 'And here, almost every speck of light is a whole galaxy. The universe is bigger than anyone can imagine.' },
  ] },
  dawn: { world: 'dino', title: 'The dawn of the dinosaurs', scenes: [
    { src: { nasa: 'volcano eruption lava', must: 'erupt|lava|volcan' }, text: '252 million years ago, giant volcanoes erupted and most living things died out. It is called the Great Dying.' },
    { src: { wiki: 'Pangaea' }, text: 'All the land was joined together in one huge supercontinent called Pangaea. It was hot and dry.' },
    { src: { wiki: 'Eoraptor', prefer: 'art' }, text: 'Around 230 million years ago, the first dinosaurs appeared. Eoraptor was about as long as you are tall, and ran fast on two legs.' },
    { src: { wiki: 'Herrerasaurus', prefer: 'art' }, text: 'Herrerasaurus was one of the first meat-eating dinosaurs.' },
    { src: { wiki: 'Plateosaurus', prefer: 'art' }, text: 'Plateosaurus was a long-necked plant-eater — an early cousin of the giant sauropods.' },
    { src: { wiki: 'Coelophysis', prefer: 'art' }, text: 'Quick, slim Coelophysis hunted in groups. By the end of the Triassic, dinosaurs were taking over the world.' },
  ] },
  giants: { world: 'dino', title: 'The age of giants — the Jurassic', scenes: [
    { src: { wiki: 'Jurassic' }, text: 'In the Jurassic, Pangaea began to split apart. Look at the map — the land is breaking into pieces.' },
    { src: { img: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7d/MorrisonFormation_Mural.jpg/1280px-MorrisonFormation_Mural.jpg' }, text: 'Forests of ferns and conifer trees grew everywhere, and giant dinosaurs roamed between them.' },
    { src: { wiki: 'Brachiosaurus', prefer: 'art' }, text: 'Brachiosaurus held its head up high to eat from the tallest trees — taller than a three-storey house.' },
    { src: { wiki: 'Diplodocus', prefer: 'art' }, text: 'Diplodocus was longer than two buses, with a tail it may have cracked like a whip.' },
    { src: { wiki: 'Stegosaurus', prefer: 'art' }, text: 'Stegosaurus had plates on its back and spikes on its tail for protection.' },
    { src: { wiki: 'Allosaurus', prefer: 'art' }, text: 'Allosaurus was the top hunter of the Jurassic.' },
    { src: { wiki: 'Archaeopteryx', prefer: 'art' }, text: 'And Archaeopteryx — part dinosaur, part bird — had feathers and wings. Birds came from dinosaurs!' },
  ] },
  kings: { world: 'dino', title: 'Kings of the Cretaceous', scenes: [
    { src: { wiki: 'Cretaceous' }, text: 'In the Cretaceous, the first flowers bloomed, and the continents moved closer to where they are today.' },
    { src: { wiki: 'Argentinosaurus', prefer: 'art' }, text: 'Argentinosaurus was one of the biggest animals ever to walk on land — as long as three buses.' },
    { src: { wiki: 'Spinosaurus', prefer: 'art' }, text: 'Spinosaurus had a huge sail on its back and hunted fish in rivers.' },
    { src: { wiki: 'Triceratops', prefer: 'art' }, text: 'Triceratops had three horns and a giant frill to protect its neck.' },
    { src: { wiki: 'Velociraptor', prefer: 'art' }, text: 'Velociraptor was about the size of a turkey, and covered in feathers.' },
    { src: { wiki: 'Tyrannosaurus', prefer: 'art' }, text: 'And Tyrannosaurus rex — with a bite stronger than any land animal alive today.' },
  ] },
  lastday: { world: 'dino', title: 'The last day of the dinosaurs', scenes: [
    { src: { art: 'asteroid' }, text: '66 million years ago, an asteroid about 10 kilometres wide — bigger than a mountain — came racing towards Earth.' },
    { src: { wiki: 'Chicxulub crater' }, text: 'It smashed into the sea near what is now Mexico, making a crater about 180 kilometres wide.' },
    { src: { wiki: 'Cretaceous–Paleogene extinction event' }, text: 'Dust and smoke filled the sky and blocked out the Sun. Plants died, then the animals that ate them.' },
    { src: { nasa: 'lava flow eruption', must: 'lava|erupt' }, text: 'Giant volcanoes in India were erupting at the same time, making things even harder.' },
    { src: { wiki: 'Bird' }, text: 'About three out of four kinds of living things disappeared. But some small dinosaurs survived — birds! Every bird you see is a living dinosaur.' },
  ] },
};

// ---------------- Dinosaurs ----------------
// Pictures chosen by hand from Wikimedia Commons (14-12-2026): an artist's life restoration and a real fossil or skeleton photo.
export const IMG = {"Eoraptor": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/49/Eoraptor_NT_small.jpg/500px-Eoraptor_NT_small.jpg","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/89/Eoraptor_Lunensis_20250105.jpg/1280px-Eoraptor_Lunensis_20250105.jpg"},"Herrerasaurus": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/Herrerasaurus_ischigualastensis_Illustration.jpg/1280px-Herrerasaurus_ischigualastensis_Illustration.jpg","fossil": "https://upload.wikimedia.org/wikipedia/commons/1/13/Herrerasaurus_skeleton.jpg"},"Plateosaurus": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/77/Plateosaurus_engelhardti.png/500px-Plateosaurus_engelhardti.png","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/Plateosaurus_Skelett_2.jpg/1280px-Plateosaurus_Skelett_2.jpg"},"Coelophysis": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2a/Coelophysis_Jeff_Martz.jpg/1280px-Coelophysis_Jeff_Martz.jpg","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/57/Coelophysis_bauri_mount.jpg/1280px-Coelophysis_bauri_mount.jpg"},"Brachiosaurus": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Brachiosaurus_altithorax_side_profile.png/1280px-Brachiosaurus_altithorax_side_profile.png","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/ed/Brachiosaurus_mount.jpg/1280px-Brachiosaurus_mount.jpg"},"Diplodocus": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/08/Diplodocus_carnegii.jpg/1280px-Diplodocus_carnegii.jpg","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/df/CM_Diplodocus.jpg/1280px-CM_Diplodocus.jpg"},"Stegosaurus": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Stegosaurus_stenops_Life_Reconstruction.png/1280px-Stegosaurus_stenops_Life_Reconstruction.png","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bc/Journal.pone.0138352.g001A.jpg/1280px-Journal.pone.0138352.g001A.jpg"},"Allosaurus": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/Allosaurus_TD.png/1280px-Allosaurus_TD.png","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/WLA_hmns_Allosaurus_White_Background.jpg/1280px-WLA_hmns_Allosaurus_White_Background.jpg"},"Archaeopteryx": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f9/Archaeopteryx_NT.jpg/330px-Archaeopteryx_NT.jpg","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9d/Archaeopteryx_lithographica_%28Berlin_specimen%29.jpg/1280px-Archaeopteryx_lithographica_%28Berlin_specimen%29.jpg"},"Tyrannosaurus": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/87/Tyrannosaurus_rex_mmartyniuk.png/1280px-Tyrannosaurus_rex_mmartyniuk.png","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/94/Tyrannosaurus_Rex_Holotype.jpg/1280px-Tyrannosaurus_Rex_Holotype.jpg"},"Triceratops": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/Juvenile_reconstruction_of_Triceratops.png/500px-Juvenile_reconstruction_of_Triceratops.png","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Triceratops_herd_AM.jpg/1280px-Triceratops_herd_AM.jpg"},"Velociraptor": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Velociraptor_mongoliensis.jpg/500px-Velociraptor_mongoliensis.jpg","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/Velociraptor_skeleton_white_background.jpg/1280px-Velociraptor_skeleton_white_background.jpg"},"Spinosaurus": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e4/Spinosaurus_aegyptiacus_life_reconstruction.png/1280px-Spinosaurus_aegyptiacus_life_reconstruction.png","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/FSAC-KK-11888.jpg/1280px-FSAC-KK-11888.jpg"},"Argentinosaurus": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e1/Argentinosaurus_BW.jpg/500px-Argentinosaurus_BW.jpg","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/Argentinosaurus_skeleton%2C_PLoS_ONE.png/1280px-Argentinosaurus_skeleton%2C_PLoS_ONE.png"},"Ankylosaurus": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c4/Ankylosaurus_magniventris_by_sphenaphinae.png/1280px-Ankylosaurus_magniventris_by_sphenaphinae.png","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f0/Ankylosaur_head_-_cast_-_Custer_County_Montana_-_Museum_of_the_Rockies_-_2013-07-08.jpg/1280px-Ankylosaur_head_-_cast_-_Custer_County_Montana_-_Museum_of_the_Rockies_-_2013-07-08.jpg"},"Parasaurolophus": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f4/Life_reconstruction_of_Parasaurolophus_walkeri.png/1280px-Life_reconstruction_of_Parasaurolophus_walkeri.png","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/FMNH_Parasaurolophus_fossil.jpg/1280px-FMNH_Parasaurolophus_fossil.jpg"},"Iguanodon": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Iguanodon_bernissartensis_%28Davide_Bonadonna%2C_cropped%29.png/1280px-Iguanodon_bernissartensis_%28Davide_Bonadonna%2C_cropped%29.png","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Iguanodon_de_Bernissart_IRSNB_01.JPG/1280px-Iguanodon_de_Bernissart_IRSNB_01.JPG"},"Pteranodon": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/Pteranodon_longiceps_mmartyniuk_wiki.png/330px-Pteranodon_longiceps_mmartyniuk_wiki.png","fossil": "https://upload.wikimedia.org/wikipedia/commons/7/77/Pteranodon_amnh_martyniuk.jpg"},"Mosasaurus": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d0/Mosasaurus_hoffmanni_life.jpg/1280px-Mosasaurus_hoffmanni_life.jpg","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a9/Mosasaurus_hoffmannii_-_skeleton.jpg/1280px-Mosasaurus_hoffmannii_-_skeleton.jpg"},"Dimetrodon": {"art": "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8d/Dimetrodon_NT2_small.jpg/330px-Dimetrodon_NT2_small.jpg","fossil": "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Dimetrodon_incisivum_01.jpg/1280px-Dimetrodon_incisivum_01.jpg"}};

export const ERAS = [
  { id: 'triassic', name: 'Triassic', from: 252, to: 201, color: '#C2612D', sky: ['#F7B267', '#F4845F'],
    land: 'All the land was joined in one supercontinent, Pangaea. Hot and dry, with deserts.',
    life: 'The first dinosaurs, first mammals (tiny, like shrews) and the first flying reptiles appeared.',
    plants: 'Ferns, cycads and conifer trees. No grass and no flowers yet.' },
  { id: 'jurassic', name: 'Jurassic', from: 201, to: 145, color: '#2F7D4F', sky: ['#8FD3C4', '#4E9F8F'],
    land: 'Pangaea split into two big pieces. Warmer, wetter, with shallow seas.',
    life: 'Giant long-necked sauropods, Stegosaurus, Allosaurus, and the first birds.',
    plants: 'Thick forests of conifers, ginkgos and ferns.' },
  { id: 'cretaceous', name: 'Cretaceous', from: 145, to: 66, color: '#7A4BA8', sky: ['#9DB4F0', '#6A7FDB'],
    land: 'The continents drifted apart towards where they are today.',
    life: 'T. rex, Triceratops, Spinosaurus, Velociraptor — and the giant titanosaurs.',
    plants: 'The first flowers bloomed, and bees buzzed around them.' },
];
// len = length in metres; ht = rough height in metres (for the size-against-Eli picture)
export const DINOS = [
  { id: 'eoraptor', name: 'Eoraptor', era: 'triassic', len: 1, ht: 0.5, diet: 'Small animals and plants', where: 'Argentina', wiki: 'Eoraptor',
    fact: 'One of the very first dinosaurs, about 230 million years ago.', wow: 'It was about as long as you are tall!' },
  { id: 'herrerasaurus', name: 'Herrerasaurus', era: 'triassic', len: 4.5, ht: 1.2, diet: 'Meat', where: 'Argentina', wiki: 'Herrerasaurus',
    fact: 'An early meat-eater with sharp, curved teeth.', wow: 'Its jaw had a special joint to grip wriggling prey.' },
  { id: 'plateosaurus', name: 'Plateosaurus', era: 'triassic', len: 8, ht: 3, diet: 'Plants', where: 'Germany and Switzerland', wiki: 'Plateosaurus',
    fact: 'An early long-necked plant-eater, a cousin of the giant sauropods.', wow: 'Dozens of its skeletons were found together in Germany.' },
  { id: 'coelophysis', name: 'Coelophysis', era: 'triassic', len: 3, ht: 1, diet: 'Meat', where: 'USA', wiki: 'Coelophysis',
    fact: 'Slim and speedy, with hollow bones like a bird.', wow: 'A Coelophysis skull went into space on the Space Shuttle in 1998!' },
  { id: 'brachiosaurus', name: 'Brachiosaurus', era: 'jurassic', len: 22, ht: 12, diet: 'Plants', where: 'USA', wiki: 'Brachiosaurus',
    fact: 'Its front legs were longer than its back legs, so it stood tall like a giraffe.', wow: 'It could look into a fourth-floor window.' },
  { id: 'diplodocus', name: 'Diplodocus', era: 'jurassic', len: 26, ht: 5, diet: 'Plants', where: 'USA', wiki: 'Diplodocus',
    fact: 'One of the longest dinosaurs, with a very long, thin tail.', wow: 'A famous Diplodocus skeleton called “Dippy” toured museums around the UK.' },
  { id: 'stegosaurus', name: 'Stegosaurus', era: 'jurassic', len: 9, ht: 4, diet: 'Plants', where: 'USA and Portugal', wiki: 'Stegosaurus',
    fact: 'It had big plates along its back and four spikes on its tail.', wow: 'Its brain was tiny for such a big animal.' },
  { id: 'allosaurus', name: 'Allosaurus', era: 'jurassic', len: 9.5, ht: 3, diet: 'Meat', where: 'USA and Portugal', wiki: 'Allosaurus',
    fact: 'The biggest hunter of the late Jurassic.', wow: 'It lived millions of years before T. rex.' },
  { id: 'archaeopteryx', name: 'Archaeopteryx', era: 'jurassic', len: 0.5, ht: 0.3, diet: 'Insects and small animals', where: 'Germany', wiki: 'Archaeopteryx',
    fact: 'Half dinosaur, half bird — it had feathers and wings, but also teeth and a bony tail.', wow: 'It was about the size of a raven.' },
  { id: 'trex', name: 'Tyrannosaurus rex', era: 'cretaceous', len: 12, ht: 4, diet: 'Meat', where: 'USA and Canada', wiki: 'Tyrannosaurus',
    fact: 'One of the biggest meat-eaters ever, with teeth as long as bananas.', wow: 'Its bite was stronger than any land animal alive today.' },
  { id: 'triceratops', name: 'Triceratops', era: 'cretaceous', len: 9, ht: 3, diet: 'Plants', where: 'USA and Canada', wiki: 'Triceratops',
    fact: 'Three horns and a giant bony frill to protect its neck.', wow: 'Its head was one of the biggest of any land animal ever.' },
  { id: 'velociraptor', name: 'Velociraptor', era: 'cretaceous', len: 2, ht: 0.5, diet: 'Meat', where: 'Mongolia', wiki: 'Velociraptor',
    fact: 'A small, clever hunter covered in feathers, with a big curved claw on each foot.', wow: 'Real Velociraptors were about the size of a turkey — much smaller than in films.' },
  { id: 'spinosaurus', name: 'Spinosaurus', era: 'cretaceous', len: 14, ht: 4, diet: 'Fish', where: 'Egypt and Morocco', wiki: 'Spinosaurus',
    fact: 'A giant with a sail on its back that hunted fish in rivers.', wow: 'It may have been longer than T. rex.' },
  { id: 'argentinosaurus', name: 'Argentinosaurus', era: 'cretaceous', len: 35, ht: 7, diet: 'Plants', where: 'Argentina', wiki: 'Argentinosaurus',
    fact: 'One of the biggest animals ever to walk on land.', wow: 'It may have weighed as much as 10 elephants or more.' },
  { id: 'ankylosaurus', name: 'Ankylosaurus', era: 'cretaceous', len: 7, ht: 1.7, diet: 'Plants', where: 'USA and Canada', wiki: 'Ankylosaurus',
    fact: 'Covered in bony armour, with a heavy club on the end of its tail.', wow: 'It was like a living tank.' },
  { id: 'parasaurolophus', name: 'Parasaurolophus', era: 'cretaceous', len: 9.5, ht: 3, diet: 'Plants', where: 'USA and Canada', wiki: 'Parasaurolophus',
    fact: 'It had a long hollow crest on its head.', wow: 'It may have used its crest to make loud trumpeting calls.' },
  { id: 'iguanodon', name: 'Iguanodon', era: 'cretaceous', len: 10, ht: 3, diet: 'Plants', where: 'England and Belgium', wiki: 'Iguanodon',
    fact: 'It had a big spike on each thumb.', wow: 'It was one of the very first dinosaurs ever named, in England in 1825.' },
];
// Not dinosaurs! (a good "think about it" twist)
export const NOT_DINOS = [
  { id: 'pteranodon', name: 'Pteranodon', wiki: 'Pteranodon', what: 'a flying reptile called a pterosaur', fact: 'It flew over the sea, but it was not a dinosaur — a cousin of them.' },
  { id: 'mosasaurus', name: 'Mosasaurus', wiki: 'Mosasaurus', what: 'a giant sea lizard', fact: 'It swam in the oceans at the same time as T. rex, but it was a lizard, not a dinosaur.' },
  { id: 'dimetrodon', name: 'Dimetrodon', wiki: 'Dimetrodon', what: 'an animal closer to mammals', fact: 'It had a sail like Spinosaurus, but lived more than 30 million years before the first dinosaurs.' },
];

// ---------------- Conversation quizzes ----------------
// Nova (space guide) and Rex (dinosaur guide) chat with Eli. "think" questions have no wrong answer:
// Eli says his idea out loud, then the guide shares what scientists think.
export const CHATS = {
  space: { guide: 'Nova', intro: 'Hi Commander Eli! I’m Nova, your space guide. Ready for some space riddles?', bank: [
    { q: 'I’m a star, but I’m the closest one to you. I give you daytime. What am I?', o: ['The Sun', 'The Moon', 'Mars'], a: 0, why: 'The Sun is a star! The other stars are suns too, just much farther away.' },
    { q: 'I’m the biggest planet, with a storm bigger than Earth. Who am I?', o: ['Jupiter', 'Mercury', 'Venus'], a: 0, why: 'Jupiter! Its Great Red Spot is a storm bigger than our whole planet.' },
    { q: 'I have beautiful rings made of ice and rock. Who am I?', o: ['Saturn', 'Mars', 'Earth'], a: 0, why: 'Saturn! Its rings are billions of icy chunks going round together.' },
    { q: 'I’m red because my dust is rusty. Robots drive on me. Who am I?', o: ['Mars', 'Neptune', 'Jupiter'], a: 0, why: 'Mars, the red planet. Perseverance is exploring it right now.' },
    { q: 'My gravity is so strong that not even light can escape me. What am I?', o: ['A black hole', 'A comet', 'A moon'], a: 0, why: 'A black hole! Its edge is called the event horizon — once you cross it, there’s no way back.' },
    { q: 'I’m a giant cloud of gas and dust where baby stars are born. What am I?', o: ['A nebula', 'A planet', 'A rocket'], a: 0, why: 'A nebula — a star nursery.' },
    { q: 'When a giant star runs out of fuel, it explodes. What is that called?', o: ['A supernova', 'An eclipse', 'A rainbow'], a: 0, why: 'A supernova! It can shine brighter than a whole galaxy for a few weeks.' },
    { q: 'Which planet spins on its side, like a rolling ball?', o: ['Uranus', 'Earth', 'Mars'], a: 0, why: 'Uranus. Scientists think something huge knocked it over long ago.' },
    { q: 'Which is the hottest planet?', o: ['Venus', 'Mercury', 'Mars'], a: 0, why: 'Venus — even hotter than Mercury, because its thick clouds trap the heat.' },
    { q: 'How long does sunlight take to reach Earth?', o: ['About 8 minutes', 'About 8 seconds', 'About 8 days'], a: 0, why: 'About 8 minutes. So you always see the Sun as it was 8 minutes ago!' },
    { q: 'Our galaxy is a giant spiral of stars. What is it called?', o: ['The Milky Way', 'The Big Dipper', 'The Moon'], a: 0, why: 'The Milky Way — at least 100 billion stars, and our Sun is one of them.' },
    { q: 'A dead star that spins very fast and flashes like a lighthouse is called a…', o: ['Pulsar', 'Planet', 'Meteor'], a: 0, why: 'A pulsar — a spinning neutron star that sends out beams like a lighthouse.' },
    { q: 'Will our Sun ever become a black hole?', o: ['No — it’s too small', 'Yes, tomorrow', 'It already is'], a: 0, why: 'No. One day it will become a red giant, then a small white dwarf.' },
    { q: 'If you jumped on the Moon, would you go higher or lower than on Earth?', o: ['Much higher', 'Lower', 'The same'], a: 0, why: 'Much higher — about six times! The Moon’s gravity is much weaker.' },
    { q: 'Which star is the closest giant star to us — one of the Gemini twins?', o: ['Pollux', 'Sirius', 'Rigel'], a: 0, why: 'Pollux! It is about 9 times wider than our Sun and about 34 light-years away.' },
    { q: 'Betelgeuse is a red supergiant. If it sat where our Sun is, how far would it reach?', o: ['Past Mars', 'Only to Mercury', 'Not even past the Moon'], a: 0, why: 'Past Mars, almost to Jupiter! It is about 760 times wider than the Sun.' },
    { q: 'UY Scuti was once called the biggest star. Why did scientists change their minds?', o: ['They measured its distance better', 'It shrank in the wash', 'It exploded'], a: 0, why: 'A better distance showed it is about 909 times the Sun — not 1,700. Still enormous!' },
    { q: 'Which star is the closest to the Sun?', o: ['Proxima Centauri', 'Betelgeuse', 'Pollux'], a: 0, why: 'Proxima Centauri, a small red dwarf about 4.2 light-years away.' },
    { think: 'If you could visit any planet, which one would you choose — and why?', why: 'Scientists would pick Mars first — it’s the planet people are most likely to visit in your lifetime!' },
    { think: 'Why do you think we can’t hear sound in space?', why: 'Sound needs air to travel through, and space has almost no air. So space is completely silent!' },
    { think: 'If you looked at Earth from the Moon, what do you think you would see?', why: 'A blue-and-white marble with swirling clouds — astronauts say it’s the most beautiful thing they’ve ever seen.' },
    { think: 'What do you think is at the very edge of the universe?', why: 'Nobody knows! Scientists think the universe might not have an edge at all. Maybe you’ll find out one day.' },
  ] },
  dino: { guide: 'Rex', intro: 'Roarrr! I’m Rex, your dinosaur guide. Let’s see how much you know, Eli!', bank: [
    { q: 'I had three horns and a big frill. Who am I?', o: ['Triceratops', 'Stegosaurus', 'T. rex'], a: 0, why: 'Triceratops! Its frill protected its neck.' },
    { q: 'I had plates on my back and spikes on my tail. Who am I?', o: ['Stegosaurus', 'Velociraptor', 'Diplodocus'], a: 0, why: 'Stegosaurus — a giant plant-eater with a surprisingly small brain!' },
    { q: 'I was one of the biggest meat-eaters ever, with teeth like bananas. Who am I?', o: ['Tyrannosaurus rex', 'Brachiosaurus', 'Ankylosaurus'], a: 0, why: 'T. rex! It lived in the Cretaceous, at the very end of the dinosaur age.' },
    { q: 'What do we call the three ages of the dinosaurs, in order?', o: ['Triassic, Jurassic, Cretaceous', 'Jurassic, Triassic, Cretaceous', 'Cretaceous, Jurassic, Triassic'], a: 0, why: 'Triassic first, then Jurassic, then Cretaceous.' },
    { q: 'What do you think made the dinosaurs disappear?', o: ['A giant asteroid', 'A big flood', 'They got bored'], a: 0, why: 'A giant asteroid hit Earth 66 million years ago. Dust blocked the Sun and plants died.' },
    { q: 'Which animals alive today are actually dinosaurs?', o: ['Birds', 'Crocodiles', 'Lizards'], a: 0, why: 'Birds! They are the dinosaurs that survived.' },
    { q: 'Pteranodon flew over the sea. Was it a dinosaur?', o: ['No — a flying reptile', 'Yes, a flying dinosaur', 'No — a bird'], a: 0, why: 'Tricky! Pteranodon was a pterosaur — a cousin of the dinosaurs, not a dinosaur.' },
    { q: 'What was the giant supercontinent called when the first dinosaurs lived?', o: ['Pangaea', 'Atlantis', 'Antarctica'], a: 0, why: 'Pangaea — all the land joined together in one piece.' },
    { q: 'How do we know dinosaurs were real?', o: ['We find their fossils', 'People saw them', 'From films'], a: 0, why: 'From fossils — bones, footprints and even eggs turned to stone.' },
    { q: 'Velociraptor was about the size of a…', o: ['Turkey', 'Bus', 'House'], a: 0, why: 'A turkey — and it was covered in feathers!' },
    { q: 'Which dinosaur hunted fish and had a sail on its back?', o: ['Spinosaurus', 'Triceratops', 'Iguanodon'], a: 0, why: 'Spinosaurus — it lived near rivers in North Africa.' },
    { q: 'Did people and dinosaurs ever live at the same time?', o: ['No — never', 'Yes', 'Only in England'], a: 0, why: 'No! The big dinosaurs died out about 66 million years before the first people.' },
    { q: 'Which dinosaur could look into a fourth-floor window?', o: ['Brachiosaurus', 'Velociraptor', 'Ankylosaurus'], a: 0, why: 'Brachiosaurus, with its long neck and long front legs.' },
    { q: 'What did Ankylosaurus have on the end of its tail?', o: ['A bony club', 'A feather', 'A spike ball'], a: 0, why: 'A heavy bony club — it could swing it at hungry T. rexes.' },
    { think: 'If you found a giant bone in your garden, what would you do?', why: 'Palaeontologists brush away the soil very gently, take photos, and record exactly where it was found.' },
    { think: 'Why do you think some dinosaurs had such long necks?', why: 'To reach leaves high in the trees that other animals couldn’t reach — like giraffes today.' },
    { think: 'How do you think scientists know what colour some dinosaurs were?', why: 'In some fossil feathers they found tiny colour pockets called melanosomes — so we know some dinosaurs were black, ginger or stripy!' },
    { think: 'If dinosaurs were alive today, which one would you want as a pet?', why: 'Rex says: a small feathery one, like Microraptor — it was about the size of a crow!' },
  ] },
};

// Gravity: jump height compared with Earth (same push, weaker or stronger pull)
export const GRAV = [['Moon', 1.62], ['Mercury', 3.7], ['Mars', 3.71], ['Venus', 8.87], ['Earth', 9.81], ['Uranus', 8.69], ['Saturn', 10.44], ['Neptune', 11.15], ['Jupiter', 24.79]];

// The black hole lab's tips (read aloud one by one)
export const BH_TIPS = ['Tap anywhere to throw a star towards the black hole.', 'Things far away go round and round — like planets round the Sun.', 'Too close, and gravity stretches things like spaghetti. Scientists really call it “spaghettification”!', 'The dark circle is the event horizon. Once something crosses it, it can never come back.', 'Every time the black hole eats, it gets a little heavier — and its event horizon grows.'];
