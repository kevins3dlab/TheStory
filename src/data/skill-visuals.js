// How each skill looks, and the strong hit of each class (see classes.js). The drawing for each shape is in ui/effects.js, the small icon in ui/skill-icons.js.
// color, accent: red, green, blue. life: seconds the effect stays. shake: only for the biggest skills. once: many hits, but one picture.
export const SKILL_VISUALS = {
  // Fighter: steel and gold, close to the ground
  heavySwing: { shape: 'chop', color: '255,222,140', accent: '255,255,240', life: 0.45, about: 'A tall blade arc from above.' },
  shieldBump: { shape: 'shield', color: '110,170,240', accent: '225,240,255', life: 0.5, about: 'A blue shield jumps forward, stars fly.' },
  standFirm: { shape: 'bulwark', color: '150,205,240', accent: '240,250,255', life: 0.6, about: 'Steel plates close around the fighter and stay.' },
  wideSweep: { shape: 'sweep', color: '255,176,46', accent: '255,236,170', life: 0.5, about: 'A low, wide golden arc.' },
  shieldThrow: { shape: 'shieldThrow', color: '118,166,222', accent: '255,233,154', life: 0.45, about: 'The shield spins from monster to monster, sparks fly.' },
  secondWind: { shape: 'wind', color: '130,240,170', accent: '230,255,235', life: 1, about: 'Green ribbons of wind curl upwards.' },
  lanternBanner: { shape: 'lanternBanner', color: '255,196,84', accent: '190,216,255', life: 0.9, about: 'A big blue banner is rammed into the ground, and warm light rises around the friends.' },
  groundShaker: { shape: 'quake', color: '240,130,60', accent: '150,110,80', life: 0.8, shake: 1, about: 'The ground cracks open and rocks jump.' },

  // Mage: fire, light, lightning, ice and stars
  emberToss: { shape: 'ember', color: '255,120,40', accent: '255,225,130', life: 0.5, about: 'A fireball with a tail bursts into flames.' },
  warmGlow: { shape: 'glow', color: '255,205,110', accent: '255,250,225', life: 1, about: 'Warm lights float over to a friend.' },
  sparkRing: { shape: 'sparks', color: '90,220,255', accent: '235,255,255', life: 0.5, about: 'A jagged ring of cyan lightning.' },
  iceLantern: { shape: 'iceLantern', color: '116,216,240', accent: '210,251,255', life: 0.9, about: 'A lantern of ice hangs over the road. Snow falls in its light.' },
  lanternCircle: { shape: 'lanterns', color: '255,160,60', accent: '255,235,170', life: 1.3, about: 'Paper lanterns rise around the squad.' },
  emberRain: { shape: 'emberRain', color: '255,116,36', accent: '255,216,110', life: 0.8, about: 'Fire falls from the sky, and the ground goes on burning.' },
  frostNap: { shape: 'frost', color: '160,215,255', accent: '245,252,255', life: 1.1, about: 'Ice crystals grow under a big snowflake.' },
  fallingStar: { shape: 'star', color: '180,130,255', accent: '255,235,150', life: 0.8, shake: 1, about: 'A star falls from the sky with a violet tail.' },

  // Archer: one look for each kind of arrow
  twinArrows: { shape: 'twin', color: '130,235,120', accent: '235,255,225', life: 0.35, about: 'Two green streaks, one above the other.' },
  longShot: { shape: 'lance', color: '255,244,214', accent: '255,255,255', life: 0.45, about: 'One very long white line that goes right through.' },
  arrowRain: { shape: 'rain', color: '80,225,185', accent: '220,255,245', life: 0.8, about: 'Teal arrows go up, fall on the whole group and keep falling.' },
  pinningShot: { shape: 'pin', color: '240,95,85', accent: '225,190,140', life: 1.3, about: 'A red arrow ties the monster down with ropes.' },
  netArrow: { shape: 'netArrow', color: '210,172,98', accent: '246,223,164', life: 0.8, about: 'An arrow opens into a net that falls over the group.' },
  fireflyVolley: { shape: 'fireflies', color: '205,255,70', accent: '250,255,215', life: 0.45, about: 'Five lime lights dance through the air.' },
  whistlingArrow: { shape: 'whistlingArrow', color: '242,112,72', accent: '255,226,190', life: 0.6, about: 'A whistling arrow sticks in a monster, fills up with light and blows up.' },
  moonArrow: { shape: 'moon', color: '165,190,255', accent: '245,248,255', life: 0.9, shake: 0.6, about: 'A crescent moon flies through everybody and comes back.' },

  // Rogue: rose steel, smoke and the dark
  quickCuts: { shape: 'cuts', color: '255,120,165', accent: '255,240,245', life: 0.4, about: 'Two thin rose cuts, one down and one up.' },
  weakSpot: { shape: 'mark', color: '255,70,95', accent: '255,235,150', life: 0.6, about: 'A red ring closes on one spot, then a stab goes through it.' },
  smokeCloak: { shape: 'smoke', color: '172,160,190', accent: '236,228,244', life: 0.7, about: 'Grey smoke bursts out and keeps curling around the rogue.' },
  bladeSpin: { shape: 'spin', color: '238,96,205', accent: '255,226,250', life: 0.55, about: 'Two blades draw a full circle on the ground.' },
  fanOfKnives: { shape: 'fanOfKnives', color: '232,74,146', accent: '255,180,210', life: 0.5, about: 'Seven knives fly out, open like a fan.' },
  flurry: { shape: 'flurry', color: '255,158,120', accent: '255,244,230', life: 0.65, about: 'Five cuts from every side, one after the other.' },
  tradePlaces: { shape: 'tradePlaces', color: '126,96,236', accent: '255,150,170', life: 0.6, about: 'A violet and a red cut cross where the monsters stand.' },
  lightsOut: { shape: 'dark', color: '140,84,220', accent: '255,214,230', life: 0.9, about: 'A disc of night swallows the light, and one bright cut splits it.' },

  // Hunter: cold steel, brass, gunpowder and snow
  heavyBolt: { shape: 'bolt', color: '178,204,232', accent: '255,214,140', life: 0.45, about: 'One short, thick bolt lands like a hammer.' },
  frostTrap: { shape: 'trap', color: '104,190,240', accent: '232,250,255', life: 0.6, about: 'A steel trap slides over the ground and waits, glowing blue.' },
  powderFlask: { shape: 'powder', color: '246,142,58', accent: '255,238,176', life: 0.75, shake: 0.7, about: 'A flask with a burning fuse, then a fat cloud of fire and smoke.' },
  getThemBurr: { shape: 'sic', color: '220,150,86', accent: '255,240,214', life: 0.7, about: 'A sharp whistle, and Burr shoots forward.' },
  netSnare: { shape: 'netSnare', color: '222,140,72', accent: '255,208,152', life: 0.7, about: 'A whirling net with brass weights is pulled shut.' },
  barbedBolts: { shape: 'barbs', color: '206,104,72', accent: '236,240,248', life: 0.45, about: 'Three rust-red bolts with hooks, one after the other.' },
  goodBadger: { shape: 'goodBadger', color: '168,136,120', accent: '255,226,140', life: 0.75, about: 'Burr jumps on a monster, with paws and dust flying.' },
  winterGround: { shape: 'winter', color: '132,168,255', accent: '240,248,255', life: 1.2, about: 'Tall spikes of ice break out of the ground.' },

  // Berserker: cold iron at first, then red
  bigChop: { shape: 'cleave', color: '150,190,225', accent: '240,248,255', life: 0.5, about: 'Both axes come down like a gate, splinters fly.' },
  wildSwing: { shape: 'swing', color: '95,175,215', accent: '225,245,255', life: 0.5, about: 'Two ragged arcs that fly apart, with torn edges.' },
  bloodFeast: { shape: 'feast', color: '196,30,78', accent: '255,200,190', life: 0.9, about: 'A low chop, and red drops fly back into the berserker.' },
  roar: { shape: 'roar', color: '236,212,165', accent: '255,250,232', life: 0.7, about: 'Rough rings of sound push everything back.' },
  leap: { shape: 'leap', color: '110,196,228', accent: '255,154,138', life: 0.6, about: 'A high jump, and the ground breaks where it ends.' },
  recklessBlow: { shape: 'reckless', color: '222,40,50', accent: '255,214,180', life: 0.65, about: 'A red wedge crashes down and cracks the ground.' },
  bloodOath: { shape: 'bloodOath', color: '200,16,40', accent: '255,140,110', life: 0.8, about: 'A sign of blood under the feet, and red fire that stays.' },
  redStorm: { shape: 'storm', color: '205,44,66', accent: '255,186,140', life: 0.85, about: 'A red whirlwind with two axes flashing in it.' },

  // Witch: swamp green, plum and things that bubble
  thornSpit: { shape: 'thorn', color: '122,176,62', accent: '236,206,250', life: 0.4, about: 'A long thorn with a plum tip sticks in the monster.' },
  callToadlings: { shape: 'toads', color: '142,205,84', accent: '244,255,196', life: 0.8, about: 'Mushrooms shoot up in a circle, and toads hop out.' },
  bubblingBrew: { shape: 'brew', color: '172,232,44', accent: '250,255,190', life: 0.9, about: 'A flask flies in a high arc and bursts into green foam.' },
  heavyHex: { shape: 'hex', color: '178,92,214', accent: '255,214,250', life: 1, about: 'A big plum eye opens over the monster and presses it down.' },
  smallAndGreen: { shape: 'smallAndGreen', color: '126,222,78', accent: '240,184,255', life: 0.7, about: 'A green star, a big puff, and there sits a frog.' },
  boilOver: { shape: 'boil', color: '96,214,72', accent: '255,250,150', life: 0.8, about: 'Big bubbles swell up and burst.' },
  swampGround: { shape: 'swampGround', color: '62,154,98', accent: '206,240,130', life: 0.8, about: 'Mud jumps up, and a green pool with reeds stays.' },
  oldCroaker: { shape: 'croak', color: '78,160,124', accent: '214,255,170', life: 0.9, shake: 1, about: 'A giant shadow, then the ground jumps in rings of mud.' },

  // Monk: jade light, silk, stone and dust
  beadStrike: { shape: 'beadStrike', color: '214,168,92', accent: '255,240,200', life: 0.45, about: 'One hard blow, and wooden beads fly around the fist.' },
  risingFist: { shape: 'risingFist', color: '44,196,168', accent: '200,255,236', life: 0.55, about: 'A fist of jade light shoots up from below.' },
  lowSweep: { shape: 'lowSweep', color: '216,176,120', accent: '246,226,180', life: 0.5, about: 'A low circle through the dust.' },
  flyingKick: { shape: 'flyingKick', color: '70,224,150', accent: '242,255,250', life: 0.55, about: 'A long streak of light, foot first.' },
  echoFist: { shape: 'echoFist', color: '122,190,206', accent: '242,255,250', life: 0.6, about: 'One fist, and pale ones run on behind it.' },
  deepBreath: { shape: 'deepBreath', color: '110,250,200', accent: '236,255,246', life: 1, about: 'Strength rises out of the ground.' },
  counterStance: { shape: 'counterStance', color: '18,150,140', accent: '255,226,140', life: 0.6, about: 'Hard air closes around the guard.' },
  mountainBreaker: { shape: 'mountainBreaker', color: '140,148,172', accent: '204,212,222', life: 0.9, shake: 1, about: 'Thick blocks of stone break out of the ground.' },

  // Chanter: sun yellow silk, wine red, golden bells. Fan Wave and Change of Tune take the colour of the chant that goes on
  fanSnap: { shape: 'fanSnap', color: '255,201,60', accent: '216,68,106', life: 0.45, about: 'Two fans snap shut like scissors.' },
  fanWave: { shape: 'fanWave', color: '150,236,150', accent: '255,240,168', life: 0.6, about: 'A gust with silk in it rolls over the road.' },
  changeOfTune: { shape: 'changeOfTune', color: '255,222,120', accent: '200,255,224', life: 0.9, about: 'A new sign rises, and silk in its colour whirls around the Chanter.' },
  encore: { shape: 'encore', color: '255,186,52', accent: '255,240,168', life: 0.8, about: 'A golden ring turns around a friend, like a wheel that starts again.' },
  flyingFans: { shape: 'flyingFans', color: '240,98,120', accent: '255,201,60', life: 0.75, about: 'Two spinning fans fly out and come back, with trails of silk.' },
  bellOfEchoes: { shape: 'bellOfEchoes', color: '232,164,40', accent: '255,246,200', life: 0.7, about: 'A golden bell hangs in the air, and rings of sound run out of it.' },
  secondVoice: { shape: 'secondVoice', color: '224,140,214', accent: '251,232,255', life: 0.9, about: 'Two waves of song, one strong and one pale.' },
  danceOfSilk: { shape: 'danceOfSilk', color: '255,138,88', accent: '255,201,60', life: 1.1, shake: 0.7, once: true, about: 'A whirl of yellow and red cloth with two fans flying in it.' },
};
