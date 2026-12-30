/* Static game data. Add cars, stages, cosmetics or upgrades here. */
window.CR = window.CR || {};
CR.ROAD_W = 270;
CR.LANE_W = 90;

CR.MODES = {
  easy:   { name: 'EASY',   color: '#3ddc84', start: 230, max: 420, ramp: 2.6, react: 1.05, minGap: 250, twoChance: 0.12, coinChance: 0.75, coinReach: 16, mult: 1, reward: 0.2,
            desc: 'Slow and roomy. Coins are easy to grab.' },
  normal: { name: 'NORMAL', color: '#ffb020', start: 300, max: 610, ramp: 4.6, react: 0.78, minGap: 200, twoChance: 0.36, coinChance: 0.6, coinReach: 8, mult: 2, reward: 0.35,
            desc: 'Balanced speed that keeps building. Score x2.' },
  hard:   { name: 'HARD',   color: '#ff4d5e', start: 390, max: 750, ramp: 6.8, react: 0.56, minGap: 165, twoChance: 0.66, coinChance: 0.55, coinReach: 4, mult: 3, reward: 0.65,
            desc: 'Fast, dense, zig-zag traps. Score x3, biggest rewards.' }
};

/* obstacle types per stage are drawn in art-world.js */
CR.STAGES = [
  { id: 'city',      name: 'Classic City',      price: 0,    tag: 'Downtown asphalt and street lights', obstacles: ['barrier', 'pole', 'traffic', 'truck', 'cones'], weather: null },
  { id: 'halloween', name: 'Halloween Night',   price: 300,  tag: 'Moonlight, fog and pumpkins',        obstacles: ['pumpkin', 'tombstone', 'cauldron', 'ghost', 'coffin'], weather: 'leaves' },
  { id: 'summer',    name: 'Hot Summer',        price: 600,  tag: 'Desert sun and heat waves',          obstacles: ['cactus', 'rock', 'tumbleweed', 'barrier', 'traffic'], weather: 'dust' },
  { id: 'winter',    name: 'Winter Wonderland', price: 1000, tag: 'Snowfall on frozen roads',           obstacles: ['snowman', 'ice', 'snowpile', 'gift', 'truck'], weather: 'snow' },
  { id: 'tropical',  name: 'Tropical Paradise', price: 1500, tag: 'Jungle green by the lagoon',         obstacles: ['log', 'coconuts', 'totem', 'crate', 'traffic'], weather: 'petals' },
  { id: 'neon',      name: 'Neon Cyber City',   price: 2500, tag: 'Glowing road, cyberpunk skyline',    obstacles: ['laser', 'pylon', 'drone', 'hovercar', 'cube'], weather: 'rain' }
];

CR.CARS = [
  { id: 'starter',  name: 'Starter Sport',  price: 0,    color: '#ff3b47', desc: 'Light, honest and ready to run.' },
  { id: 'muscle',   name: 'Iron Muscle',    price: 400,  color: '#ff8a1f', desc: 'Long hood, big scoop, wide shoulders.' },
  { id: 'classic',  name: 'Vintage Cruiser',price: 700,  color: '#2fbf9b', desc: 'Rounded fenders and chrome charm.' },
  { id: 'racing',   name: 'Apex Racer',     price: 1200, color: '#2e7bff', desc: 'Open wheels and aero wings.' },
  { id: 'police',   name: 'Patrol Interceptor', price: 1800, color: '#1b2233', desc: 'Two-tone cruiser with flashing light bar.' },
  { id: 'super',    name: 'Viper Supercar', price: 3000, color: '#ffd21f', desc: 'Sharp wedge with deep side intakes.' },
  { id: 'electric', name: 'Volt Concept',   price: 4500, color: '#dfe8f5', desc: 'Silent glass capsule with light strips.' },
  { id: 'hyper',    name: 'Aurora Hypercar',price: 8000, color: '#8b3dff', desc: 'The crown jewel: canopy, fins, fury.' }
];

