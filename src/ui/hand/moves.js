// The moves of the fighter, rogue, mage, archer, witch and hunter: what the whole body does for each attack and skill, in every outfit.
// The heroes who came later (berserker, monk, chanter) have theirs in their own file.
// pose: far and near arm as [elbow side, hand, turn of what it holds]. stance: body, lean, head [x, y, turn], legs [knee, foot, turn], wind, mood. See body.js.

// ---------- Fighter: near arm the sword, far arm the shield ----------
const fighter = {
  poses: {
    bash: { far: [[23, -18], [32, -20], 0], near: [[-17, -18], [-20, -13], 2.7] }, // the shield first
    fling: { far: [[24, -22], [35, -24], 0], near: [[-17, -18], [-20, -13], 2.7], empty: true },
    slam: { far: [[20, -18], [13, -18], 0.1], near: [[6, -14], [25, -18], 0.78] }, // the sword goes into the ground
    over: { far: [[19, -20], [23, -19], 0.05], near: [[-20, -36], [-17, -45], -1.95] },
    jump: { far: [[20, -22], [25, -24], -0.1], near: [[-20, -36], [-17, -45], -2.1] },
    chop: { far: [[20, -18], [14, -21], 0.1], near: [[6, -12], [24, -15], 0.42] },
    back: { far: [[21, -20], [25, -20], 0], near: [[-20, -20], [-24, -18], 2.95] }, // far back for a wide cut
    thrust: { far: [[18, -18], [11, -21], 0.1], near: [[6, -14], [27, -18], -0.03] },
    brace: { far: [[20, -16], [25, -17], 0], near: [[-18, -18], [-19, -12], -2.5] },
  },
  stance: {
    over: { body: [-2, -1], lean: -0.14, head: [0, 0, 0.04], back: [[-9, -8], [-11, 0], 0], front: [[10, -10], [11, 0], 0], wind: -2, mood: 'shout' },
    jump: { body: [5, -14], lean: 0.08, head: [1, 0, -0.04], back: [[-4, -9], [-10, -4], 0.6], front: [[17, -15], [14, -7], 0.3], wind: -5, mood: 'shout' },
    chop: { body: [10, 4], lean: 0.34, head: [1, 1, -0.2], back: [[0, -6], [-6, 0], 0.2], front: [[22, -10], [22, 0], 0], wind: 6, mood: 'shout' },
    back: { body: [-3, 3], lean: -0.1, head: [1, 1, 0.04], back: [[-13, -7], [-14, 0], 0], front: [[11, -8], [12, 0], 0], wind: -2, mood: 'calm' },
    thrust: { body: [13, 4], lean: 0.44, head: [2, 2, -0.28], back: [[2, -5], [-8, 0], 0.3], front: [[26, -10], [26, 0], 0], wind: 8, mood: 'shout' },
    brace: { body: [-1, 6], lean: 0.1, head: [0, 1, -0.02], back: [[-13, -6], [-16, 0], 0.1], front: [[13, -8], [14, 0], 0], wind: 3, mood: 'calm' },
  },
  moves: {
    combo: [['ready', 'strike', 'hold'], ['back', 'thrust', 'hold'], ['over', 'chop', 'hold']],
    heavySwing: ['over', 'chop', 'chop', 'hold'], wideSweep: ['back', 'thrust', 'strike', 'hold'], shieldBump: ['brace', 'bash', 'bash', 'bash'], standFirm: ['over', 'brace', 'brace', 'brace'],
    shieldThrow: ['back', 'fling', 'fling', 'fling'], secondWind: ['brace', 'cast', 'cast', 'cast'], lanternBanner: ['over', 'slam', 'slam', 'slam'], groundShaker: ['jump', 'slam', 'slam', 'slam'],
  },
};

