/* Coilbound — game data: enemies, bosses, weapons, boons and pixel icons. */
(function () {
  'use strict';

  const VARIANTS = [
    // ------------------------------------------------------------------ base
    {
      id: 'mite', name: 'Moss Mite', kind: 'bug', tier: 0, unlockWave: 1,
      hp: 16, speed: 2.45, dmg: 8, bulk: 0.30, growth: 1, behavior: 'skitter',
      pal: { main: '#c9dd5c', dark: '#6d7d24', light: '#f2ffab', eye: '#0b1712' },
      desc: 'A skittering snack. Easy to swallow whole.'
    },
    {
      id: 'viper', name: 'Grass Viper', kind: 'snake', tier: 0, unlockWave: 1,
      hp: 30, speed: 2.05, dmg: 13, bulk: 0.60, growth: 1, behavior: 'chase',
      pal: { main: '#4fd6a0', dark: '#1b745c', light: '#c5ffe7', eye: '#ffe45c' },
      desc: 'A persistent slitherer. Quick, but still bite-sized.'
    },
    {
      id: 'skink', name: 'Dust Skink', kind: 'lizard', tier: 0, unlockWave: 1,
      hp: 24, speed: 2.85, dmg: 11, bulk: 0.42, growth: 1, behavior: 'zigzag',
      pal: { main: '#f2a14a', dark: '#8e4f22', light: '#ffe0ad', eye: '#1a1208' },
      desc: 'Darts in weaving arcs. Fast, frail and tasty.'
    },
    // ------------------------------------------------------- unlock wave 5..100
    {
      id: 'spore_beetle', name: 'Spore Beetle', kind: 'bug', tier: 1, unlockWave: 5,
      hp: 40, speed: 1.85, dmg: 13, bulk: 0.80, growth: 2, behavior: 'spitter', spread: 1, shotSpeed: 4.7,
      pal: { main: '#b07cff', dark: '#52318f', light: '#ead9ff', eye: '#fff06a' },
      desc: 'Keeps its distance and lobs acid spores at you.'
    },
    {
      id: 'sickle_adder', name: 'Sickle Adder', kind: 'snake', tier: 2, unlockWave: 10,
      hp: 54, speed: 3.05, dmg: 15, bulk: 0.72, growth: 2, behavior: 'dash',
      pal: { main: '#ff5f6d', dark: '#8a2338', light: '#ffc2c8', eye: '#fff3a6' },
      desc: 'Winds up, then lunges across the arena with a venomous bite.'
    },
    {
      id: 'frilled_darter', name: 'Frilled Darter', kind: 'lizard', tier: 3, unlockWave: 15,
      hp: 48, speed: 2.95, dmg: 13, bulk: 0.55, growth: 2, behavior: 'dash', dashTime: 0.38, windTime: 0.42, cycle: 1.85,
      pal: { main: '#45d8f2', dark: '#1a708c', light: '#c6f7ff', eye: '#0a1520' },
      desc: 'Flashes its frill before a snappy, short-range pounce.'
    },
    {
      id: 'bloatfly', name: 'Blighted Bloatfly', kind: 'bug', tier: 4, unlockWave: 20,
      hp: 46, speed: 2.25, dmg: 15, bulk: 0.62, growth: 2, behavior: 'bomber', cycle: 2.4,
      pal: { main: '#a7e34a', dark: '#4c761a', light: '#edffb5', eye: '#ff5d6c' },
      desc: 'Leaves caustic pools as it flies and bursts into acid on death.'
    },
    {
      id: 'coil_python', name: 'Coil Python', kind: 'snake', tier: 5, unlockWave: 25,
      hp: 110, speed: 1.5, dmg: 20, bulk: 1.12, growth: 3, behavior: 'tank',
      pal: { main: '#9bb35c', dark: '#4a5927', light: '#e4efba', eye: '#ffe45c' },
      desc: 'A thick constrictor. Bigger than you for a long while — shoot it.'
    },
    {
      id: 'razor_wasp', name: 'Razor Wasp', kind: 'bug', tier: 6, unlockWave: 30,
      hp: 66, speed: 3.25, dmg: 15, bulk: 0.50, growth: 2, behavior: 'dash', windTime: 0.32, dashTime: 0.34, cycle: 1.45, dashMult: 3.9,
      pal: { main: '#ffd23f', dark: '#836012', light: '#fff3b0', eye: '#241a05' },
      desc: 'A blur of yellow murder. Stings in rapid, repeated dives.'
    },
    {
      id: 'frilled_ripper', name: 'Frilled Ripper', kind: 'lizard', tier: 7, unlockWave: 35,
      hp: 100, speed: 2.55, dmg: 20, bulk: 0.95, growth: 3, behavior: 'charger', windTime: 0.72, dashTime: 0.72, cycle: 2.5,
      pal: { main: '#ff7847', dark: '#883220', light: '#ffcbb3', eye: '#fff2a8' },
      desc: 'Marks a lane, then bulldozes straight through it.'
    },
    {
      id: 'widow_spider', name: 'Webspinner Widow', kind: 'bug', tier: 8, unlockWave: 40,
      hp: 90, speed: 2.35, dmg: 17, bulk: 0.9, growth: 3, behavior: 'spitter', spread: 3, shotSpeed: 4.2, cycle: 2.0,
      pal: { main: '#a05cff', dark: '#3b1d76', light: '#e3d0ff', eye: '#ff6b8a' },
      desc: 'Fires fans of sticky orbs to fence you in.'
    },
    {
      id: 'basilisk', name: 'Thicket Basilisk', kind: 'lizard', tier: 9, unlockWave: 45,
      hp: 140, speed: 1.85, dmg: 22, bulk: 1.25, growth: 3, behavior: 'burst', cycle: 2.7, ringCount: 8, shotSpeed: 4.1,
      pal: { main: '#2ee08a', dark: '#0e6447', light: '#b8ffdf', eye: '#fff06a' },
      desc: 'Radiates rings of venom orbs. Its bulk demands firepower.'
    },
    {
      id: 'king_cobra', name: 'King Cobra', kind: 'snake', tier: 10, unlockWave: 50,
      hp: 132, speed: 2.65, dmg: 20, bulk: 1.0, growth: 3, behavior: 'spitter', spread: 5, shotSpeed: 5.0, cycle: 2.15,
      pal: { main: '#ffc94a', dark: '#805312', light: '#fff0b8', eye: '#ff5d6c' },
      desc: 'Spits five-way venom volleys. Hood up. Weapons out.'
    },
    {
      id: 'emerald_mantis', name: 'Emerald Mantis', kind: 'bug', tier: 11, unlockWave: 55,
      hp: 122, speed: 3.15, dmg: 22, bulk: 1.0, growth: 3, behavior: 'dash', windTime: 0.46, dashTime: 0.5, cycle: 1.8, dashMult: 3.6,
      pal: { main: '#5cf2b6', dark: '#147259', light: '#d0fff0', eye: '#ffef7a' },
      desc: 'A leaping ambush predator with scythes for arms.'
    },
    {
      id: 'komodo_brute', name: 'Komodo Brute', kind: 'lizard', tier: 12, unlockWave: 60,
      hp: 210, speed: 1.65, dmg: 26, bulk: 1.35, growth: 4, behavior: 'charger', windTime: 0.82, dashTime: 0.85, cycle: 2.9, dashMult: 3.8,
      pal: { main: '#d76a4a', dark: '#742d22', light: '#ffbfa8', eye: '#ffe45c' },
      desc: 'A freight train with claws. Long charge lanes, heavy hits.'
    },
    {
      id: 'sidewinder', name: 'Dune Sidewinder', kind: 'snake', tier: 13, unlockWave: 65,
      hp: 128, speed: 3.35, dmg: 18, bulk: 0.78, growth: 3, behavior: 'zigzag', zigAmp: 1.15, zigFreq: 6.5,
      pal: { main: '#e6c16e', dark: '#79602b', light: '#fff1c9', eye: '#ff6b4a' },
      desc: 'A blisteringly fast serpent that carves wide S-curves.'
    },
    {
      id: 'brood_beetle', name: 'Brood Beetle', kind: 'bug', tier: 14, unlockWave: 70,
      hp: 185, speed: 1.65, dmg: 20, bulk: 1.2, growth: 4, behavior: 'spawner', cycle: 4.6, summons: 2,
      pal: { main: '#7f8cff', dark: '#2d3896', light: '#d6dbff', eye: '#ffe45c' },
      desc: 'Hatches fresh mites during battle. Kill it fast.'
    },
    {
      id: 'gila_warden', name: 'Gila Warden', kind: 'lizard', tier: 15, unlockWave: 75,
      hp: 250, speed: 1.75, dmg: 26, bulk: 1.45, growth: 4, behavior: 'charger', windTime: 0.9, dashTime: 0.95, cycle: 3.1, dashMult: 3.6,
      pal: { main: '#ff9a3c', dark: '#3a2c53', light: '#ffd8a3', eye: '#ff5d6c' },
      desc: 'Armoured, slow and relentless. Its charge lane is a death sentence.'
    },
    {
      id: 'anaconda', name: 'Mire Anaconda', kind: 'snake', tier: 16, unlockWave: 80,
      hp: 280, speed: 1.55, dmg: 30, bulk: 1.65, growth: 5, behavior: 'tank',
      pal: { main: '#6fae57', dark: '#2c582b', light: '#cbe9ae', eye: '#ffd23f' },
      desc: 'A colossal swamp serpent. Far too big to swallow alive.'
    },
    {
      id: 'stag_bomber', name: 'Stag Bomber', kind: 'bug', tier: 17, unlockWave: 85,
      hp: 210, speed: 2.55, dmg: 24, bulk: 1.1, growth: 4, behavior: 'bomber', cycle: 1.7, drops: 2,
      pal: { main: '#e0603c', dark: '#60271d', light: '#ffc5ad', eye: '#ffe45c' },
      desc: 'Staggers around sowing clusters of acid mines. Keep clear of the pop.'
    },
    {
      id: 'monitor_tyrant', name: 'Monitor Tyrant', kind: 'lizard', tier: 18, unlockWave: 90,
      hp: 330, speed: 2.0, dmg: 30, bulk: 1.75, growth: 5, behavior: 'charger', windTime: 0.75, dashTime: 1.05, cycle: 2.6, dashMult: 4.1,
      pal: { main: '#6fd6c8', dark: '#285759', light: '#cbfff7', eye: '#ffb347' },
      desc: 'An apex monitor. Fast charges, savage damage, endless hunger.'
    },
    {
      id: 'hydra_serpent', name: 'Hydra Serpent', kind: 'snake', tier: 19, unlockWave: 95,
      hp: 400, speed: 2.0, dmg: 28, bulk: 1.8, growth: 5, behavior: 'hydra', cycle: 2.4, spread: 3, shotSpeed: 4.8, regen: 0.012,
      pal: { main: '#f05ad1', dark: '#671c74', light: '#ffc2f4', eye: '#fff06a' },
      desc: 'Regenerates constantly and spits three-way venom. Burn it down.'
    },
    {
      id: 'chrysalis_queen', name: 'Chrysalis Queen', kind: 'bug', tier: 20, unlockWave: 100,
      hp: 520, speed: 2.0, dmg: 32, bulk: 2.0, growth: 6, behavior: 'queen', cycle: 2.5, summons: 2, summonCycle: 6.5,
      pal: { main: '#ff7c9c', dark: '#822c46', light: '#ffd6e1', eye: '#fff06a' },
      desc: 'The final brood-mother: rings of venom, winged broods and fury.'
    }
  ];

  const BOSSES = [
    {
      id: 'boss_grub', name: 'Gore-Horn Grub', title: 'THE DEVOURER', kind: 'bug', at: 25,
      hp: 1000, speed: 1.55, dmg: 26, bulk: 1.72, growth: 12, behavior: 'boss_grub',
      pal: { main: '#ffb347', dark: '#763f0e', light: '#ffe2a8', eye: '#ff4d5e' },
      desc: 'A gluttonous grub that fires rings of bile and hatches mites when cornered.'
    },
    {
      id: 'boss_basilisk', name: 'Basilisk Regent', title: 'THE PETRIFIER', kind: 'lizard', at: 50,
      hp: 2900, speed: 1.85, dmg: 30, bulk: 1.95, growth: 15, behavior: 'boss_basilisk',
      pal: { main: '#36f0a0', dark: '#0a5840', light: '#c4ffe8', eye: '#ffe45c' },
      desc: 'Royal venom volleys, thunderous charges and an emerald crown of frills.'
    },
    {
      id: 'boss_naga', name: 'World-Coil Naga', title: 'THE ENDLESS COIL', kind: 'snake', at: 75,
      hp: 5600, speed: 2.05, dmg: 34, bulk: 2.15, growth: 18, behavior: 'boss_naga',
      pal: { main: '#b06cff', dark: '#421487', light: '#ead6ff', eye: '#5cf2b6' },
      desc: 'A cosmic serpent that orbits you, spits star-rings and calls lesser snakes.'
    },
    {
      id: 'boss_empress', name: 'Chrysalis Empress', title: 'THE BROOD MOTHER', kind: 'bug', at: 100,
      hp: 11000, speed: 2.15, dmg: 38, bulk: 2.35, growth: 24, behavior: 'boss_empress',
      pal: { main: '#ffcf4a', dark: '#7e2349', light: '#fff1b8', eye: '#ff5d8a' },
      desc: 'The apex brood-mother. Blinks through space, weaves spiral venom and births her children.'
    }
  ];

  const WEAPONS = [
    {
      id: 'fang', name: 'Fang Cannon', short: 'FANGS', icon: 'fang', accent: '#ffe066',
      blurb: 'Auto-aimed piercing bolts.',
      desc: [
        'Fires a bone fang at the nearest foe. Pierces one enemy.',
        'Fires two fangs in a tight fan. Faster reload.',
        'Fangs hit harder and pierce two enemies.',
        'A three-fang storm that pierces three enemies.'
      ],
      levels: [
        { dmg: 15, cd: 0.70, shots: 1, pierce: 1, speed: 11.5, range: 9.5 },
        { dmg: 21, cd: 0.60, shots: 2, pierce: 1, speed: 12.0, range: 10.5 },
        { dmg: 29, cd: 0.50, shots: 2, pierce: 2, speed: 13.0, range: 11.5 },
        { dmg: 40, cd: 0.40, shots: 3, pierce: 3, speed: 14.0, range: 12.5 }
      ]
    },
    {
      id: 'spit', name: 'Venom Spitter', short: 'SPITTER', icon: 'flask', accent: '#9dff4f',
      blurb: 'Lobbed acid that pools.',
      desc: [
        'Lobs a venom glob at the nearest foe. Leaves a caustic puddle.',
        'Bigger splash, stronger venom, faster lobs.',
        'Hurls two globs per volley. Puddles linger longer.',
        'Twin massive globs and a searing, long-lived acid pool.'
      ],
      levels: [
        { dmg: 22, cd: 1.70, shots: 1, radius: 1.55, poolDps: 10, poolDur: 2.2, speed: 7.5 },
        { dmg: 30, cd: 1.50, shots: 1, radius: 1.85, poolDps: 15, poolDur: 2.8, speed: 8.0 },
        { dmg: 38, cd: 1.35, shots: 2, radius: 2.1, poolDps: 21, poolDur: 3.4, speed: 8.5 },
        { dmg: 50, cd: 1.15, shots: 2, radius: 2.5, poolDps: 29, poolDur: 4.2, speed: 9.0 }
      ]
    },
    {
      id: 'saw', name: 'Buzzsaw Halo', short: 'HALO', icon: 'saw', accent: '#ff9f43',
      blurb: 'Orbiting blades shred nearby foes.',
      desc: [
        'A spinning buzzsaw orbits your head, shredding anything close.',
        'Faster spin, wider orbit and a second blade.',
        'Serrated edge cuts harder and bites more often.',
        'Three heavy blades carve a wide, deadly halo.'
      ],
      levels: [
        { dmg: 12, cd: 0.50, radius: 1.75, blades: 1, rot: 3.4 },
        { dmg: 17, cd: 0.45, radius: 1.95, blades: 2, rot: 4.1 },
        { dmg: 23, cd: 0.39, radius: 2.2, blades: 2, rot: 4.8 },
        { dmg: 32, cd: 0.32, radius: 2.5, blades: 3, rot: 5.6 }
      ]
    },
    {
      id: 'mine', name: 'Molt Mines', short: 'MINES', icon: 'mine', accent: '#ff5f7e',
      blurb: 'Explosive eggs dropped from your tail.',
      desc: [
        'Drops exploding eggs from your tail. Foes that touch them detonate.',
        'Bigger blasts, more mines on the field and a faster drop.',
        'Drops two mines per cycle with a wider blast.',
        'Rapid, devastating egg mines with a huge blast radius.'
      ],
      levels: [
        { dmg: 38, cd: 1.45, radius: 1.65, drops: 1, max: 5 },
        { dmg: 52, cd: 1.25, radius: 1.85, drops: 1, max: 6 },
        { dmg: 68, cd: 1.05, radius: 2.05, drops: 2, max: 8 },
        { dmg: 90, cd: 0.85, radius: 2.45, drops: 2, max: 10 }
      ]
    },
    {
      id: 'arc', name: 'Arc Coil', short: 'ARC', icon: 'bolt', accent: '#5cd6ff',
      blurb: 'Chain lightning between enemies.',
      desc: [
        'Zaps the nearest foe, then leaps to a second target.',
        'Stronger shock, longer reach and one more chain.',
        'Fast-recharging arcs chain through four foes.',
        'A storm coil: six-chain lightning with rapid fire.'
      ],
      levels: [
        { dmg: 24, cd: 1.50, chains: 2, range: 6.5, jump: 3.6 },
        { dmg: 33, cd: 1.35, chains: 3, range: 7.5, jump: 3.8 },
        { dmg: 44, cd: 1.20, chains: 4, range: 8.5, jump: 4.0 },
        { dmg: 58, cd: 1.00, chains: 6, range: 10.0, jump: 4.2 }
      ]
    },
    {
      id: 'lance', name: 'Sun Lance', short: 'LANCE', icon: 'lance', accent: '#ff8a5c',
      blurb: 'Piercing beam in your heading.',
      desc: [
        'Fires a piercing sunbeam in the direction you slither.',
        'Longer, wider, harder-hitting beam.',
        'Faster recharge and a scorching wide ray.',
        'Twin beams scorch both ahead of and behind you.'
      ],
      levels: [
        { dmg: 32, cd: 1.50, range: 9.0, width: 0.56, beams: 1 },
        { dmg: 45, cd: 1.35, range: 11.0, width: 0.66, beams: 1 },
        { dmg: 60, cd: 1.18, range: 13.0, width: 0.78, beams: 1 },
        { dmg: 80, cd: 0.95, range: 16.0, width: 0.92, beams: 2 }
      ]
    }
  ];

  const BOONS = [
    {
      id: 'vitality', name: 'Iron Hide', icon: 'heart', accent: '#ff6b7a', tag: 'BOON',
      desc: 'Your scales thicken. +20 max HP and heal 25 HP.'
    },
    {
      id: 'whetstone', name: 'Whetstone', icon: 'whetstone', accent: '#d7e3dc', tag: 'BOON',
      desc: 'Every weapon deals +15% damage, forever.'
    },
    {
      id: 'gluttony', name: 'Bottomless Gullet', icon: 'gluttony', accent: '#ffb347', tag: 'BOON',
      desc: 'Every enemy defeated grants +1 bonus growth.'
    },
    {
      id: 'harvest', name: 'Orchard Pact', icon: 'harvest', accent: '#ff5d6c', tag: 'BOON',
      desc: 'Apples heal +10 more HP and appear more often.'
    },
    {
      id: 'momentum', name: 'Quickening', icon: 'swift', accent: '#8fe35c', tag: 'BOON',
      desc: 'Your slither speed increases by 6%. Stacks.'
    }
  ];

  // 12x12 pixel icons. Each icon has its own palette so the SVG is self-contained.
  const ICONS = {
    fang: {
      colors: { a: '#ffe066', b: '#fff8dc', c: '#9a6418' },
      rows: [
        '............',
        '.aaa....aaa.',
        'aAAa....aAAa',
        'aAAa....aAAa',
        '.AAa....AAa.',
        '.AAa....AAa.',
        '..Aa....Aa..',
        '..aA....aA..',
        '..a......a..',
        '............',
        '............',
        '............'
      ]
    },
    flask: {
      colors: { a: '#d3ff7a', b: '#9dff4f', c: '#3d7a24', w: '#e9ffe0', o: '#d8efe2' },
      rows: [
        '....oooo....',
        '....owwo....',
        '....o..o....',
        '....o..o....',
        '...oo..oo...',
        '..obbbbbbo..',
        '.obabbbbbbo.',
        '.obaaabbbbo.',
        '.obaaaabcco.',
        '..obbbbcco..',
        '...occcco...',
        '............'
      ]
    },
    saw: {
      colors: { a: '#ffb85c', b: '#fff0cf', c: '#9c5b16', w: '#fff8e8' },
      rows: [
        '....aa.a....',
        '.a..aaaa..a.',
        '..aabbbbaa..',
        '..abwwwwba..',
        'aabbwccwbbaa',
        'aaabwccwbaaa',
        '.aabwwwwbaa.',
        '..abwwwwba..',
        '..aabbbbaa..',
        '.a..aaaa..a.',
        '....aa.a....',
        '............'
      ]
    },
    mine: {
      colors: { a: '#ff5f7e', b: '#ffb3c2', c: '#8e2239', y: '#ffe066', w: '#fff6d8' },
      rows: [
        '.........y..',
        '........ywy.',
        '....aa...y..',
        '..aabbaa....',
        '.aabbbbaa...',
        '.aabbbbbaa..',
        'aaabbbbccaa.',
        'aaabbccccaa.',
        'aaabcccccaa.',
        '.aacccccaa..',
        '..aaccaaa...',
        '....aaaa....'
      ]
    },
    bolt: {
      colors: { a: '#5cd6ff', b: '#e8fbff', c: '#1d7eac' },
      rows: [
        '......aaaa..',
        '.....abba...',
        '....abba....',
        '...abba.....',
        '..abbaaaa...',
        '.abbbbbba...',
        '..aaaabba...',
        '.....abba...',
        '....abba....',
        '...abba.....',
        '..abba......',
        '..aa........'
      ]
    },
    lance: {
      colors: { a: '#ff8a5c', b: '#fff1c9', c: '#a8391c', y: '#ffe066' },
      rows: [
        '...........y',
        '..........y.',
        '.........bb.',
        '........bbb.',
        '.......bbb..',
        '......bbb...',
        '.....bbb....',
        '....bbb.....',
        '...bbb......',
        '..cbb.......',
        '.cc.........',
        'c...........'
      ]
    },
    apple: {
      colors: { a: '#ff5d6c', b: '#ffb3bd', c: '#9c2237', g: '#8fe35c', d: '#4a7a2e' },
      rows: [
        '.....dd.....',
        '....d.gg....',
        '...aadggaa..',
        '..aabbaaaaa.',
        '.aabbaaaaaaa',
        '.aabaaaaacaa',
        '.aaaaaaaaaca',
        '.aaaaaaaaaca',
        '.aaaaaaaaaca',
        '..aaaaaacaa.',
        '...aaaaaa...',
        '....aaaa....'
      ]
    },
    heart: {
      colors: { a: '#ff6b7a', b: '#ffc2ca', c: '#9c2237' },
      rows: [
        '............',
        '..aaa..aaa..',
        '.aabbaaabba.',
        'aabbbaaabbaa',
        'aabbaaaaabba',
        'aaaaaaaaaaaa',
        '.aaaaaaaaaa.',
        '..aaaaaaaa..',
        '...aaaaaa...',
        '....aaaa....',
        '.....aa.....',
        '............'
      ]
    },
    whetstone: {
      colors: { a: '#d7e3dc', b: '#ffffff', c: '#70857b', y: '#ffe066' },
      rows: [
        '..........y.',
        '.........yy.',
        '........yy..',
        '....bbbbb...',
        '...bbbbbba..',
        '..abbbbba...',
        '..abbbba....',
        '.aabbba.....',
        '.aabba......',
        '.aaba.......',
        '.caa........',
        '..c.........'
      ]
    },
    gluttony: {
      colors: { a: '#ffb347', b: '#fff0cd', c: '#8f4e12', r: '#ff5d6c' },
      rows: [
        '............',
        '.aaaaaaaaaa.',
        'aabbbbbbbbaa',
        'abbbbbbbbbba',
        'abbbbbbbbbba',
        'aaccccccccaa',
        'aabbbbbbbbaa',
        '.aabbbbbbaa.',
        '.aabbbbbbaa.',
        '..aabbbbaa..',
        '...aabbaa...',
        '....aaaa....'
      ]
    },
    harvest: {
      colors: { a: '#ff5d6c', b: '#ffb3bd', c: '#9c2237', g: '#8fe35c', y: '#ffe066' },
      rows: [
        '.....gg.....',
        '....g.gg....',
        '..aaag.aaa..',
        '.aabbaaaayy.',
        '.aabaaaaayyy',
        '.aaaaacaayy.',
        '.aaaaacaa.y.',
        '.aaaaaca....',
        '.aaaaaca....',
        '..aaaaaa....',
        '...aaaa.....',
        '....aa......'
      ]
    },
    swift: {
      colors: { a: '#8fe35c', b: '#e8ffd0', c: '#3d7a24', y: '#ffe066' },
      rows: [
        '............',
        '..aaa.......',
        '.aabbaa.....',
        'abbbbbaaa...',
        'abbbbbbbaa..',
        '.aabbbbbbaa.',
        '..aaabbbbba.',
        '....aabbbba.',
        '...aabbbba..',
        '..aabbbba...',
        '.aabbaa.....',
        '..aaa.......'
      ]
    },
    crown: {
      colors: { a: '#ffcf4a', b: '#fff3b0', c: '#9a5b16', r: '#ff5d6c', t: '#5cf2b6' },
      rows: [
        '............',
        '..a..bb..a..',
        '.aaa.aa.aaa.',
        '.aba.aa.aba.',
        '.aaaaaaaaaa.',
        'aabaaaaaaaba',
        'aaaaararaaaa',
        'aaaaatataaaa',
        'aaaaaaaaaaaa',
        'acccccccccc.',
        '............',
        '............'
      ]
    },
    skull: {
      colors: { a: '#e9f5de', b: '#ffffff', c: '#536b5d', k: '#0b1712' },
      rows: [
        '...aaaaaa...',
        '..aabbbbaa..',
        '.aabbbbbbaa.',
        '.abbbbbbbba.',
        '.aakkaakkaa.',
        '.aakkaakkaa.',
        '.aabbbbbbaa.',
        '..aabkkbaa..',
        '..aabkkbaa..',
        '...aabbaa...',
        '...aaaaaa...',
        '....a..a....'
      ]
    },
    pause: {
      colors: { a: '#e9f5de' },
      rows: [
        '............',
        '..aaa..aaa..',
        '..aaa..aaa..',
        '..aaa..aaa..',
        '..aaa..aaa..',
        '..aaa..aaa..',
        '..aaa..aaa..',
        '..aaa..aaa..',
        '..aaa..aaa..',
        '..aaa..aaa..',
        '............',
        '............'
      ]
    },
    sound: {
      colors: { a: '#e9f5de', b: '#8fe35c' },
      rows: [
        '............',
        '.....a......',
        '....aa..b...',
        '...aaa...b..',
        '.aaaaa.b..b.',
        '.aaaaa.b..b.',
        '.aaaaa.b..b.',
        '...aaa...b..',
        '....aa..b...',
        '.....a......',
        '............',
        '............'
      ]
    },
    mute: {
      colors: { a: '#8ba896', r: '#ff5d6c' },
      rows: [
        '............',
        '.....a......',
        '....aa......',
        '...aaa.r...r',
        '.aaaaa..r.r.',
        '.aaaaa...r..',
        '.aaaaa..r.r.',
        '...aaa.r...r',
        '....aa......',
        '.....a......',
        '............',
        '............'
      ]
    },
    wave: {
      colors: { a: '#5cd6ff', b: '#e8fbff', c: '#1d7eac' },
      rows: [
        '............',
        '.a...aa...a.',
        '.aa..aa..aa.',
        '..aa.aa.aa..',
        '..aaaaaaaa..',
        '...aabbaa...',
        '...aabbaa...',
        '..aaaaaaaa..',
        '..aa.aa.aa..',
        '.aa..aa..aa.',
        '.a...aa...a.',
        '............'
      ]
    }
  };

  const KIND_LABEL = { snake: 'SNAKE', bug: 'BUG', lizard: 'LIZARD' };
  const START_LENGTH = 6;
  const GROWTH_FACTOR = 1.25;

  const DATA = {
    VARIANTS,
    BOSSES,
    WEAPONS,
    BOONS,
    ICONS,
    KIND_LABEL,
    START_LENGTH,
    GROWTH_FACTOR,
    variantById: (id) => VARIANTS.find(v => v.id === id) || null,
    unlockedVariants(wave) {
      return VARIANTS.filter(v => v.unlockWave <= wave);
    },
    newestVariant(wave) {
      if (wave > 100 || wave % 5 !== 0 || wave < 5) return null;
      const tier = wave / 5;
      return VARIANTS.find(v => v.tier === tier) || null;
    },
    nextVariant(wave) {
      let best = null;
      for (const v of VARIANTS) {
        if (v.unlockWave > wave && (!best || v.unlockWave < best.unlockWave)) best = v;
      }
      return best;
    },
    bossForWave(wave) {
      if (wave % 25 !== 0) return null;
      const idx = (Math.floor(wave / 25) - 1) % BOSSES.length;
      const cycles = Math.floor((wave - 1) / 100);
      const b = BOSSES[idx];
      return {
        ...b,
        echo: cycles > 0,
        cycles,
        displayName: cycles > 0 ? `Echo of ${b.name}` : b.name,
        hp: Math.round(b.hp * Math.pow(1.62, cycles)),
        dmg: b.dmg * (1 + 0.25 * cycles)
      };
    },
    nextBossWave(wave) {
      return Math.floor(wave / 25) * 25 + 25;
    },
    pixelIcon(name, extraClass = '') {
      const def = ICONS[name] || ICONS.fang;
      let rects = '';
      for (let y = 0; y < def.rows.length; y++) {
        const row = def.rows[y];
        for (let x = 0; x < row.length; x++) {
          const ch = row[x];
          if (ch === '.') continue;
          const fill = def.colors[ch] || '#ffffff';
          rects += `<rect x="${x}" y="${y}" width="1.08" height="1.08" fill="${fill}"/>`;
        }
      }
      return `<svg class="pix-icon ${extraClass}" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${rects}</svg>`;
    }
  };

  window.CB_DATA = DATA;
})();