CR.COSMETICS = {
  paint: { label: 'Paint', items: [
    { id: 'factory', name: 'Factory', price: 0 },
    { id: 'red', name: 'Red', price: 100, c: '#e8232f' }, { id: 'blue', name: 'Blue', price: 100, c: '#1f6fff' },
    { id: 'black', name: 'Black', price: 100, c: '#20232b' }, { id: 'white', name: 'White', price: 100, c: '#f2f4f8' },
    { id: 'yellow', name: 'Yellow', price: 100, c: '#ffd60a' }, { id: 'green', name: 'Green', price: 100, c: '#22b455' },
    { id: 'purple', name: 'Purple', price: 100, c: '#8a3ffc' }, { id: 'orange', name: 'Orange', price: 100, c: '#ff7a00' },
    { id: 'pink', name: 'Pink', price: 100, c: '#ff4fa3' },
    { id: 'gold', name: 'Royal Gold', price: 800, c: '#d9a520', grad: ['#fff3b0', '#d9a520', '#8a6400'] },
    { id: 'chrome', name: 'Liquid Chrome', price: 900, c: '#aeb9c7', grad: ['#ffffff', '#8f9bab', '#e8eef7'] },
    { id: 'galaxy', name: 'Galaxy', price: 1000, c: '#3a2a8c', grad: ['#12083a', '#6a2fd0', '#0fb5c9'] },
    { id: 'sunset', name: 'Sunset Fade', price: 700, c: '#ff5f6d', grad: ['#ffc371', '#ff5f6d', '#6a2c91'] },
    { id: 'custom', name: 'Custom Mix', price: 1500, c: '#19c2a0' }
  ]},
  stripes: { label: 'Stripes', items: [
    { id: 'none', name: 'None', price: 0 }, { id: 'single', name: 'Center Stripe', price: 150 },
    { id: 'twin', name: 'Twin Racing', price: 250 }, { id: 'side', name: 'Side Lines', price: 250 }
  ]},
  skin: { label: 'Body Skin', items: [
    { id: 'none', name: 'None', price: 0 }, { id: 'checker', name: 'Checkered', price: 350 },
    { id: 'flames', name: 'Flames', price: 500 }, { id: 'carbon', name: 'Carbon Hood', price: 400 },
    { id: 'bolt', name: 'Lightning', price: 500 }, { id: 'camo', name: 'Camo', price: 350 }
  ]},
  wheels: { label: 'Wheels', items: [
    { id: 'standard', name: 'Standard', price: 0 }, { id: 'chrome', name: 'Chrome Rims', price: 200 },
    { id: 'gold', name: 'Gold Rims', price: 400 }, { id: 'neon', name: 'Neon Rings', price: 600 }
  ]},
  spoiler: { label: 'Spoiler', items: [
    { id: 'none', name: 'None', price: 0 }, { id: 'lip', name: 'Lip', price: 150 },
    { id: 'wing', name: 'Sport Wing', price: 350 }, { id: 'gt', name: 'GT Wing', price: 600 }
  ]},
  glow: { label: 'Underglow', items: [
    { id: 'none', name: 'None', price: 0 }, { id: 'cyan', name: 'Cyan', price: 300, c: '#00e5ff' },
    { id: 'magenta', name: 'Magenta', price: 300, c: '#ff2bd6' }, { id: 'lime', name: 'Lime', price: 300, c: '#8dff2b' },
    { id: 'rainbow', name: 'Rainbow', price: 800 }
  ]},
  effect: { label: 'Effects', items: [
    { id: 'none', name: 'None', price: 0 }, { id: 'smoke', name: 'Tire Smoke', price: 250 },
    { id: 'flame', name: 'Exhaust Flames', price: 500 }, { id: 'sparkle', name: 'Star Trail', price: 600 },
    { id: 'rainbow', name: 'Rainbow Trail', price: 900 }
  ]}
};

CR.UPGRADES = [
  { id: 'control', name: 'Speed Control', icon: '🎛️', costs: [150, 300, 550, 900, 1400],
    desc: 'Keeps the car calmer: speed builds more slowly.',
    benefit: l => l ? `Speed builds ${l * 6}% slower, top speed -${l * 2}%` : 'Standard speed curve' },
  { id: 'magnet', name: 'Coin Magnet', icon: '🧲', costs: [200, 400, 700, 1100, 1600],
    desc: 'Pulls nearby coins toward your car.',
    benefit: l => l ? `Attracts coins within ${40 + l * 22} units` : 'No magnet' },
  { id: 'bonus', name: 'Coin Bonus', icon: '💰', costs: [250, 500, 850, 1300, 2000],
    desc: 'Extra coins added to every run reward.',
    benefit: l => `+${l * 10}% coins at the end of a run` },
  { id: 'shield', name: 'Shield', icon: '🛡️', costs: [500, 1200, 2500],
    desc: 'Survive one collision per run.',
    benefit: l => ['No shield', 'Blocks 1 hit per run (1.0s safety after)', 'Blocks 1 hit, 1.8s safety after', 'Also recharges once after 40 obstacles'][l] },
  { id: 'handling', name: 'Handling', icon: '🕹️', costs: [150, 300, 550, 900, 1400],
    desc: 'Snappier lane changes.',
    benefit: l => `Lane change takes ${Math.round(CR.laneTime(l) * 1000)} ms` },
  { id: 'boost', name: 'Starting Boost', icon: '🚀', costs: [300, 700, 1400],
    desc: 'Blast off invincible at the start of each run.',
    benefit: l => l ? `${l + 1} second invincible boost` : 'No boost' }
];
CR.laneTime = l => 0.17 - l * 0.015;

CR.ACHIEVEMENTS = [
  { id: 'first',     name: 'First Drive',      reward: 50,   desc: 'Finish your first run.',                  goal: 1,    stat: s => s.stats.runs },
  { id: 'collector', name: 'Coin Collector',   reward: 100,  desc: 'Collect 250 coins on the road.',          goal: 250,  stat: s => s.stats.collected },
  { id: 'master',    name: 'Road Master',      reward: 250,  desc: 'Pass 100 obstacle rows in one run.',      goal: 100,  stat: s => s.stats.bestPassed },
  { id: 'demon',     name: 'Speed Demon',      reward: 300,  desc: 'Reach 200 km/h on Hard (boost does not count).',  goal: 200,  stat: s => s.stats.topKmh },
  { id: 'explorer',  name: 'Stage Explorer',   reward: 500,  desc: 'Drive on all six stages.',                goal: 6,    stat: s => s.stats.driven.length },
  { id: 'garage',    name: 'Car Collector',    reward: 500,  desc: 'Own four cars.',                          goal: 4,    stat: s => s.cars.length },
  { id: 'million',   name: 'Millionaire Driver', reward: 1000, desc: 'Earn 10,000 coins in total (driver\'s million!).', goal: 10000, stat: s => s.stats.earned }
];

CR.DAILY = [50, 75, 100, 125, 150, 200, 300];