// ---------- Rogue: a dagger in each hand, low and quick ----------
const rogue = {
  poses: {
    tuck: { far: [[19, -14], [12, -16], 2.6], near: [[-12, -14], [2, -15], 0.35] }, // the arms cross in front
    cross: { far: [[24, -30], [32, -34], -0.75], near: [[6, -12], [23, -15], 0.5] },
    wide: { far: [[22, -25], [27, -26], -0.12], near: [[-16, -25], [-23, -25], 3.2] },
    turn: { far: [[16, -16], [6, -15], 2.95], near: [[4, -14], [11, -17], 0.05] }, // the other half of a spin
    open: { far: [[23, -29], [30, -33], -0.6], near: [[-17, -31], [-22, -37], -2.45] }, // everything has just left the hands
    leap: { far: [[23, -34], [28, -41], -0.8], near: [[-20, -34], [-24, -42], -2.2] },
    plunge: { far: [[24, -16], [30, -12], 0.75], near: [[6, -12], [21, -9], 0.85] },
    low: { far: [[20, -14], [25, -14], 0.25], near: [[-16, -16], [-20, -12], 2.75] },
  },
  stance: {
    tuck: { body: [-3, 4], lean: 0.12, head: [1, 1, -0.04], back: [[-12, -8], [-12, 0], 0], front: [[10, -9], [8, 0], 0], wind: -2, mood: 'shut' },
    cross: { body: [16, 3], lean: 0.56, head: [3, 2, -0.36], back: [[4, -6], [-5, -2], 0.5], front: [[28, -11], [29, 0], 0], wind: 7, mood: 'shout' },
    wide: { body: [4, -5], lean: 0.06, head: [1, 0, -0.03], back: [[-4, -10], [-6, -3], 0.5], front: [[12, -9], [10, 0], 0], wind: 8, mood: 'shout' },
    turn: { body: [4, -4], lean: -0.06, head: [1, 0, 0.05], back: [[-2, -8], [0, 0], 0], front: [[15, -12], [18, -5], -0.3], wind: -7, mood: 'shut' },
    open: { body: [8, 1], lean: 0.2, head: [2, 1, -0.14], back: [[-2, -6], [-8, 0], 0.2], front: [[20, -10], [20, 0], 0], wind: 6, mood: 'shout' },
    leap: { body: [9, -17], lean: 0.24, head: [2, 0, -0.14], back: [[-3, -8], [-12, -7], 0.8], front: [[20, -17], [15, -8], 0.4], wind: 7, mood: 'shout' },
    plunge: { body: [12, 6], lean: 0.7, head: [3, 2, -0.46], back: [[0, -7], [-9, -1], 0.5], front: [[25, -10], [22, 0], 0], wind: -4, mood: 'shout' },
    low: { body: [-1, 7], lean: 0.26, head: [1, 1, -0.14], back: [[-13, -6], [-14, 0], 0.1], front: [[12, -8], [10, 0], 0], wind: 1, mood: 'calm' },
  },
  moves: {
    combo: [['ready', 'strike', 'hold'], ['tuck', 'cross', 'hold'], ['tuck', 'wide', 'turn']],
    quickCuts: ['ready', 'strike', 'cross', 'hold'], weakSpot: ['low', 'strike', 'strike', 'hold'], smokeCloak: ['tuck', 'low', 'low', 'low'], bladeSpin: ['tuck', 'wide', 'turn', 'wide'],
    fanOfKnives: ['tuck', 'open', 'open', 'open'], flurry: ['strike', 'cross', 'strike', 'cross'], tradePlaces: ['low', 'leap', 'leap', 'plunge'], lightsOut: ['low', 'leap', 'plunge', 'plunge'],
  },
};

