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

/* Twenty original biome stages. Each stage has its own palette, scenery set, weather and obstacle family. */
CR.STAGES = [
 {id:'city',name:'Metro Rush',price:0,tag:'Glass towers, traffic lights and downtown asphalt',theme:'city',scenery:['building','lamp','tree','building'],obstacles:['barrier','pole','traffic','truck','cones'],weather:null,palette:['#53677d','#34475d','#9baec0','#303945','#f6f4e8','#e34d55','#4aa2bc','#82b9e8']},
 {id:'halloween',name:'Haunted Hollow',price:300,tag:'Moonlit graveyard, haunted houses and pumpkin glow',theme:'halloween',scenery:['deadtree','house','jack','grave'],obstacles:['pumpkin','tombstone','cauldron','ghost','coffin'],weather:'leaves',palette:['#251735','#120d22','#44334f','#1c1928','#ffb14a','#d76a24','#6c4aa0','#251b43']},
 {id:'summer',name:'Desert Dunes',price:600,tag:'Scorching dunes, cactus fields and heat shimmer',theme:'desert',scenery:['dune','cactusdeco','palm','rock'],obstacles:['cactus','rock','tumbleweed','barrier','cones'],weather:'dust',palette:['#d9a34f','#b97537','#e8bf78','#54443d','#fff0bf','#e96f32','#9a5931','#f4c66f']},
 {id:'winter',name:'Snow Summit',price:1000,tag:'Pine forests, cabins and deep mountain snow',theme:'winter',scenery:['pine','cabin','snowdeco','lights'],obstacles:['snowman','ice','snowpile','gift','truck'],weather:'snow',palette:['#dceaf7','#a8c5df','#c9dcec','#526a85','#ffffff','#7cc7ef','#397db4','#a9d3f1']},
 {id:'tropical',name:'Tropical Coast',price:1500,tag:'Palm-lined coast, turquoise water and island huts',theme:'tropical',scenery:['palm','hut','pond','bush'],obstacles:['log','coconuts','totem','crate','traffic'],weather:'petals',palette:['#2d9f75','#187b68','#e9d49b','#344d50','#fff2bd','#ffbd45','#20b9b2','#62d9d0']},
 {id:'neon',name:'Neon Downtown',price:2500,tag:'Futuristic towers, holograms and glowing lanes',theme:'neon',scenery:['tower','sign','beacon','drone'],obstacles:['laser','pylon','drone','hovercar','cube'],weather:'rain',palette:['#171044','#08091d','#28204c','#111327','#00f0ff','#ff2bd6','#7a49df','#17113d']},
 {id:'volcano',name:'Volcano Valley',price:2800,tag:'Erupting volcanoes, lava streams and ash clouds',theme:'volcano',scenery:['volcano','rock','volcano','deadtree'],obstacles:['rock','barrier','pylon','cactus','truck'],weather:'embers',palette:['#4a1714','#210d12','#6e3025','#282126','#ffb02e','#e34a20','#8b2118','#4a1718']},
 {id:'hills',name:'Emerald Hills',price:3100,tag:'Rolling green hills, wildflowers and country lanes',theme:'hills',scenery:['hill','tree','bush','windmill'],obstacles:['log','rock','crate','cones','traffic'],weather:'petals',palette:['#6eae58','#3f874c','#a9c77a','#394b42','#f3f4bd','#e2b44b','#528f55','#9edb79']},
 {id:'mud',name:'Muddy Swamp',price:3400,tag:'Misty wetlands, twisted roots and dark water',theme:'swamp',scenery:['swamp','deadtree','pond','bush'],obstacles:['log','rock','crate','cactus','barrier'],weather:'mist',palette:['#536447','#293b35','#71816a','#303b3b','#cbd9a2','#8f9c43','#526d4b','#7a9670']},
 {id:'mountain',name:'Alpine Pass',price:3700,tag:'High mountain peaks, cliff faces and pine valleys',theme:'mountain',scenery:['mountain','pine','mountain','cabin'],obstacles:['rock','ice','truck','barrier','cones'],weather:'snow',palette:['#718ba2','#3e5c78','#9aaec0','#394653','#e5f5ff','#6c9ecb','#466b8d','#8eabc4']},
 {id:'glacier',name:'Crystal Glacier',price:4000,tag:'Blue ice caves, frozen crystals and icy mist',theme:'glacier',scenery:['crystal','glacier','crystal','iceberg'],obstacles:['ice','snowpile','rock','pylon','truck'],weather:'snow',palette:['#6ab8cf','#287b9b','#a4dce8','#31566b','#efffff','#66d8f0','#327caa','#8fd9ed']},
 {id:'candy',name:'Candy Kingdom',price:4300,tag:'Candy-striped towers, gumdrop trees and sugar roads',theme:'candy',scenery:['candy','lollipop','candy','bush'],obstacles:['cones','crate','gift','barrier','cube'],weather:'petals',palette:['#d77ba9','#a94f91','#f0b1c9','#59405d','#fff1d9','#f7d34e','#65b9cf','#f2a9c7']},
 {id:'moon',name:'Lunar Outpost',price:4600,tag:'Moon craters, research domes and distant Earth',theme:'moon',scenery:['moonbase','crater','satellite','crater'],obstacles:['rock','cube','drone','ice','pylon'],weather:'dust',palette:['#5b6178','#34394f','#878da0','#252b3c','#d9e8ff','#8e9bb8','#6978a0','#252d4a']},
 {id:'ruins',name:'Lost Temple',price:4900,tag:'Ancient stone temples, jungle vines and relics',theme:'ruins',scenery:['temple','ruin','bush','temple'],obstacles:['totem','crate','rock','coffin','log'],weather:'petals',palette:['#8b8a59','#55583d','#b6a66b','#484638','#eee0a6','#c18a42','#65794a','#b2a46b']},
 {id:'farm',name:'Sunrise Farm',price:5200,tag:'Windmills, barns, hay bales and golden fields',theme:'farm',scenery:['barn','windmill','hay','tree'],obstacles:['crate','log','cones','rock','barrier'],weather:'dust',palette:['#a8b85d','#718d43','#d2bd7a','#555344','#fff1bf','#bd5940','#718e42','#e3bd70']},
 {id:'harbor',name:'Storm Harbor',price:5500,tag:'Lighthouse beams, cargo docks and rough seas',theme:'harbor',scenery:['lighthouse','crane','boat','lighthouse'],obstacles:['crate','truck','barrier','log','traffic'],weather:'rain',palette:['#426d83','#25495f','#7799a5','#293b4c','#e5f2ed','#e6b44f','#477a91','#527e99']},
 {id:'cavern',name:'Crystal Caverns',price:5800,tag:'Glowing gems, underground tunnels and rock walls',theme:'cavern',scenery:['crystal','cave','crystal','cave'],obstacles:['rock','cube','pylon','ice','crate'],weather:'embers',palette:['#322d65','#1d1b43','#554b8b','#24243d','#c7f8ff','#8b6cff','#36c4c8','#30265d']},
 {id:'sakura',name:'Sakura Valley',price:6100,tag:'Pink blossom trees, bridges and spring breezes',theme:'sakura',scenery:['sakura','bridge','bush','sakura'],obstacles:['barrier','crate','log','cones','traffic'],weather:'petals',palette:['#c58aa7','#98617f','#e5b8c9','#514052','#fff0ed','#ed91b3','#8d6786','#d9a5bb']},
 {id:'canyon',name:'Thunder Canyon',price:6400,tag:'Vast red cliffs, dusty bends and stormy skies',theme:'canyon',scenery:['canyon','rock','canyon','deadtree'],obstacles:['rock','tumbleweed','truck','barrier','cactus'],weather:'dust',palette:['#a85438','#743b31','#c47c55','#443432','#f5d3a3','#df7041','#8c4b36','#b86d50']},
 {id:'space',name:'Cosmic Highway',price:7000,tag:'Starfields, orbital stations and distant planets',theme:'space',scenery:['planet','satellite','spacegate','planet'],obstacles:['cube','drone','laser','hovercar','pylon'],weather:'stars',palette:['#29235e','#100f35','#514b91','#17172e','#d4eaff','#8a75ff','#42c5df','#16133f']}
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
    benefit: l => l ? `Magnet pickup lasts ${5 + l * 2}s · wider pull range` : 'Collect a magnet power-up during a run' },
  { id: 'bonus', name: 'Coin Bonus', icon: '💰', costs: [250, 500, 850, 1300, 2000],
    desc: 'Extra coins added to every run reward.',
    benefit: l => `+${l * 10}% coins at the end of a run` },
  { id: 'shield', name: 'Shield', icon: '🛡️', costs: [500, 1200, 2500],
    desc: 'Survive one collision per run.',
    benefit: l => ['Shield pickup lasts 4s', 'Shield pickup lasts 6s', 'Shield pickup lasts 8s', 'Shield pickup lasts 10s'][l] },
  { id: 'handling', name: 'Handling', icon: '🕹️', costs: [150, 300, 550, 900, 1400],
    desc: 'Snappier lane changes.',
    benefit: l => `Lane change takes ${Math.round(CR.laneTime(l) * 1000)} ms` },
  { id: 'boost', name: 'Starting Boost', icon: '🚀', costs: [300, 700, 1400],
    desc: 'Blast off invincible at the start of each run.',
    benefit: l => l ? `${l + 1}s starting boost · nitro pickup lasts ${3 + l * 1.5}s` : 'No starting boost · nitro pickup lasts 3s' }
];
CR.laneTime = l => 0.17 - l * 0.015;

