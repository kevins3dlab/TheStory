// How each skill looks. The drawing for each shape is in ui/effects.js, the small icon in ui/skill-icons.js.
// color, accent: red, green, blue. life: seconds the effect stays. shake: only for the biggest skills.
export const SKILL_VISUALS = {
  // Fighter: steel and gold, close to the ground
  heavySwing: { shape: 'chop', color: '255,222,140', accent: '255,255,240', life: 0.45, about: 'A tall blade arc from above.' },
  shieldBump: { shape: 'shield', color: '110,170,240', accent: '225,240,255', life: 0.5, about: 'A blue shield jumps forward, stars fly.' },
  standFirm: { shape: 'bulwark', color: '150,205,240', accent: '240,250,255', life: 0.6, about: 'Steel plates close around the fighter and stay.' },
  wideSweep: { shape: 'sweep', color: '255,176,46', accent: '255,236,170', life: 0.5, about: 'A low, wide golden arc.' },
  secondWind: { shape: 'wind', color: '130,240,170', accent: '230,255,235', life: 1, about: 'Green ribbons of wind curl upwards.' },
  groundShaker: { shape: 'quake', color: '240,130,60', accent: '150,110,80', life: 0.8, shake: 1, about: 'The ground cracks open and rocks jump.' },

  // Mage: fire, light, lightning, ice and stars
  emberToss: { shape: 'ember', color: '255,120,40', accent: '255,225,130', life: 0.5, about: 'A fireball with a tail bursts into flames.' },
  warmGlow: { shape: 'glow', color: '255,205,110', accent: '255,250,225', life: 1, about: 'Warm lights float over to a friend.' },
  sparkRing: { shape: 'sparks', color: '90,220,255', accent: '235,255,255', life: 0.5, about: 'A jagged ring of cyan lightning.' },
  lanternCircle: { shape: 'lanterns', color: '255,160,60', accent: '255,235,170', life: 1.3, about: 'Paper lanterns rise around the squad.' },
  frostNap: { shape: 'frost', color: '160,215,255', accent: '245,252,255', life: 1.1, about: 'Ice crystals grow under a big snowflake.' },
  fallingStar: { shape: 'star', color: '180,130,255', accent: '255,235,150', life: 0.8, shake: 1, about: 'A star falls from the sky with a violet tail.' },

  // Archer: one look for each kind of arrow
  twinArrows: { shape: 'twin', color: '130,235,120', accent: '235,255,225', life: 0.35, about: 'Two green streaks, one above the other.' },
  longShot: { shape: 'lance', color: '255,244,214', accent: '255,255,255', life: 0.45, about: 'One very long white line that goes right through.' },
  arrowRain: { shape: 'rain', color: '80,225,185', accent: '220,255,245', life: 0.8, about: 'Teal arrows go up, then fall on the whole group.' },
  pinningShot: { shape: 'pin', color: '240,95,85', accent: '225,190,140', life: 1.3, about: 'A red arrow ties the monster down with ropes.' },
  fireflyVolley: { shape: 'fireflies', color: '205,255,70', accent: '250,255,215', life: 0.45, about: 'Five lime lights dance through the air.' },
  moonArrow: { shape: 'moon', color: '165,190,255', accent: '245,248,255', life: 0.9, shake: 0.6, about: 'A flying crescent moon.' },
};