// ---------- Mage: the far hand holds the staff, the near hand shapes the magic ----------
const mage = {
  poses: {
    gather: { far: [[18, -20], [23, -22], -1.34], near: [[-10, -14], [7, -19]] }, // both hands together
    swing: { far: [[17, -34], [17, -43], -2.05], near: [[-14, -20], [-12, -13]] }, // the staff behind the hat
    low: { far: [[26, -18], [35, -17], 0.02], near: [[-16, -26], [-22, -31]] },
    offer: { far: [[21, -21], [26, -20], -1.3], near: [[2, -18], [15, -27]] }, // an open hand
    plant: { far: [[22, -22], [28, -23], -1.5], near: [[-17, -26], [-23, -28]] }, // the end of the staff hits the ground
    float: { far: [[24, -31], [31, -36], -1.02], near: [[-18, -30], [-24, -36]] },
  },
  stance: {
    gather: { body: [-2, 3], lean: 0.05, head: [0, 1, 0], back: [[-9, -7], [-9, 0], 0], front: [[9, -8], [7, 0], 0], wind: -2, mood: 'shut' },
    swing: { body: [-4, 1], lean: -0.16, head: [1, 1, 0.06], back: [[-13, -7], [-13, 0], 0], front: [[8, -10], [10, -2], -0.3], wind: -3, mood: 'calm' },
    low: { body: [10, 4], lean: 0.32, head: [1, 1, -0.18], back: [[1, -6], [-6, 0], 0.2], front: [[22, -10], [22, 0], 0], wind: 7, mood: 'shout' },
    offer: { body: [3, 0], lean: 0.1, head: [1, 0, -0.04], back: [[-4, -8], [-8, 0], 0.1], front: [[13, -9], [13, 0], 0], wind: 2, mood: 'calm' },
    plant: { body: [2, 4], lean: 0.12, head: [1, 1, -0.06], back: [[-8, -7], [-10, 0], 0], front: [[14, -8], [14, 0], 0], wind: -5, mood: 'shout' },
    float: { body: [1, -13], lean: -0.1, head: [0, 0, 0.02], back: [[-5, -8], [-9, -3], 0.6], front: [[10, -12], [6, -5], 0.5], wind: -5, mood: 'calm' }, // off the ground
  },
  moves: {
    combo: [['ready', 'strike', 'hold'], ['swing', 'low', 'hold']],
    emberToss: ['swing', 'strike', 'strike', 'hold'], warmGlow: ['gather', 'offer', 'offer', 'offer'], sparkRing: ['swing', 'plant', 'plant', 'plant'], frostNap: ['gather', 'low', 'low', 'hold'],
    iceLantern: ['gather', 'offer', 'strike', 'hold'], lanternCircle: ['gather', 'float', 'float', 'plant'], emberRain: ['swing', 'cast', 'cast', 'low'], fallingStar: ['gather', 'float', 'float', 'strike'],
  },
};