CR.ACHIEVEMENTS = [
  { id: 'first',     name: 'First Drive',      reward: 50,   desc: 'Finish your first run.',                  goal: 1,    stat: s => s.stats.runs },
  { id: 'collector', name: 'Coin Collector',   reward: 100,  desc: 'Collect 250 coins on the road.',          goal: 250,  stat: s => s.stats.collected },
  { id: 'master',    name: 'Road Master',      reward: 250,  desc: 'Pass 100 obstacle rows in one run.',      goal: 100,  stat: s => s.stats.bestPassed },
  { id: 'demon',     name: 'Speed Demon',      reward: 300,  desc: 'Reach 200 km/h on Hard (boost does not count).',  goal: 200,  stat: s => s.stats.topKmh },
  { id: 'explorer',  name: 'Stage Explorer',   reward: 500,  desc: 'Drive on all 20 stages.',                goal: 20,    stat: s => s.stats.driven.length },
  { id: 'garage',    name: 'Car Collector',    reward: 500,  desc: 'Own four cars.',                          goal: 4,    stat: s => s.cars.length },
  { id: 'million',   name: 'Millionaire Driver', reward: 1000, desc: 'Earn 10,000 coins in total (driver\'s million!).', goal: 10000, stat: s => s.stats.earned }
];

CR.DAILY = [50, 75, 100, 125, 150, 200, 300];