// ---------- Archer: the far hand holds the bow, the near hand pulls. pull: how far ----------
const archer = {
  poses: {
    nock: { far: [[17, -16], [24, -15], 0.7], near: [[-21, -30], [-15, -38]] }, // a new arrow from the quiver
    kneel: { far: [[18, -27], [28, -26], 0.02], near: [[-22, -22], [-3, -26]], pull: 20 }, kneelShot: { far: [[20, -26], [31, -27], 0.04], near: [[-16, -26], [-22, -25]] },
    sky: { far: [[17, -34], [22, -40], -0.85], near: [[-18, -18], [1, -17]], pull: 20 }, skyShot: { far: [[18, -34], [24, -41], -0.8], near: [[-16, -20], [-20, -13]] },
    hop: { far: [[18, -25], [28, -22], 0.22], near: [[-22, -22], [-3, -28]], pull: 20 }, hopShot: { far: [[20, -24], [32, -20], 0.26], near: [[-16, -29], [-22, -32]] },
  },
  stance: {
    nock: { body: [-1, 1], lean: -0.05, head: [0, 0, 0.02], back: [[-7, -8], [-9, 0], 0], front: [[10, -8], [10, 0], 0], wind: 1, mood: 'calm' },
    kneel: { body: [-2, 8], lean: 0.02, head: [0, 1, 0], back: [[-6, -2], [-15, -1], 0.5], front: [[13, -10], [13, 0], 0], wind: 1, mood: 'calm' },
    kneelShot: { body: [-4, 7], lean: -0.06, head: [0, 1, 0.03], back: [[-7, -2], [-16, -1], 0.5], front: [[12, -10], [13, 0], 0], wind: 6, mood: 'shout' },
    sky: { body: [-4, 3], lean: -0.2, head: [0, 1, -0.02], back: [[-13, -7], [-13, 0], 0], front: [[10, -8], [11, 0], 0], wind: 1, mood: 'calm' },
    skyShot: { body: [-5, 2], lean: -0.22, head: [0, 1, -0.02], back: [[-13, -7], [-14, 0], 0], front: [[10, -8], [11, 0], 0], wind: 5, mood: 'shout' },
    hop: { body: [0, -15], lean: 0.04, head: [0, 1, 0.02], back: [[-6, -8], [-12, -6], 0.7], front: [[13, -14], [9, -6], 0.4], wind: -4, mood: 'calm' },
    hopShot: { body: [-3, -13], lean: -0.08, head: [0, 1, 0.04], back: [[-8, -8], [-13, -5], 0.7], front: [[12, -13], [10, -4], 0.2], wind: 5, mood: 'shout' },
  },
  moves: {
    combo: [['ready', 'strike', 'hold'], ['ready', 'strike', 'nock'], ['kneel', 'kneelShot', 'hold']],
    twinArrows: ['ready', 'strike', 'ready', 'strike'], longShot: ['kneel', 'kneelShot', 'kneelShot', 'hold'], pinningShot: ['hop', 'hopShot', 'hopShot', 'kneelShot'], arrowRain: ['sky', 'skyShot', 'skyShot', 'nock'],
    netArrow: ['kneel', 'kneelShot', 'kneelShot', 'nock'], fireflyVolley: ['sky', 'skyShot', 'sky', 'skyShot'], whistlingArrow: ['ready', 'strike', 'strike', 'nock'], moonArrow: ['hop', 'hop', 'hopShot', 'hopShot'],
  },
};

// ---------- Witch: bent, sly and wild. The far hand holds the crook, the near one throws and claws ----------
const witch = {
  poses: {
    wind: { far: [[20, -20], [26, -18], -1.3], near: [[-20, -32], [-22, -41]] }, // ready to throw
    toss: { far: [[17, -18], [22, -16], -1.42], near: [[4, -22], [18, -26]] },
    stir: { far: [[25, -26], [32, -25], 0.16], near: [[-16, -28], [-22, -34]] }, // the lamp goes round low above the ground
    curse: { far: [[20, -19], [25, -17], -1.3], near: [[2, -16], [19, -21]] }, // a claw
    laugh: { far: [[23, -31], [30, -36], -1.02], near: [[-19, -31], [-23, -40]] },
    plant: { far: [[22, -20], [28, -20], -1.45], near: [[-17, -22], [-22, -20]] },
  },
  stance: {
    wind: { body: [-4, 2], lean: -0.1, head: [1, 1, 0.04], back: [[-12, -7], [-13, 0], 0], front: [[9, -10], [11, -2], -0.3], wind: -2, mood: 'calm' },
    toss: { body: [8, 3], lean: 0.32, head: [1, 1, -0.18], back: [[-1, -6], [-7, 0], 0.2], front: [[20, -10], [20, 0], 0], wind: 6, mood: 'shout' },
    stir: { body: [6, 5], lean: 0.32, head: [1, 1, -0.16], back: [[-4, -7], [-8, 0], 0], front: [[17, -9], [17, 0], 0], wind: 3, mood: 'calm' },
    curse: { body: [6, 6], lean: 0.36, head: [2, 1, -0.22], back: [[-6, -6], [-9, 0], 0.1], front: [[17, -9], [15, 0], 0], wind: 2, mood: 'shout' },
    laugh: { body: [-2, -1], lean: -0.2, head: [1, 0, 0.1], back: [[-9, -8], [-9, 0], 0], front: [[9, -8], [10, 0], 0], wind: 5, mood: 'shout' },
    plant: { body: [1, 5], lean: 0.18, head: [1, 1, -0.1], back: [[-9, -6], [-11, 0], 0], front: [[14, -8], [13, 0], 0], wind: -5, mood: 'shout' },
  },
  moves: {
    combo: [['ready', 'strike', 'hold'], ['wind', 'curse', 'hold']],
    thornSpit: ['ready', 'strike', 'strike', 'hold'], callToadlings: ['wind', 'plant', 'plant', 'laugh'], bubblingBrew: ['wind', 'toss', 'toss', 'toss'], heavyHex: ['wind', 'curse', 'curse', 'curse'],
    smallAndGreen: ['wind', 'curse', 'laugh', 'laugh'], boilOver: ['stir', 'laugh', 'laugh', 'laugh'], swampGround: ['wind', 'stir', 'stir', 'plant'], oldCroaker: ['plant', 'laugh', 'laugh', 'laugh'],
  },
};

// ---------- Hunter: the far hand carries the crossbow, the near one throws, sets traps and points ----------
const hunter = {
  poses: {
    fling: { far: [[17, -10], [19, -6], 0.6], near: [[6, -14], [26, -17]] }, // the crossbow hangs low
    wind: { far: [[18, -14], [22, -12], 0.4], near: [[-20, -32], [-21, -42]] },
    kneel: { far: [[19, -22], [24, -23], -0.03], near: [[-10, -17], [4, -20]], pull: 1 }, kneelShot: { far: [[18, -22], [22, -25], -0.14], near: [[-13, -18], [1, -21]] },
    trap: { far: [[17, -20], [15, -25], -0.75], near: [[4, -10], [18, -2]] }, // something is put on the ground
    stomp: { far: [[21, -14], [27, -9], 0.85], near: [[-17, -24], [-22, -27]] }, // the bow is pushed into the ground
  },
  stance: {
    wind: { body: [-4, 1], lean: -0.14, head: [1, 1, 0.06], back: [[-13, -7], [-13, 0], 0], front: [[8, -10], [10, -2], -0.3], wind: -2, mood: 'calm' },
    kneel: { body: [-2, 8], lean: 0.04, head: [0, 1, 0], back: [[-6, -2], [-15, -1], 0.5], front: [[13, -10], [13, 0], 0], wind: 1, mood: 'calm' },
    kneelShot: { body: [-7, 8], lean: -0.12, head: [0, 1, 0.07], back: [[-10, -2], [-18, -1], 0.5], front: [[10, -10], [12, 0], -0.1], wind: 5, mood: 'shout' },
    trap: { body: [4, 9], lean: 0.44, head: [2, 1, -0.24], back: [[-8, -4], [-14, -1], 0.4], front: [[15, -9], [13, 0], 0], wind: 1, mood: 'calm' },
    stomp: { body: [4, 6], lean: 0.24, head: [1, 1, -0.12], back: [[-8, -6], [-11, 0], 0.1], front: [[17, -9], [17, 0], 0], wind: -4, mood: 'shout' },
  },
  moves: {
    combo: [['ready', 'strike', 'hold'], ['kneel', 'kneelShot', 'hold']],
    heavyBolt: ['kneel', 'kneelShot', 'kneelShot', 'hold'], barbedBolts: ['ready', 'strike', 'strike', 'hold'], frostTrap: ['wind', 'trap', 'trap', 'trap'], powderFlask: ['wind', 'fling', 'fling', 'fling'],
    netSnare: ['wind', 'fling', 'fling', 'fling'], getThemBurr: ['cast', 'fling', 'fling', 'fling'], goodBadger: ['cast', 'trap', 'trap', 'trap'], winterGround: ['wind', 'stomp', 'stomp', 'stomp'],
  },
};

export const OWN = { fighter, rogue, mage, archer, witch, hunter };
