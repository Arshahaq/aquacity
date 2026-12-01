/* ===== AquaCity simulation (no DOM; runs in browser and Node) ===== */
const Sim = (() => {
  const N = 68;
  const LEGACY_N = 44;
  const SAVE_VERSION = 4;
  const ALLOCATION_KEYS = ['hospital', 'residential', 'village', 'government', 'commercial', 'farms'];
  const WIN_DAYS = 30, WIN_SUSTAIN = 24, WIN_POLL = 45;
  const LEVELS = [
    { name: 'Beginner Settlement', days: 3, money: 8000, river: 0.95, pollution: 12, demand: 1, demandTarget: 160, limit: 52, homes: 0, population: 100, coverage: 0.8, coverageDays: 3, reward: 1600, unlock: 'Growing Town · 56×56 district', objective: 'Reach 100 residents, supply at least 80% of demand for 3 days, and survive 3 days.' },
    { name: 'Growing Town', days: 4, money: 9500, river: 0.82, pollution: 18, demand: 1.08, demandTarget: 200, limit: 56, homes: 2, population: 125, coverage: 0.75, coverageDays: 3, facility: 'harvester', reward: 2200, unlock: 'Expanding City · 60×60 district', objective: 'Reach 125 residents, connect a rainwater harvester, and supply 75% of demand for 3 days.' },
    { name: 'Expanding City', days: 5, money: 12000, river: 0.78, pollution: 36, demand: 1.16, demandTarget: 280, limit: 60, homes: 3, population: 155, coverage: 0.75, coverageDays: 3, facility: 'stp', pollutionMax: 65, industry: true, reward: 2800, unlock: 'Industrial City · 64×64 district', objective: 'Reach 155 residents, connect a sewage treatment plant, keep pollution below 65%, and supply 75% for 3 days.' },
    { name: 'Industrial City', days: 5, money: 10500, river: 0.68, pollution: 38, demand: 1.24, demandTarget: 360, limit: 64, homes: 3, population: 185, coverage: 0.72, coverageDays: 3, facility: 'recycler', pollutionMax: 70, industry: true, reward: 3400, unlock: 'Water Crisis · 68×68 district', objective: 'Reach 185 residents, operate a recycling facility, and supply 72% of demand for 3 days.' },
    { name: 'Water Crisis', days: 5, money: 14500, river: 0.6, pollution: 42, demand: 1.32, demandTarget: 440, limit: 68, homes: 4, population: 220, coverage: 0.75, coverageDays: 3, hospital: 0.75, pollutionMax: 75, industry: true, reward: 4200, unlock: 'Severe Drought · expanded aquifer district', objective: 'Reach 220 residents, keep every hospital at 75% satisfaction, and supply 75% for 3 days.' },
    { name: 'Severe Drought', days: 6, money: 16000, river: 0.55, pollution: 45, demand: 1.4, demandTarget: 520, limit: 68, homes: 4, population: 255, coverage: 0.7, coverageDays: 3, groundwater: 0.2, event: 'drought', industry: true, reward: 5000, unlock: 'Mega City · advanced conservation challenge', objective: 'Reach 255 residents, survive the drought with 20% groundwater remaining, and supply 70% for 3 days.' },
    { name: 'Mega City', days: 7, money: 18500, river: 0.52, pollution: 50, demand: 1.48, demandTarget: 620, limit: 68, homes: 5, population: 290, coverage: 0.72, coverageDays: 3, facility: 'pollution', pollutionMax: 65, event: 'spill', industry: true, reward: 6000, unlock: 'Free Play · continued city growth', objective: 'Reach 290 residents, operate pollution control, recover from the river spill, and supply 72% for 3 days.' }
  ];
  const idx = (x, y) => y * N + x;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const inMap = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

  /* ---------- terrain ---------- */
  function riverCenter(y) {
    if (y >= 13 && y <= 31) return 36;
    const d = y < 13 ? 13 - y : y - 31;
    return 36 + Math.round(Math.sin(d / 3.6) * (y < 13 ? 2.4 : -2.6));
  }
  const isWater = (x, y) => Math.abs(x - riverCenter(y)) <= 1;

  /* ---------- definitions ---------- */
  // kinds: home | civic | farm | water | hq
  const DEFS = {
    house: { name: 'Family House', cat: 'buildings', kind: 'home', size: [2, 2], cost: 600, hours: 5, road: true,
      demand: [8, 10, 12], residents: [4, 6, 8], income: [26, 40, 56], maint: [2, 3, 4], up: [450, 700], ret: 0.75,
      desc: 'Homes pay rates and need water and a sewer.' },
    apartment: { name: 'Apartment Block', cat: 'buildings', kind: 'home', size: [2, 2], cost: 1700, hours: 9, road: true,
      demand: [26, 34, 42], residents: [16, 24, 32], income: [82, 122, 168], maint: [8, 11, 15], up: [1200, 1800], ret: 0.78,
      desc: 'Dense housing. High income, high demand.' },
    villagehouse: { name: 'Village House', cat: 'buildings', kind: 'home', size: [2, 2], cost: 350, hours: 4, road: true,
      demand: [5, 6, 7], residents: [3, 4, 5], income: [15, 22, 30], maint: [1, 2, 2], up: [260, 420], ret: 0.7,
      desc: 'A thatched village home with modest water use.' },
    farm: { name: 'Farm', cat: 'buildings', kind: 'farm', size: [3, 3], cost: 900, hours: 5, road: false,
      demand: [22, 20, 18], income: [62, 90, 122], maint: [4, 6, 8], up: [700, 1100], ret: 0.05,
      desc: 'Earns money in proportion to the water it gets. Upgrades add drip irrigation.' },
    office: { name: 'Commercial Office', cat: 'buildings', kind: 'business', size: [2, 2], cost: 1450, hours: 7, road: true,
      demand: [18, 22, 26], income: [52, 78, 108], maint: [8, 11, 15], up: [1000, 1550], ret: 0.82,
      desc: 'A growing business district. Reliable water keeps the local economy productive.' },
    factory: { name: 'Industrial Works', cat: 'buildings', kind: 'business', size: [3, 3], cost: 2600, hours: 10, road: true,
      demand: [38, 48, 60], income: [95, 140, 195], maint: [20, 28, 38], up: [1800, 2700], ret: 0.62,
      desc: 'Industrial jobs bring income, but the works use water and add pressure to pollution control.' },
    school: { name: 'School', cat: 'buildings', kind: 'civic', size: [3, 3], cost: 2200, hours: 10, road: true,
      demand: [14, 13, 12], income: [0, 0, 0], maint: [24, 30, 36], up: [900, 1400], ret: 0.8,
      desc: 'Raises happiness while it has water.' },
    hospital: { name: 'Hospital', cat: 'buildings', kind: 'civic', size: [3, 3], cost: 3200, hours: 12, road: true,
      demand: [24, 22, 20], income: [0, 0, 0], maint: [40, 52, 64], up: [1500, 2200], ret: 0.8,
      desc: 'Lowers health risk. Served first when water is short.' },
    hq: { name: 'Water Management HQ', cat: 'water', kind: 'hq', size: [3, 3], cost: 0, hours: 0, road: true, unique: true,
      demand: [4, 4, 4], income: [0, 0, 0], maint: [55, 75, 95], up: [2000, 3200], ret: 0.7,
      desc: 'Your office. Upgrades improve rain forecasts, campaigns and repair crews.' },
    intake: { name: 'River Intake', cat: 'water', kind: 'water', size: [2, 2], cost: 1600, hours: 8, riverside: true,
      cap: [220, 310, 410], maint: [28, 40, 52], up: [1300, 2000], decay: 1.0,
      desc: 'Pumps raw river water. Output falls with river level.' },
    wtp: { name: 'Water Treatment Plant', cat: 'water', kind: 'water', size: [4, 3], cost: 3800, hours: 14,
      cap: [360, 520, 720], maint: [85, 120, 160], up: [2400, 3600], decay: 1.6,
      desc: 'Turns raw water into clean water. Needs raw water on the same pipe network.' },
    reservoir: { name: 'Storage Reservoir', cat: 'water', kind: 'water', size: [3, 3], cost: 1600, hours: 10,
      cap: [800, 1400, 2200], maint: [14, 22, 30], up: [1300, 2100], decay: 0.6,
      desc: 'Stores clean water for dry days.' },
    well: { name: 'Groundwater Well', cat: 'water', kind: 'water', size: [2, 2], cost: 1400, hours: 8,
      cap: [180, 250, 330], maint: [18, 26, 34], up: [1000, 1600], decay: 0.9,
      desc: 'Pumps raw water from the aquifer. The aquifer is finite.' },
    harvester: { name: 'Rainwater Harvester', cat: 'water', kind: 'water', size: [2, 2], cost: 950, hours: 6,
      cap: [160, 270, 420], catch: [4.2, 6.4, 8.8], maint: [9, 13, 18], up: [700, 1100], decay: 0.5,
      desc: 'Catches rain and feeds filtered water into the pipes.' },
    recharge: { name: 'Recharge Pit', cat: 'water', kind: 'water', size: [2, 2], cost: 750, hours: 5,
      cap: [7, 11, 16], maint: [5, 8, 11], up: [550, 900], decay: 0.4,
      desc: 'Sends rain underground. The aquifer rises slowly over the following days.' },
    stp: { name: 'Sewage Treatment Plant', cat: 'water', kind: 'water', size: [4, 3], cost: 3200, hours: 12,
      cap: [250, 390, 560], maint: [70, 100, 135], up: [2200, 3300], decay: 1.4,
      desc: 'Cleans wastewater from the sewer. If it touches a water main, a quarter returns as irrigation water for farms.' },
    recycler: { name: 'Water Recycling Facility', cat: 'water', kind: 'water', size: [3, 2], cost: 2500, hours: 10,
      cap: [100, 165, 240], yield: [0.7, 0.78, 0.86], maint: [38, 55, 72], up: [1800, 2700], decay: 1.1,
      desc: 'Turns treated sewage into reusable water. Needs the sewer with a treatment plant AND a water main.' },
    pollution: { name: 'Pollution Control Centre', cat: 'water', kind: 'water', size: [2, 2], cost: 2300, hours: 9,
      cap: [3.2, 5.0, 7.2], maint: [42, 60, 80], up: [1700, 2600], decay: 0.9,
      desc: 'Detects sewer leaks at once and removes pollution every day.' }
  };
  const TILES = {
    road: { name: 'Road', cost: 15, desc: 'Homes, schools and hospitals need road access.' },
    pipe: { name: 'Water Main', cost: 20, desc: 'Carries water. Buildings connect when a main runs beside them.' },
    sewer: { name: 'Sewer Line', cost: 20, desc: 'Carries wastewater to a treatment plant.' },
    drain: { name: 'Storm Drain', cost: 25, desc: 'Prevents flooding nearby. Works fully when it reaches the river or a recharge pit.' },
    combo: { name: 'Street Bundle', cost: 50, desc: 'Road, water main and sewer line in one stroke.' }
  };
  const NET_UP = { pipe: [1500, 2400], sewer: [1300, 2100], drain: [900, 1500] };
  const RAIN = {
    light: { name: 'Light rain', mm: 9, hours: 8 },
    moderate: { name: 'Moderate rain', mm: 22, hours: 11 },
    heavy: { name: 'Heavy rain', mm: 46, hours: 15 }
  };
  const OBJECTIVES = [
    { id: 'leak', text: 'Repair the leaking water main', reward: 300 },
    { id: 'stp', text: 'Build a Sewage Treatment Plant on the sewer', reward: 900 },
    { id: 'harvest', text: 'Connect a Rainwater Harvester', reward: 400 },
    { id: 'recharge', text: 'Build a Recharge Pit', reward: 400 },
    { id: 'drain', text: 'Dig 8 tiles of Storm Drain', reward: 300 },
    { id: 'pollution', text: 'Build a Pollution Control Centre', reward: 500 },
    { id: 'recycle', text: 'Run a Water Recycling Facility', reward: 700 }
  ];

  /* ---------- rng ---------- */
  function rnd(s) {
    s.rng = (s.rng + 0x6D2B79F5) | 0;
    let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const rint = (s, a, b) => a + Math.floor(rnd(s) * (b - a + 1));
  const pick = (s, arr) => arr[Math.floor(rnd(s) * arr.length)];

  /* ---------- creation ---------- */
  function blank(seed) {
    return {
      v: SAVE_VERSION, rng: seed | 0, day: 1, hour: 0, money: 8000, nextId: 1, rev: 0,
      buildings: [], road: new Array(N * N).fill(0), pipe: new Array(N * N).fill(0),
      sewer: new Array(N * N).fill(0), drain: new Array(N * N).fill(0), trees: new Array(N * N).fill(0),
      net: { pipe: 1, sewer: 1, drain: 1 },
      allocation: {
        priority: ['hospital', 'residential', 'village', 'government', 'commercial', 'farms'],
        percent: { hospital: 100, residential: 100, village: 80, government: 70, commercial: 50, farms: 60 }
      },
      campaign: { level: 1, unlocked: 1, completed: {}, levelDay: 1, coverageDays: 0, events: {}, growthPolicy: 'balanced', lastGrowthDay: 0 },
      gw: { cap: 5000, level: 3500, pending: 0, contam: 4, usedToday: 0, startToday: 3500, rising: 0 },
      river: 0.95, pollution: 12, happiness: 74, health: 14,
      rain: null, nextRain: null, effects: [], nextEventDay: 3, lastEvent: '', lastDrought: -20,
      notes: [], noteId: 1, cooldown: {}, hist: [], hours: [], dayAcc: null,
      done: {}, ach: {}, totals: { rain: 0, recycled: 0 }, streak: { noShort: 0, noLeak: 0 },
      campaignReadyDay: 1, rationing: false, dryHours: 0, toxHours: 0, over: null, spill: null
    };
  }
  const newAcc = () => ({ river: 0, well: 0, rain: 0, recycled: 0, treated: 0, demand: 0, delivered: 0, leaked: 0, sewage: 0, untreated: 0, income: 0, expense: 0, fromStore: 0 });

  function makeBuilding(s, type, x, y, instant) {
    const d = DEFS[type];
    const b = { id: s.nextId++, type, x, y, level: 1, cond: 100, build: instant ? 0 : d.hours, upg: 0,
      stored: 0, flooded: 0, sat: 1, need: 0, got: 0, flow: 0, setting: 1, variant: Math.floor(rnd(s) * 4), pwater: false, psewer: false };
    s.buildings.push(b);
    for (let j = 0; j < d.size[1]; j++) for (let i = 0; i < d.size[0]; i++) s.trees[idx(x + i, y + j)] = 0;
    s.rev++;
    return b;
  }
  function line(s, layer, x1, y1, x2, y2) {
    const dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1);
    let x = x1, y = y1;
    for (;;) {
      s[layer][idx(x, y)] = 1; s.trees[idx(x, y)] = 0;
      if (x === x2 && y === y2) break;
      if (x !== x2) x += dx; else y += dy;
    }
  }

  function createGame(seed = (Date.now() & 0x7fffffff), level = 1, unlocked = level) {
    const s = blank(seed);
    // trees: clusters away from the town core, deterministic per tile
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (isWater(x, y)) continue;
      const h = Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1;
      const edge = x < 4 || y < 4 || x > N - 4 || y > N - 4;
      const grove = Math.sin(x * 0.55) + Math.cos(y * 0.47 + x * 0.2) > 0.9;
      if (h < (edge ? 0.5 : grove ? 0.34 : 0.045)) s.trees[idx(x, y)] = 1 + Math.floor(h * 97) % 3;
    }
    // roads
    line(s, 'road', 6, 15, 31, 15); line(s, 'road', 7, 9, 26, 9); line(s, 'road', 17, 4, 17, 37);
    line(s, 'road', 5, 29, 26, 29); line(s, 'road', 26, 9, 26, 29); line(s, 'road', 8, 9, 8, 15);
    // water mains
    line(s, 'pipe', 29, 16, 27, 16); line(s, 'pipe', 27, 16, 27, 15); line(s, 'pipe', 27, 15, 8, 15);
    line(s, 'pipe', 17, 15, 17, 9); line(s, 'pipe', 8, 9, 24, 9);
    line(s, 'pipe', 17, 15, 17, 32); line(s, 'pipe', 7, 29, 21, 29); line(s, 'pipe', 6, 32, 21, 32);
    line(s, 'pipe', 32, 18, 32, 18); line(s, 'pipe', 29, 20, 29, 20); line(s, 'pipe', 25, 22, 27, 22);
    // sewers, with an old outfall straight into the river
    line(s, 'sewer', 8, 15, 24, 15); line(s, 'sewer', 17, 9, 17, 15); line(s, 'sewer', 8, 9, 24, 9);
    line(s, 'sewer', 17, 15, 17, 29); line(s, 'sewer', 7, 29, 34, 29);
    // town
    [[9, 7], [12, 7], [14, 7], [19, 7], [22, 7], [10, 10], [12, 10], [14, 10], [19, 10], [22, 10]].forEach(p => makeBuilding(s, 'house', p[0], p[1], true));
    makeBuilding(s, 'apartment', 11, 13, true); makeBuilding(s, 'apartment', 14, 13, true);
    makeBuilding(s, 'school', 18, 12, true); makeBuilding(s, 'hq', 22, 12, true);
    makeBuilding(s, 'hospital', 18, 16, true);
    [[7, 27], [10, 27], [13, 27], [19, 27], [7, 30], [10, 30], [13, 30], [19, 30]].forEach(p => makeBuilding(s, 'villagehouse', p[0], p[1], true));
    [[6, 33], [10, 33], [13, 33], [19, 33]].forEach(p => makeBuilding(s, 'farm', p[0], p[1], true));
    const intake = makeBuilding(s, 'intake', 33, 18, true);
    const wtp = makeBuilding(s, 'wtp', 28, 17, true);
    const res = makeBuilding(s, 'reservoir', 28, 21, true);
    const well = makeBuilding(s, 'well', 23, 22, true);
    intake.cond = 82; wtp.cond = 72; res.cond = 90; res.stored = 520; well.cond = 85; well.setting = 0.6;
    // keep a ring of open ground around water works and suggested plant sites
    for (let y = 16; y <= 31; y++) for (let x = 22; x <= 34; x++) if ((x + y * 3) % 7) s.trees[idx(x, y)] = 0;
    s.dayAcc = newAcc();
    s.nextRain = { day: 4, hour: 9, type: 'moderate', forecast: 'moderate', announced: false };
    s.leaks = {};
    // warm-up hours so the first frame has real flow figures
    for (let h = 0; h < 6; h++) { s.hour = h; waterTick(s, true); }
    s.hour = 6; s.pollution = 12; res.stored = 520;
    s.gw.level = 3500; s.gw.startToday = 3500;
    s.dayAcc = newAcc();
    const leakIdx = idx(17, 22);
    s.leaks['p' + leakIdx] = { kind: 'pipe', i: leakIdx, age: 0, seen: true };
    note(s, 'pipe', 'bad', 'Water main is leaking', 'A main between town and village has burst. Select it and press Repair.', { x: 17, y: 22 });
    note(s, 'pollution', 'warn', 'Raw sewage entering the river', 'The old outfall discharges untreated wastewater. Build a Sewage Treatment Plant beside the sewer.', { x: 33, y: 29 });
    note(s, 'rain', 'info', 'Rain forecast: Day 4', 'Moderate rain expected. Harvesters and recharge pits will make use of it.', { b: s.buildings.find(b => b.type === 'hq').id });
    const campaignLevel = clamp(level | 0, 1, LEVELS.length);
    const scenario = LEVELS[campaignLevel - 1];
    s.campaign.level = campaignLevel;
    s.campaign.unlocked = clamp(unlocked | 0, campaignLevel, LEVELS.length);
    s.campaign.levelDay = 1;
    s.campaign.lastGrowthDay = 0;
    s.money = scenario.money;
    s.river = scenario.river;
    s.pollution = scenario.pollution;
    const addConnected = type => {
      for (let y = 1; y < mapLimit(s) - DEFS[type].size[1]; y++) for (let x = 1; x < mapLimit(s) - DEFS[type].size[0]; x++) {
        const plot = { type, x, y };
        if (canPlace(s, type, x, y, true).ok && touches(s, plot, 'pipe') && touches(s, plot, 'sewer')) return makeBuilding(s, type, x, y, true);
      }
      return null;
    };
    const extraHomes = scenario.homes;
    if (scenario.industry) {
      const factory = addConnected('factory'), office = addConnected('office');
      if (factory) s.money -= DEFS.factory.cost;
      if (office) s.money -= DEFS.office.cost;
    }
    for (let i = 0; i < extraHomes; i++) if (!addConnected('house')) break;
    s.campaign.startingBuildings = s.buildings.length;
    s.campaign.startingPopulation = population(s);
    s.nextRain.day = campaignLevel === 2 ? 3 : campaignLevel === 4 ? 8 : 4;
    if (campaignLevel === 4) s.gw.level = 2350;
    if (campaignLevel === 5) s.gw.level = 1850;
    if (campaignLevel === 6) s.gw.level = 1650;
    if (campaignLevel === 7) s.gw.level = 1500;
    if (scenario.event) fireEvent(s, scenario.event);
    return s;
  }

  function addConnectedBuilding(s, type, instant, charge) {
    const [w, h] = DEFS[type].size;
    for (let y = 1; y < mapLimit(s) - h; y++) for (let x = 1; x < mapLimit(s) - w; x++) {
      const plot = { type, x, y };
      if (!canPlace(s, type, x, y, true).ok || !touches(s, plot, 'pipe') || !touches(s, plot, 'sewer')) continue;
      if (charge && s.money < DEFS[type].cost) return null;
      if (charge) s.money -= DEFS[type].cost;
      return makeBuilding(s, type, x, y, instant);
    }
    return null;
  }

  function advanceLevel(s, nextLevel) {
    if (!s || !s.over || !s.over.win || s.over.reason !== 'level') return { ok: false, why: 'Complete the current level first' };
    const current = s.campaign.level;
    if (nextLevel !== current + 1 || nextLevel > LEVELS.length || nextLevel > s.campaign.unlocked) return { ok: false, why: 'That level is locked' };
    const scenario = LEVELS[nextLevel - 1];
    s.campaign.level = nextLevel;
    s.campaign.levelDay = 1;
    s.campaign.coverageDays = 0;
    s.campaign.events = {};
    s.campaign.lastGrowthDay = s.day;
    s.campaign.startingBuildings = s.buildings.length;
    s.river = Math.min(s.river, scenario.river);
    s.pollution = Math.max(s.pollution, scenario.pollution);
    s.freePlay = false;
    const networkEnd = Math.min(scenario.limit - 1, 32 + nextLevel * 2);
    line(s, 'road', 17, 37, 17, Math.min(scenario.limit - 1, 37 + nextLevel * 2));
    line(s, 'pipe', 17, 32, 17, networkEnd);
    line(s, 'sewer', 17, 29, 17, networkEnd);
    for (let i = 0; i < scenario.homes; i++) if (!addConnectedBuilding(s, 'house', false, true)) break;
    if (scenario.industry) {
      if (!ofType(s, 'factory').length) addConnectedBuilding(s, 'factory', false, true);
      if (!ofType(s, 'office').length) addConnectedBuilding(s, 'office', false, true);
    }
    s.campaign.startingBuildings = s.buildings.length;
    s.campaign.startingPopulation = population(s);
    if (scenario.event) fireEvent(s, scenario.event);
    s.over = null;
    s.rev++;
    netCache = { key: '' };
    return { ok: true, level: nextLevel, day: s.day };
  }

  const mapLimit = s => LEVELS[clamp((s.campaign && s.campaign.level || 1) - 1, 0, LEVELS.length - 1)].limit;

  /* ---------- helpers ---------- */
  const def = b => DEFS[b.type];
  const active = b => b.build <= 0;
  function condEff(c) {
    if (c >= 70) return 1;
    if (c >= 40) return 0.78 + 0.22 * (c - 40) / 30;
    if (c > 0) return 0.35 + 0.43 * c / 40;
    return 0;
  }
  const output = b => (active(b) ? def(b).cap[b.level - 1] * condEff(b.cond) : 0);
  const effect = (s, type) => s.effects.find(e => e.type === type);
  const hq = s => s.buildings.find(b => b.type === 'hq');
  const ofType = (s, t) => s.buildings.filter(b => b.type === t);
  const working = (s, t) => ofType(s, t).filter(b => active(b) && b.cond > 5);
  const centre = b => ({ x: b.x + def(b).size[0] / 2, y: b.y + def(b).size[1] / 2 });

  function buildingAt(s, x, y) {
    return s.buildings.find(b => { const sz = def(b).size; return x >= b.x && y >= b.y && x < b.x + sz[0] && y < b.y + sz[1]; });
  }
  function footprintRing(b) {
    const [w, h] = def(b).size, out = [];
    for (let i = 0; i < w; i++) { out.push([b.x + i, b.y - 1], [b.x + i, b.y + h]); }
    for (let j = 0; j < h; j++) { out.push([b.x - 1, b.y + j], [b.x + w, b.y + j]); }
    return out.filter(p => inMap(p[0], p[1]));
  }
  const touches = (s, b, layer) => footprintRing(b).some(p => s[layer][idx(p[0], p[1])]);

  /* connected components of a tile layer; buildings of the listed types join the lines they touch */
  function components(s, layer, joiners) {
    const par = new Int32Array(N * N).map((_, i) => i);
    const find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
    const join = (a, b) => { const x = find(a), y = find(b); if (x !== y) par[x] = y; };
    const L = s[layer];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = idx(x, y); if (!L[i]) continue;
      if (x + 1 < N && L[i + 1]) join(i, i + 1);
      if (y + 1 < N && L[i + N]) join(i, i + N);
    }
    const ring = new Map();
    for (const b of s.buildings) {
      const t = footprintRing(b).map(p => idx(p[0], p[1])).filter(i => L[i]);
      ring.set(b.id, t);
      if (active(b) && joiners.includes(b.type)) for (let k = 1; k < t.length; k++) join(t[0], t[k]);
    }
    return { of: b => { const t = ring.get(b.id); return t && t.length ? find(t[0]) : -1; }, find };
  }
  let netCache = { key: '', w: null, sw: null };
  function networks(s) {
    const key = s.rev + ':' + s.buildings.length + ':' + s.buildings.filter(b => b.build > 0).length + ':' + s.nextId;
    if (netCache.key !== key || netCache.s !== s) {
      netCache = { key, s,
        w: components(s, 'pipe', ['intake', 'well', 'wtp', 'reservoir', 'harvester', 'recycler', 'stp']),
        sw: components(s, 'sewer', ['stp', 'recycler']) };
      for (const b of s.buildings) { b.pwater = netCache.w.of(b) >= 0; b.psewer = netCache.sw.of(b) >= 0; }
    }
    return netCache;
  }

  /* ---------- notifications ---------- */
  function note(s, type, sev, title, text, target, key, cool = 24) {
    const t = s.day * 24 + s.hour;
    if (key) { if (s.cooldown[key] !== undefined && t - s.cooldown[key] < cool) return; s.cooldown[key] = t; }
    s.notes.unshift({ id: s.noteId++, type, sev, title, text, target: target || null, day: s.day, hour: Math.min(23, s.hour), read: false });
    if (s.notes.length > 60) s.notes.length = 60;
  }

  /* ---------- demand ---------- */
  function dailyNeed(s, b) {
    const d = def(b);
    if (!d.demand || !active(b)) return 0;
    let n = d.demand[b.level - 1] * LEVELS[clamp((s.campaign && s.campaign.level || 1) - 1, 0, LEVELS.length - 1)].demand;
    if (effect(s, 'drought')) n *= d.kind === 'farm' ? 1.25 : 1.1;
    if (s.rain && d.kind === 'farm') n *= 0.45;
    const camp = effect(s, 'campaign'); if (camp) n *= 1 - camp.cut;
    if (s.rationing && b.type !== 'hospital') n *= 0.8;
    if (b.type === 'hospital') { if (effect(s, 'hospital')) n *= 3.2; n *= 1 + s.health / 250; }
    const surge = effect(s, 'surge'); if (surge && d.kind === 'home') n *= 1.18;
    return n;
  }
  function allocationCategory(b) {
    if (b.type === 'hospital') return 'hospital';
    if (b.type === 'villagehouse') return 'village';
    if (b.type === 'house' || b.type === 'apartment') return 'residential';
    if (b.type === 'hq' || b.type === 'school') return 'government';
    if (b.type === 'farm') return 'farms';
    return 'commercial';
  }
  const PROFILE = [0.45, 0.4, 0.38, 0.4, 0.55, 0.9, 1.45, 1.75, 1.55, 1.2, 1.05, 1.05, 1.15, 1.05, 0.95, 0.95, 1.05, 1.3, 1.6, 1.65, 1.35, 1.1, 0.8, 0.57];
  const PSUM = PROFILE.reduce((a, b) => a + b, 0);

  function gwEfficiency(s) {
    const p = s.gw.level / s.gw.cap;
    if (p >= 0.4) return 1;
    if (p >= 0.15) return 0.55 + 0.45 * (p - 0.15) / 0.25;
    return clamp(p / 0.15 * 0.55, 0, 0.55);
  }
  function treatEff(s) { return 1 - clamp((s.pollution - 35) / 130, 0, 0.42) - clamp((s.gw.contam - 40) / 300, 0, 0.15); }
  function riverFactor(s) { return clamp(s.river, 0.3, 1.1); }

  /* ---------- hourly water balance ---------- */
  function waterTick(s, quiet) {
    const nets = networks(s);
    const acc = s.dayAcc || (s.dayAcc = newAcc());
    const h = { river: 0, well: 0, rain: 0, recycled: 0, treated: 0, demand: 0, delivered: 0, leaked: 0, sewage: 0, untreated: 0, fromStore: 0 };
    const groups = new Map();
    const G = k => { if (!groups.has(k)) groups.set(k, { use: [], intake: [], well: [], wtp: [], reservoir: [], harvester: [], recycler: [], stp: [], leaks: 0 }); return groups.get(k); };
    for (const b of s.buildings) {
      b.need = dailyNeed(s, b); b.got = 0; b.flow = 0;
      if (!active(b)) continue;
      const k = nets.w.of(b);
      if (b.need > 0) { h.demand += b.need * PROFILE[s.hour] / PSUM; if (k >= 0) G(k).use.push(b); }
      if (k >= 0 && G(k)[b.type]) G(k)[b.type].push(b);
    }
    for (const key in s.leaks || {}) { const l = s.leaks[key]; if (l.kind === 'pipe') { const r = nets.w.find(l.i); if (groups.has(r)) groups.get(r).leaks++; } }

    const leakRate = [26, 18, 11][s.net.pipe - 1];
    const gwe = gwEfficiency(s);
    for (const g of groups.values()) {
      const base = g.use.reduce((a, b) => a + b.need, 0) * PROFILE[s.hour] / PSUM;
      const wantLeak = g.leaks * leakRate / 24;
      // reclaimed irrigation water from sewage plants goes to farms only
      let farmDemand = g.use.filter(b => b.type === 'farm').reduce((a, b) => a + b.need, 0) * PROFILE[s.hour] / PSUM;
      let reclaimed = 0;
      for (const p of g.stp) { const take = Math.min(p.reclaim || 0, farmDemand - reclaimed); if (take > 0) { reclaimed += take; p.reclaim -= take; p.flow += take; } }
      h.recycled += reclaimed;
      let need = base - reclaimed + wantLeak;
      let supply = 0;
      for (const r of g.recycler) { const a = r.buffer || 0; supply += a; r.flow = a; h.recycled += a; r.buffer = 0; }
      need -= Math.min(need, supply);
      let surplus = Math.max(0, supply - (base - reclaimed + wantLeak));
      for (const t of g.harvester) {
        const a = Math.min(need, t.stored, def(t).cap[t.level - 1] / 30);
        if (a > 0) { t.stored -= a; need -= a; supply += a; t.flow = a; h.rain += a; }
      }
      // treatment
      const room = g.reservoir.filter(active).reduce((a, r) => a + Math.max(0, def(r).cap[r.level - 1] - r.stored), 0);
      const fillLimit = g.reservoir.reduce((a, r) => a + def(r).cap[r.level - 1], 0) * 0.35 / 24;
      const wtpCap = g.wtp.reduce((a, w) => a + output(w), 0) / 24 * treatEff(s) * 1.0;
      const target = Math.min(wtpCap, need + Math.min(room - surplus, fillLimit));
      const peakCap = Math.min(wtpCap * 1.5, Math.max(0, target));
      const riverAv = g.intake.reduce((a, b) => a + output(b) * b.setting, 0) * riverFactor(s) / 24;
      const wellAv = g.well.reduce((a, b) => a + output(b) * b.setting, 0) * gwe / 24;
      const rawAv = riverAv + wellAv;
      const rawUse = Math.min(rawAv * 1.25, peakCap / 0.96);
      const made = rawUse * 0.96;
      if (rawUse > 0 && rawAv > 0) {
        const fw = wellAv / rawAv, wellUse = Math.min(rawUse * fw, s.gw.level), rivUse = rawUse * (1 - fw);
        s.gw.level -= wellUse; s.gw.usedToday += wellUse; h.well += wellUse; h.river += rivUse;
        for (const w of g.well) w.flow = wellAv ? wellUse * (output(w) * w.setting * gwe / 24) / wellAv : 0;
        for (const w of g.intake) w.flow = riverAv ? rivUse * (output(w) * w.setting * riverFactor(s) / 24) / riverAv : 0;
        for (const w of g.wtp) w.flow = made * output(w) / Math.max(1e-6, g.wtp.reduce((a, q) => a + output(q), 0));
      }
      h.treated += made; supply += made;
      const toNeed = Math.min(need, made); need -= toNeed; surplus += made - toNeed;
      // draw on storage
      if (need > 1e-6) {
        for (const r of g.reservoir) {
          if (!active(r) || r.cond <= 0) continue;
          const a = Math.min(need, r.stored); r.stored -= a; need -= a; h.fromStore += a; r.flow -= a;
        }
      } else {
        for (const r of g.reservoir) {
          if (!active(r)) continue;
          const a = Math.min(surplus, Math.max(0, def(r).cap[r.level - 1] - r.stored)); r.stored += a; surplus -= a; r.flow += a;
        }
      }
      // Allocate clean water by officer-defined category limits and priority.
      // The pool cannot be overcommitted: later categories receive only what remains.
      let avail = Math.max(0, base - reclaimed + wantLeak - Math.max(0, need));
      const leaked = Math.min(avail, wantLeak) * (base > 0 ? clamp((avail) / (base + wantLeak), 0.2, 1) : 1);
      avail -= leaked; h.leaked += leaked;
      let farmExtra = reclaimed;
      const allocation = s.allocation || { priority: ['hospital', 'residential', 'village', 'government', 'commercial', 'farms'], percent: {} };
      for (const category of allocation.priority) {
        const list = g.use.filter(b => allocationCategory(b) === category);
        const tot = list.reduce((a, b) => a + b.need, 0) * PROFILE[s.hour] / PSUM;
        if (tot <= 0) continue;
        const limit = clamp((allocation.percent && allocation.percent[category] != null ? allocation.percent[category] : 100) / 100, 0, 1);
        const requested = tot * limit;
        let pool = avail;
        if (category === 'farms') pool += farmExtra;
        const ratio = clamp(pool / requested, 0, 1);
        for (const b of list) {
          b.got = b.need * ratio;
          h.delivered += b.got * PROFILE[s.hour] / PSUM;
        }
        const used = Math.min(pool, requested * ratio);
        if (category === 'farms') {
          const reclaimedUsed = Math.min(farmExtra, used);
          farmExtra = Math.max(0, farmExtra - reclaimedUsed);
          avail = Math.max(0, avail - Math.max(0, used - reclaimedUsed));
        } else {
          avail = Math.max(0, avail - used);
        }
      }
    }
    for (const b of s.buildings) if (active(b) && b.need > 0) {
      const r = clamp(b.got / b.need, 0, 1);
      b.sat += (r - b.sat) * 0.12;
    }

    /* sewage */
    const sg = new Map();
    const S = k => { if (!sg.has(k)) sg.set(k, { inflow: 0, stp: [], rec: [], leaks: [] }); return sg.get(k); };
    let loose = 0;
    for (const b of s.buildings) {
      if (!active(b)) continue;
      const k = nets.sw.of(b);
      if (b.type === 'stp') { if (k >= 0) S(k).stp.push(b); }
      else if (b.type === 'recycler') { if (k >= 0) S(k).rec.push(b); }
      else if (b.need > 0) {
        const w = b.got * def(b).ret * PROFILE[s.hour] / PSUM;
        h.sewage += w;
        if (k >= 0) S(k).inflow += w; else if (b.type !== 'farm') loose += w;
      }
    }
    for (const key in s.leaks || {}) { const l = s.leaks[key]; if (l.kind === 'sewer') { const r = nets.sw.find(l.i); S(r).leaks.push(l); } }
    let untreated = loose;
    for (const g of sg.values()) {
      const spill = Math.min(g.inflow * 0.5, g.leaks.length * [24, 17, 10][s.net.sewer - 1] / 24);
      const inflow = g.inflow - spill;
      const cap = g.stp.reduce((a, p) => a + output(p), 0) / 24 * 1.35;
      const treated = Math.min(inflow, cap);
      untreated += inflow - treated;
      for (const p of g.stp) p.flow = Math.max(p.flow, cap ? treated * output(p) / 24 * 1.35 / cap : 0);
      let eff = treated;
      for (const r of g.rec) {
        if (!r.pwater) continue;
        const take = Math.min(eff, output(r) / 24 * 1.35);
        eff -= take; r.buffer = take * def(r).yield[r.level - 1];
        s.totals.recycled += r.buffer;
      }
      for (const p of g.stp) if (p.pwater && cap) p.reclaim = Math.min(40, (p.reclaim || 0) + eff * 0.25 * (output(p) / 24 * 1.35 / cap));
    }
    h.untreated = untreated;
    if (!quiet) {
      s.pollution += untreated * 0.0155;
      for (const k in s.leaks) {
        const l = s.leaks[k]; if (l.kind !== 'sewer') continue;
        const x = l.i % N, y = (l.i / N) | 0;
        const nearRiver = Math.abs(x - riverCenter(y)) <= 5;
        const nearWell = ofType(s, 'well').some(w => Math.abs(w.x - x) + Math.abs(w.y - y) <= 7);
        s.pollution += [2.3, 1.7, 1.1][s.net.sewer - 1] * (nearRiver ? 1.4 : 1) / 24;
        s.gw.contam += (nearWell ? 5 : nearRiver ? 1.5 : 0.7) / 24;
      }
    }
    for (const k in h) acc[k] += h[k];
    s.hours.push(h); if (s.hours.length > 24) s.hours.shift();
    return h;
  }

  /* ---------- weather ---------- */
  function startRain(s, type, fromEvent) {
    const r = RAIN[type];
    s.rain = { type, left: r.hours, total: r.hours, mm: r.mm, caught: 0, floods: 0 };
    const h = working(s, 'harvester')[0] || hq(s);
    note(s, 'rain', type === 'heavy' ? 'warn' : 'info', fromEvent ? 'Cloudburst over the city' : r.name + ' has started',
      type === 'heavy' ? 'Heavy downpour. Areas without storm drains may flood.' : 'Harvesters and recharge pits are collecting.', h ? { b: h.id } : null);
  }
  function scheduleRain(s, from, gapA = 5, gapB = 7) {
    const roll = rnd(s);
    let type = roll < 0.15 ? 'none' : roll < 0.4 ? 'light' : roll < 0.78 ? 'moderate' : 'heavy';
    const lv = hq(s) ? hq(s).level : 1;
    let forecast = type === 'none' ? pick(s, ['light', 'moderate']) : type;
    if (lv === 1 && rnd(s) < 0.3) forecast = pick(s, ['light', 'moderate', 'heavy']);
    if (lv >= 3 || (lv === 2 && type === 'none' && rnd(s) < 0.7)) forecast = type;
    s.nextRain = { day: from + rint(s, gapA, gapB), hour: rint(s, 3, 12), type, forecast, announced: false };
  }
  const forecastLead = s => [2, 3, 4][(hq(s) ? hq(s).level : 1) - 1];

  function drainProtection(s) {
    const reach = [3, 4, 5][s.net.drain - 1];
    const comp = components(s, 'drain', ['recharge']);
    const good = new Set();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!s.drain[idx(x, y)]) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inMap(x + a, y + b) && isWater(x + a, y + b))) good.add(comp.find(idx(x, y)));
    }
    for (const r of working(s, 'recharge')) { const k = comp.of(r); if (k >= 0) good.add(k); }
    return b => {
      const [w, h] = def(b).size; let best = 0;
      for (let y = Math.max(0, b.y - reach); y < Math.min(N, b.y + h + reach); y++)
        for (let x = Math.max(0, b.x - reach); x < Math.min(N, b.x + w + reach); x++)
          if (s.drain[idx(x, y)]) { const v = good.has(comp.find(idx(x, y))) ? 1 : 0.5; if (v > best) best = v; }
      return best;
    };
  }

  function rainTick(s) {
    if (!s.rain && s.nextRain && s.day >= s.nextRain.day && s.hour >= s.nextRain.hour) {
      const nr = s.nextRain;
      if (nr.type === 'none' || effect(s, 'drought')) {
        note(s, 'rain', 'warn', 'Expected rain did not arrive', 'The front stalled. Another chance in a few days.', { b: hq(s).id });
        scheduleRain(s, s.day, 2, 4);
      } else { startRain(s, nr.type, false); scheduleRain(s, s.day); }
    }
    const nr = s.nextRain;
    if (nr && !nr.announced && nr.day - s.day <= forecastLead(s) && nr.day > s.day) {
      nr.announced = true;
      const t = working(s, 'harvester')[0] || hq(s);
      note(s, 'rain', 'info', 'Rain forecast: Day ' + nr.day, RAIN[nr.forecast].name + ' expected in ' + (nr.day - s.day) + ' day(s).', { b: t.id });
    }
    if (s.rain) {
      const r = s.rain, mm = r.mm / r.total;
      for (const t of working(s, 'harvester')) {
        const cap = def(t).cap[t.level - 1];
        const add = Math.min(cap - t.stored, mm * def(t).catch[t.level - 1] * condEff(t.cond));
        if (add > 0) { t.stored += add; s.totals.rain += add; r.caught += add; }
      }
      for (const p of working(s, 'recharge')) s.gw.pending += mm * output(p);
      s.gw.pending += mm * 1.2;
      s.river = Math.min(1.1, s.river + mm * 0.0065);
      s.pollution = Math.max(0, s.pollution - (r.type === 'heavy' ? 0 : 0.03));
      const elapsed = r.total - r.left;
      const checks = r.type === 'heavy' ? [3, 8, 12] : r.type === 'moderate' ? [7] : [];
      if (checks.includes(elapsed)) {
        const prot = drainProtection(s);
        const p = r.type === 'heavy' ? 0.2 : 0.035;
        let hit = null, count = 0;
        for (const b of s.buildings) {
          if (!active(b) || b.flooded > 0 || ['reservoir', 'recharge', 'harvester', 'intake'].includes(b.type)) continue;
          const low = Math.abs(centre(b).x - riverCenter(Math.round(centre(b).y))) < 9 ? 1.5 : 1;
          if (rnd(s) < p * low * (1 - prot(b) * 0.96)) {
            b.flooded = rint(s, 7, 12); b.cond = Math.max(5, b.cond - rint(s, 7, 14)); s.pollution += 0.45; hit = hit || b; count++;
          }
        }
        if (count) { r.floods += count; note(s, 'shortage', 'bad', count + (count > 1 ? ' buildings flooded' : ' building flooded'), 'Poor drainage. Storm drains nearby would prevent this.', { b: hit.id }, 'flood', 4); }
      }
      r.left--;
      if (r.left <= 0) {
        note(s, 'rain', 'good', 'Rain has passed', (working(s, 'harvester').length ? Math.round(r.caught) + ' kL harvested.' : 'No harvesters yet, so no rain was stored.') + (working(s, 'recharge').length ? ' Recharge continues over the coming days.' : ' A Recharge Pit would send more of it underground.'), { b: (working(s, 'harvester')[0] || hq(s)).id });
        s.rain = null;
      }
    } else {
      s.river = Math.max(effect(s, 'drought') ? 0.5 : 0.4, s.river - (effect(s, 'drought') ? 0.003 : s.river > 0.82 ? 0.0009 : 0));
      if (!effect(s, 'drought') && s.river < 0.82) s.river += 0.0022;
    }
    // slow aquifer recharge
    const seep = s.gw.pending * 0.012;
    s.gw.pending -= seep;
    s.gw.level = Math.min(s.gw.cap, s.gw.level + seep + (effect(s, 'drought') ? 6 : 18) / 24);
  }

  /* ---------- incidents ---------- */
  function breakLine(s, kind) {
    const nets = networks(s); const tiles = [];
    const fed = new Set(s.buildings.filter(active).map(b => (kind === 'pipe' ? nets.w : nets.sw).of(b)));
    for (let i = 0; i < N * N; i++) if (s[kind][i] && !s.leaks[kind[0] + i] && fed.has((kind === 'pipe' ? nets.w : nets.sw).find(i))) tiles.push(i);
    if (!tiles.length) return false;
    const i = pick(s, tiles), x = i % N, y = (i / N) | 0;
    const seen = kind === 'pipe' || working(s, 'pollution').length > 0;
    s.leaks[kind[0] + i] = { kind, i, age: 0, seen };
    if (kind === 'pipe') note(s, 'pipe', 'bad', 'Broken water main', 'Water is spraying out and being wasted. Repair it soon.', { x, y });
    else if (seen) note(s, 'sewage', 'bad', 'Sewage leak detected', 'The Pollution Centre located a broken sewer. It is contaminating water sources.', { x, y });
    return true;
  }

  const EVENT_NAMES = { drought: 'Drought', storm: 'Heavy rainfall', breakdown: 'Treatment plant breakdown', sewleak: 'Sewer leakage', gwdrop: 'Groundwater depletion', spill: 'Pollution incident', surge: 'Population surge', hospital: 'Hospital emergency', campaign: 'Conservation campaign' };

  function fireEvent(s, type) {
    const intake = ofType(s, 'intake')[0];
    if (type === 'drought') {
      const days = rint(s, 4, 6); s.effects.push({ type: 'drought', left: days * 24 }); s.lastDrought = s.day;
      s.river = Math.max(0.52, s.river - 0.16);
      note(s, 'event', 'bad', 'Drought declared', 'River levels will fall and demand will rise for about ' + days + ' days.', intake ? { b: intake.id } : null);
    } else if (type === 'storm') {
      if (s.rain) return false;
      startRain(s, 'heavy', true);
    } else if (type === 'breakdown') {
      const w = working(s, 'wtp'); if (!w.length) return false;
      const b = pick(s, w); b.cond = Math.max(12, b.cond - rint(s, 42, 55));
      note(s, 'event', 'bad', 'Treatment plant breakdown', 'A filter pump failed. Output is reduced until you repair the plant.', { b: b.id });
    } else if (type === 'sewleak') {
      if (!breakLine(s, 'sewer')) return false;
      if (rnd(s) < 0.4) breakLine(s, 'sewer');
    } else if (type === 'gwdrop') {
      const w = ofType(s, 'well')[0];
      s.gw.level = Math.max(s.gw.cap * 0.05, s.gw.level - s.gw.cap * 0.09);
      note(s, 'groundwater', 'bad', 'Aquifer drawdown', 'Unlicensed borewells nearby have lowered the water table by 9%.', w ? { b: w.id } : null);
    } else if (type === 'spill') {
      s.pollution += working(s, 'pollution').length ? 8 : 14;
      s.spill = { x: 35.5, y: rint(s, 14, 25), left: 48 };
      note(s, 'pollution', 'bad', 'Pollution incident on the river', 'An industrial discharge has entered the water.', { x: s.spill.x, y: s.spill.y });
    } else if (type === 'surge') {
      const added = [];
      const want = rint(s, 2, 3);
      const spots = [];
      for (let y = 2; y < N - 3; y++) for (let x = 2; x < N - 3; x++) {
        if (canPlace(s, 'house', x, y, true).ok && touches(s, { type: 'house', x, y }, 'pipe')) spots.push([x, y]);
      }
      while (added.length < want && spots.length) {
        const [x, y] = spots.splice(Math.floor(rnd(s) * spots.length), 1)[0];
        if (canPlace(s, 'house', x, y, true).ok) added.push(makeBuilding(s, 'house', x, y, false));
      }
      s.effects.push({ type: 'surge', left: 96 });
      const t = added[0] || ofType(s, 'apartment')[0] || hq(s);
      note(s, 'event', 'warn', 'Sudden population increase', 'New families have arrived' + (added.length ? ', with ' + added.length + ' new houses' : '') + '. Home water demand is up for 4 days.', { b: t.id });
    } else if (type === 'hospital') {
      const w = working(s, 'hospital'); if (!w.length) return false;
      s.effects.push({ type: 'hospital', left: 48, got: 0, need: 0, id: w[0].id });
      note(s, 'shortage', 'bad', 'Hospital needs emergency water', 'Demand there has tripled for two days. Meet it for a city grant.', { b: w[0].id });
    } else if (type === 'campaign') {
      if (effect(s, 'campaign')) return false;
      s.effects.push({ type: 'campaign', left: 96, cut: 0.14 });
      note(s, 'conservation', 'good', 'Community saves water', 'Residents started a conservation drive. Demand falls 14% for 4 days.', { b: hq(s).id });
    }
    s.lastEvent = type;
    if (s.campaign) { s.campaign.events = s.campaign.events || {}; s.campaign.events[type] = true; }
    s.rev++;
    return true;
  }

  function randomEvent(s) {
    const pool = [['drought', 12], ['storm', 8], ['breakdown', 11], ['sewleak', 14], ['gwdrop', 8], ['spill', 10], ['surge', 9], ['hospital', 10], ['campaign', 9]]
      .filter(([t]) => t !== s.lastEvent && !(t === 'drought' && (s.day < 8 || s.day - s.lastDrought < 11)) && !(t === 'surge' && s.day < 6));
    let tot = pool.reduce((a, p) => a + p[1], 0), r = rnd(s) * tot;
    for (const [t, w] of pool) { r -= w; if (r <= 0) return fireEvent(s, t); }
    return false;
  }

  /* ---------- the clock ---------- */
  function step(s) {
    if (s.over) return;
    s.hour++;
    if (s.hour >= 24) { endDay(s); s.hour = 0; s.day++; if (s.over) return; startDay(s); }

    for (const b of s.buildings) {
      if (b.build > 0) { b.build--; if (b.build === 0) { s.rev++; note(s, 'upgrade', 'good', def(b).name + ' is ready', 'Construction finished.', { b: b.id }); } }
      else if (b.upg > 0) { b.upg--; if (b.upg === 0) { b.level++; b.cond = 100; s.rev++; note(s, 'upgrade', 'good', 'Upgrade complete', def(b).name + ' reached level ' + b.level + '.', { b: b.id }); } }
      if (b.flooded > 0) b.flooded--;
    }
    rainTick(s);
    const w = waterTick(s, false);

    // effects
    for (const e of s.effects) {
      e.left--;
      if (e.type === 'hospital') { const b = s.buildings.find(q => q.id === e.id); if (b) { e.got += b.got; e.need += b.need; } }
      if (e.left <= 0) {
        if (e.type === 'drought') note(s, 'event', 'good', 'Drought has ended', 'River levels will recover gradually.', null);
        if (e.type === 'hospital') {
          const ok = e.need > 0 && e.got / e.need > 0.9;
          if (ok) { s.money += 700; s.dayAcc.income += 700; note(s, 'conservation', 'good', 'Hospital emergency met', 'The city awarded a $700 grant.', { b: e.id }); }
          else { s.happiness -= 9; s.health += 12; note(s, 'shortage', 'bad', 'Hospital ran short', 'Public trust and health suffered.', { b: e.id }); }
        }
      }
    }
    s.effects = s.effects.filter(e => e.left > 0);
    if (s.spill && --s.spill.left <= 0) s.spill = null;

    // leaks age; hidden sewer leaks eventually get reported
    const hasPC = working(s, 'pollution').length > 0;
    for (const k in s.leaks) {
      const l = s.leaks[k]; l.age++;
      if (!l.seen && (hasPC || l.age >= 30)) { l.seen = true; note(s, 'sewage', 'bad', 'Sewage leak found', hasPC ? 'The Pollution Centre located a broken sewer.' : 'Residents report a foul smell from a broken sewer.', { x: l.i % N, y: (l.i / N) | 0 }); }
    }
    // pollution removal
    s.pollution += working(s, 'farm').length * 0.16 / 24 + working(s, 'factory').length * 0.24 / 24;
    let removal = 1.15 + s.pollution * 0.013;
    for (const p of working(s, 'pollution')) { removal += output(p); }
    s.pollution = clamp(s.pollution - removal / 24, 0, 100);
    s.gw.contam = clamp(s.gw.contam - (0.8 + working(s, 'pollution').length * 2) / 24, 0, 100);

    // happiness and health
    let res = 0, sat = 0, flooded = 0, homes = 0;
    for (const b of s.buildings) {
      if (!active(b) || def(b).kind !== 'home') continue;
      const n = def(b).residents[b.level - 1]; res += n; sat += n * b.sat; homes++; if (b.flooded) flooded++;
    }
    sat = res ? sat / res : 1;
    const civ = t => { const l = working(s, t); return l.length ? l.reduce((a, b) => a + b.sat, 0) / l.length : 0; };
    const school = civ('school'), hosp = civ('hospital');
    let hap = 70 - (1 - sat) * 130 - Math.max(0, s.pollution - 15) * 0.65 - (homes ? flooded / homes : 0) * 40 + school * 8 + hosp * 8;
    if (s.rationing) hap -= 11;
    if (effect(s, 'drought')) hap -= 4;
    if (effect(s, 'campaign')) hap += 4;
    s.happiness = clamp(s.happiness + (clamp(hap, 0, 100) - s.happiness) * 0.055, 0, 100);
    const risk = s.pollution * 0.75 + (1 - sat) * 65 + (1 - hosp) * 15 + s.gw.contam * 0.15;
    s.health = clamp(s.health + (clamp(risk, 0, 100) - s.health) * 0.05, 0, 100);

    alerts(s, w);
    objectives(s);

    // defeat
    const stored = storedWater(s), ratio = w.demand > 0 ? w.delivered / w.demand : 1;
    if (stored < 5 && ratio < 0.65) {
      s.dryHours++;
      if (s.dryHours === 1 || s.dryHours === 9) note(s, 'shortage', 'bad', 'THE CITY IS RUNNING DRY', 'Storage is empty. Restore supply within ' + (18 - s.dryHours) + ' hours or you will be dismissed.', { b: (ofType(s, 'reservoir')[0] || hq(s)).id });
      if (s.dryHours >= 18) s.over = { win: false, reason: 'dry' };
    } else s.dryHours = Math.max(0, s.dryHours - 2);
    if (s.pollution >= 85) {
      s.toxHours++;
      if (s.toxHours === 1) note(s, 'pollution', 'bad', 'TOXIC POLLUTION LEVEL', 'Bring pollution below 85 within a day or the city will be evacuated.', { x: 35.5, y: 24 });
      if (s.toxHours >= 24 || s.pollution >= 99.5) s.over = { win: false, reason: 'toxic' };
    } else s.toxHours = Math.max(0, s.toxHours - 2);
  }

  function alerts(s, w) {
    const ratio = w.demand > 0 ? w.delivered / w.demand : 1;
    const dry = s.buildings.filter(b => active(b) && b.need > 0 && b.sat < 0.7);
    if (dry.length) {
      const b = dry.find(q => q.type === 'hospital') || dry[0];
      const unplugged = !b.pwater;
      note(s, 'shortage', 'bad', unplugged ? def(b).name + ' has no water connection' : 'Water shortage',
        unplugged ? 'Lay a water main next to it.' : dry.length + ' building(s) are not getting enough water.', { b: b.id }, unplugged ? 'nopipe' + b.id : 'short', unplugged ? 72 : 14);
    }
    const st = storedWater(s), cap = storageCap(s);
    if (cap && st / cap < 0.2 && ratio >= 0) { const r = ofType(s, 'reservoir')[0]; note(s, 'shortage', 'warn', 'Reservoir below 20%', 'Increase supply or reduce demand.', r ? { b: r.id } : null, 'lowres', 30); }
    const g = s.gw.level / s.gw.cap, wl = ofType(s, 'well')[0], wt = wl ? { b: wl.id } : null;
    if (g < 0.15) note(s, 'groundwater', 'bad', 'Groundwater critical', 'Over-pumping is collapsing the aquifer. Cut pumping now.', wt, 'gwcrit', 24);
    else if (g < 0.35) note(s, 'groundwater', 'warn', 'Groundwater running low', 'Pumps are losing efficiency. Add recharge pits or pump less.', wt, 'gwlow', 36);
    for (const t of [35, 60]) if (s.pollution > t) { const p = ofType(s, 'pollution')[0]; note(s, 'pollution', t > 50 ? 'bad' : 'warn', 'Pollution above ' + t, 'Treat all sewage, fix sewer leaks and run a Pollution Control Centre.', p ? { b: p.id } : { x: 35.5, y: 29 }, 'poll' + t, 48); }
    for (const b of s.buildings) if (active(b) && def(b).kind === 'water' && b.cond < 40) note(s, 'event', 'warn', def(b).name + ' needs repair', 'Condition is ' + Math.round(b.cond) + '%. Output is reduced.', { b: b.id }, 'cond' + b.id, 48);
  }

  function award(s, id, title, text, money, target) {
    if (s.ach[id]) return;
    s.ach[id] = s.day; s.money += money; s.dayAcc.income += money;
    note(s, 'conservation', 'good', title, text + ' +$' + money, target || { b: hq(s).id });
  }
  function objectives(s) {
    const has = t => working(s, t).length > 0;
    const test = {
      leak: () => !s.leaks['p' + idx(17, 22)],
      stp: () => working(s, 'stp').some(b => b.psewer),
      harvest: () => working(s, 'harvester').some(b => b.pwater),
      recharge: () => has('recharge'),
      drain: () => s.drain.reduce((a, v) => a + v, 0) >= 8,
      pollution: () => has('pollution'),
      recycle: () => working(s, 'recycler').some(b => b.flow > 0)
    };
    for (const o of OBJECTIVES) if (!s.done[o.id] && test[o.id]()) {
      s.done[o.id] = s.day; s.money += o.reward; s.dayAcc.income += o.reward;
      note(s, 'conservation', 'good', 'Order completed', o.text + '. +$' + o.reward, { b: hq(s).id });
    }
    if (s.totals.rain >= 700) award(s, 'rain', 'Rain keeper', 'Harvested 700 kL of rainwater.', 600, working(s, 'harvester')[0] && { b: working(s, 'harvester')[0].id });
    if (s.totals.recycled >= 600) award(s, 'recycle', 'Every drop twice', 'Recycled 600 kL of water.', 700, working(s, 'recycler')[0] && { b: working(s, 'recycler')[0].id });
  }

  function startDay(s) {
    s.dayAcc = newAcc(); s.gw.usedToday = 0; s.gw.startToday = s.gw.level;
    if (s.day >= s.nextEventDay) {
      let tries = 0; while (!randomEvent(s) && tries++ < 5);
      s.nextEventDay = s.day + rint(s, 2, 4);
    }
  }

  function endDay(s) {
    const a = s.dayAcc;
    // money
    let income = 190;
    for (const b of s.buildings) if (active(b) && def(b).income) {
      const k = def(b).kind;
      const f = k === 'farm' ? b.sat * (b.flooded ? 0.3 : 1) * (s.pollution > 50 ? 0.75 : 1) : (0.35 + 0.65 * b.sat) * (0.6 + s.happiness / 180);
      income += def(b).income[b.level - 1] * f;
    }
    income += a.delivered * 0.8;
    let expense = a.river * 0.35 + a.well * 0.45 * (s.gw.level / s.gw.cap < 0.3 ? 2 : 1) + a.treated * 0.3 + a.recycled * 0.2;
    for (const b of s.buildings) if (active(b)) expense += def(b).maint[b.level - 1];
    for (let i = 0; i < N * N; i++) expense += (s.pipe[i] + s.sewer[i] + s.drain[i]) * 0.25;
    income = Math.round(income); expense = Math.round(expense);
    s.money += income - expense; a.income += income; a.expense += expense;
    if (s.money < 0) {
      s.money = Math.max(s.money, -2500);
      for (const b of s.buildings) if (def(b).kind === 'water') b.cond = Math.max(0, b.cond - 3);
      note(s, 'event', 'bad', 'Treasury is in debt', 'Unpaid maintenance is wearing down your facilities.', { b: hq(s).id }, 'debt', 48);
    }
    // wear
    const crew = hq(s) && hq(s).level >= 3;
    for (const b of s.buildings) if (active(b)) {
      const d = def(b);
      b.cond = clamp(b.cond - (d.decay || 0.35) * (0.6 + rnd(s) * 0.8), 0, 100);
      if (crew && b.cond < 55) { const c = repairCost(b); if (s.money >= c) { s.money -= c; a.expense += c; b.cond = 100; } }
    }
    if (crew) for (const k in s.leaks) if (s.leaks[k].seen && s.money >= 60) { s.money -= 60; a.expense += 60; delete s.leaks[k]; }
    // aquifer over-pumping penalty
    const g = s.gw.level / s.gw.cap;
    if (g < 0.15 && a.well > 20) { s.gw.cap = Math.max(3200, s.gw.cap * 0.985); s.happiness -= 3; note(s, 'groundwater', 'bad', 'Land subsidence', 'Over-pumping has permanently reduced aquifer capacity.', ofType(s, 'well')[0] ? { b: ofType(s, 'well')[0].id } : null, 'subside', 48); }
    // new failures
    const wet = s.rain && s.rain.type === 'heavy' ? 2 : 1;
    if (s.day >= 2 && rnd(s) < [0.2, 0.12, 0.06][s.net.pipe - 1] * wet) breakLine(s, 'pipe');
    if (s.day >= 3 && rnd(s) < [0.13, 0.08, 0.04][s.net.sewer - 1] * wet) breakLine(s, 'sewer');
    // record
    const ratio = a.demand > 0 ? a.delivered / a.demand : 1;
    const full = s.day > 1 || true;
    const sustainable = full && ratio >= 0.95 && s.pollution < 50 && g > 0.2;
    const leaks = Object.keys(s.leaks).length;
    s.hist.push({ day: s.day, demand: Math.round(a.demand), delivered: Math.round(a.delivered), produced: Math.round(a.treated + a.rain + a.recycled), river: Math.round(a.river), well: Math.round(a.well), rain: Math.round(a.rain), recycled: Math.round(a.recycled), leaked: Math.round(a.leaked), pollution: Math.round(s.pollution), gw: Math.round(g * 100), stored: Math.round(storedWater(s)), happiness: Math.round(s.happiness), income: a.income, expense: a.expense, ratio, sustainable });
    if (s.hist.length > 90) s.hist.shift();
    // conservation achievements
    s.streak.noShort = ratio >= 0.97 ? s.streak.noShort + 1 : 0;
    s.streak.noLeak = leaks === 0 ? s.streak.noLeak + 1 : 0;
    s.gw.rising = s.gw.level > s.gw.startToday ? s.gw.rising + 1 : 0;
    if (s.streak.noShort >= 7) award(s, 'week', 'A week without shortages', 'Every district stayed supplied.', 600);
    if (s.streak.noLeak >= 5) award(s, 'tight', 'Watertight', 'Five days with no leaking pipes.', 500);
    if (s.gw.rising >= 4) award(s, 'aquifer', 'Aquifer recovering', 'Groundwater rose four days running.', 700, ofType(s, 'well')[0] && { b: ofType(s, 'well')[0].id });
    if (s.pollution < 6 && s.day > 5) award(s, 'clean', 'Clear river', 'Pollution fell below 6.', 600, { x: 35.5, y: 22 });
    if (!s.freePlay) advanceCampaign(s, ratio);
  }
  const sustainCount = s => s.hist.slice(-WIN_DAYS).filter(h => h.sustainable).length;
  const population = s => s.buildings.reduce((n, b) => n + (active(b) && DEFS[b.type].residents ? DEFS[b.type].residents[b.level - 1] : 0), 0);
  function growCity(s, ratio) {
    const policy = s.campaign.growthPolicy || 'balanced';
    const options = {
      controlled: { every: 5, minRatio: 0.9, minHappiness: 65, reserve: 1000 },
      balanced: { every: 3, minRatio: 0.82, minHappiness: 55, reserve: 800 },
      rapid: { every: 1, minRatio: 0.72, minHappiness: 45, reserve: 600 }
    };
    const rule = options[policy] || options.balanced;
    if (s.day - (s.campaign.lastGrowthDay || 0) < rule.every || ratio < rule.minRatio || s.happiness < rule.minHappiness || s.money < DEFS.house.cost + rule.reserve) return false;
    const limit = mapLimit(s), candidates = [];
    for (let y = 1; y < limit - 2; y++) for (let x = 1; x < limit - 2; x++) {
      if (!canPlace(s, 'house', x, y, true).ok) continue;
      const plot = { type: 'house', x, y };
      if (touches(s, plot, 'pipe') && touches(s, plot, 'sewer')) candidates.push([x, y]);
    }
    if (!candidates.length) return false;
    candidates.sort((a, b) => {
      const dist = p => Math.min(...s.buildings.filter(q => DEFS[q.type].kind === 'home').map(q => Math.abs(q.x - p[0]) + Math.abs(q.y - p[1])));
      return dist(a) - dist(b);
    });
    const near = candidates.slice(0, Math.min(12, candidates.length));
    const [x, y] = pick(s, near);
    s.money -= DEFS.house.cost;
    makeBuilding(s, 'house', x, y, false);
    s.campaign.lastGrowthDay = s.day;
    note(s, 'event', 'info', 'New homes under construction', policy === 'rapid' ? 'Rapid expansion brings more income and water demand.' : 'A road-, water- and sewer-connected plot is being developed.', { x, y });
    return true;
  }
  function advanceCampaign(s, ratio) {
    const level = clamp(s.campaign.level || 1, 1, LEVELS.length), scenario = LEVELS[level - 1];
    s.campaign.levelDay = (s.campaign.levelDay || 1) + 1;
    s.campaign.coverageDays = ratio >= scenario.coverage ? (s.campaign.coverageDays || 0) + 1 : 0;
    growCity(s, ratio);
    const hospital = working(s, 'hospital');
    const facility = scenario.facility === 'harvester' ? working(s, 'harvester').some(b => b.pwater)
      : scenario.facility === 'stp' ? working(s, 'stp').some(b => b.psewer)
        : scenario.facility === 'recycler' ? working(s, 'recycler').some(b => b.flow > 0)
          : scenario.facility ? working(s, scenario.facility).length > 0 : true;
    const complete = s.campaign.levelDay - 1 >= scenario.days &&
      population(s) >= scenario.population &&
      s.campaign.coverageDays >= scenario.coverageDays &&
      facility &&
      (scenario.pollutionMax === undefined || s.pollution < scenario.pollutionMax) &&
      (scenario.groundwater === undefined || s.gw.level / s.gw.cap >= scenario.groundwater) &&
      (scenario.hospital === undefined || (hospital.length > 0 && hospital.every(b => b.sat >= scenario.hospital))) &&
      (!scenario.event || (s.campaign.events && s.campaign.events[scenario.event]));
    if (!complete) return;
    const reward = scenario.reward;
    const levelHistory = s.hist.slice(-scenario.days);
    const avgCoverage = levelHistory.reduce((a, h) => a + h.ratio, 0) / Math.max(1, levelHistory.length);
    const stars = avgCoverage >= 0.92 && s.happiness >= 65 && s.pollution < 40 ? 3 : avgCoverage >= 0.82 ? 2 : 1;
    s.money += reward;
    s.campaign.completed[level] = { stars, reward, population: population(s), day: s.day, days: s.campaign.levelDay - 1 };
    s.campaign.unlocked = Math.max(s.campaign.unlocked, Math.min(LEVELS.length, level + 1));
    s.over = { win: true, reason: 'level', level, reward, stars };
    note(s, 'conservation', 'good', 'Campaign objective complete', scenario.name + ' secured. Reward: $' + reward + '.', { b: hq(s).id });
  }
  const storedWater = s => s.buildings.reduce((a, b) => a + (active(b) && (b.type === 'reservoir' || b.type === 'harvester') ? b.stored : 0), 0);
  const storageCap = s => s.buildings.reduce((a, b) => a + (active(b) && (b.type === 'reservoir' || b.type === 'harvester') ? def(b).cap[b.level - 1] : 0), 0);

  function rates(s) {
    const t = { river: 0, well: 0, rain: 0, recycled: 0, treated: 0, demand: 0, delivered: 0, leaked: 0, sewage: 0, untreated: 0, fromStore: 0 };
    for (const h of s.hours) for (const k in t) t[k] += h[k];
    const f = s.hours.length ? 24 / s.hours.length : 0;
    for (const k in t) t[k] *= f;
    t.produced = t.treated + t.rain + t.recycled;
    return t;
  }

  /* ---------- player actions ---------- */
  function canPlace(s, type, x, y, free) {
    const d = DEFS[type], [w, h] = d.size;
    if (x < 0 || y < 0 || x + w > N || y + h > N) return { ok: false, why: 'Outside the city limits' };
    if (x + w > mapLimit(s) || y + h > mapLimit(s)) return { ok: false, why: 'This district unlocks in a later campaign level' };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = idx(x + i, y + j);
      if (isWater(x + i, y + j)) return { ok: false, why: 'Cannot build on the river' };
      if (s.road[k]) return { ok: false, why: 'A road is in the way' };
      if (s.pipe[k] || s.sewer[k] || s.drain[k]) return { ok: false, why: 'Pipes or drains are in the way' };
      if (buildingAt(s, x + i, y + j)) return { ok: false, why: 'Space is occupied' };
    }
    const b = { type, x, y };
    if (d.road && !touches(s, b, 'road')) return { ok: false, why: 'Needs a road beside it' };
    if (d.riverside && !footprintRing(b).some(p => isWater(p[0], p[1]))) return { ok: false, why: 'Must sit on the river bank' };
    if (d.unique && s.buildings.some(q => q.type === type)) return { ok: false, why: 'Only one allowed' };
    if (!free && s.money < d.cost) return { ok: false, why: 'Not enough money' };
    return { ok: true, cost: d.cost };
  }
  /* what still needs connecting if a building went here */
  function linkHint(s, type, x, y) {
    const b = { type, x, y }, d = DEFS[type], miss = [];
    if (!['recharge', 'pollution'].includes(type) && !touches(s, b, 'pipe')) miss.push('water main');
    if ((d.kind === 'home' || d.kind === 'civic' || type === 'stp' || type === 'recycler') && !touches(s, b, 'sewer')) miss.push('sewer line');
    return miss.length ? 'Then connect: ' + miss.join(' and ') : 'Connections in reach';
  }
  function place(s, type, x, y) {
    const c = canPlace(s, type, x, y);
    if (!c.ok) return c;
    let trees = 0; const [w, h] = DEFS[type].size;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (s.trees[idx(x + i, y + j)]) trees++;
    s.money -= c.cost;
    const b = makeBuilding(s, type, x, y, false);
    if (b.type === 'recharge' || b.type === 'harvester') b.stored = 0;
    networks(s);
    return { ok: true, b, trees };
  }
  function canTile(s, tool, x, y) {
    if (!inMap(x, y)) return false;
    if (x >= mapLimit(s) || y >= mapLimit(s)) return false;
    if (isWater(x, y)) return false;
    if (buildingAt(s, x, y)) return false;
    const k = idx(x, y);
    if (tool === 'combo') return !(s.road[k] && s.pipe[k] && s.sewer[k]);
    return !s[tool][k];
  }
  function tileCost(s, tool, x, y) {
    const k = idx(x, y);
    if (tool === 'combo') return ['road', 'pipe', 'sewer'].reduce((a, l) => a + (s[l][k] ? 0 : TILES[l].cost), 0);
    return TILES[tool].cost;
  }
  function placeTiles(s, tool, list) {
    let n = 0, spent = 0;
    for (const [x, y] of list) {
      if (!canTile(s, tool, x, y)) continue;
      const c = tileCost(s, tool, x, y);
      if (s.money < c) break;
      s.money -= c; spent += c; n++;
      const k = idx(x, y); s.trees[k] = 0;
      for (const l of tool === 'combo' ? ['road', 'pipe', 'sewer'] : [tool]) s[l][k] = 1;
    }
    if (n) { s.rev++; networks(s); objectives(s); }
    return { n, spent };
  }
  const repairCost = b => Math.ceil((100 - b.cond) / 100 * Math.max(250, def(b).cost || 3000) * 0.3);
  function repair(s, id) {
    const b = s.buildings.find(q => q.id === id); if (!b) return { ok: false, why: 'Gone' };
    if (b.cond >= 99.5) return { ok: false, why: 'Already in good shape' };
    const c = repairCost(b); if (s.money < c) return { ok: false, why: 'Not enough money' };
    s.money -= c; b.cond = 100; b.flooded = 0; s.rev++;
    return { ok: true, cost: c };
  }
  function repairLeak(s, key) {
    const l = s.leaks[key]; if (!l) return { ok: false, why: 'No leak here' };
    const c = l.kind === 'pipe' ? 60 : 80;
    if (s.money < c) return { ok: false, why: 'Not enough money' };
    s.money -= c; delete s.leaks[key]; s.rev++; objectives(s);
    return { ok: true, cost: c };
  }
  function repairAll(s) {
    let n = 0, cost = 0;
    for (const k of Object.keys(s.leaks)) if (s.leaks[k].seen) { const r = repairLeak(s, k); if (r.ok) { n++; cost += r.cost; } }
    const worn = s.buildings.filter(b => active(b) && b.cond < 65).sort((a, b) => a.cond - b.cond);
    for (const b of worn) { const r = repair(s, b.id); if (r.ok) { n++; cost += r.cost; } }
    return { n, cost };
  }
  function upgradeInfo(s, b) {
    const d = def(b);
    if (b.level >= 3) return { ok: false, why: 'Maximum level' };
    const cost = d.up[b.level - 1], hours = 8 + b.level * 4;
    if (b.build > 0) return { ok: false, why: 'Under construction', cost, hours };
    if (b.upg > 0) return { ok: false, why: 'Upgrading: ' + b.upg + 'h left', cost, hours };
    if (s.money < cost) return { ok: false, why: 'Not enough money', cost, hours };
    return { ok: true, cost, hours };
  }
  function upgrade(s, id) {
    const b = s.buildings.find(q => q.id === id); if (!b) return { ok: false, why: 'Gone' };
    const u = upgradeInfo(s, b); if (!u.ok) return u;
    s.money -= u.cost; b.upg = u.hours; return u;
  }
  function upgradeNet(s, kind) {
    const lv = s.net[kind]; if (lv >= 3) return { ok: false, why: 'Maximum level' };
    const cost = NET_UP[kind][lv - 1]; if (s.money < cost) return { ok: false, why: 'Not enough money' };
    s.money -= cost; s.net[kind]++; s.rev++;
    const name = kind === 'drain' ? 'Drainage system' : kind === 'pipe' ? 'Water pipeline network' : 'Sewer network';
    let i = s[kind].findIndex(v => v);
    note(s, 'upgrade', 'good', 'Upgrade complete', name + ' reached level ' + s.net[kind] + '.', i >= 0 ? { x: i % N, y: (i / N) | 0 } : null);
    return { ok: true, cost };
  }
  function demolishAt(s, x, y) {
    const b = buildingAt(s, x, y);
    if (b) {
      if (b.type === 'hq') return { ok: false, why: 'Headquarters cannot be removed' };
      s.buildings.splice(s.buildings.indexOf(b), 1); s.rev++;
      const back = Math.round((def(b).cost || 0) * 0.2); s.money += back;
      return { ok: true, what: def(b).name, back };
    }
    if (!inMap(x, y)) return { ok: false, why: 'Nothing here' };
    const k = idx(x, y);
    for (const l of ['drain', 'sewer', 'pipe', 'road']) if (s[l][k]) { s[l][k] = 0; delete s.leaks[l[0] + k]; s.rev++; return { ok: true, what: TILES[l].name, back: 0 }; }
    if (s.trees[k]) { if (s.money < 10) return { ok: false, why: 'Not enough money' }; s.trees[k] = 0; s.money -= 10; s.rev++; return { ok: true, what: 'Tree', back: 0 }; }
    return { ok: false, why: 'Nothing to remove' };
  }
  function campaignInfo(s) {
    const lv = hq(s) ? hq(s).level : 1;
    const cost = 500, cut = [0.15, 0.19, 0.23][lv - 1];
    if (effect(s, 'campaign')) return { ok: false, why: 'Campaign running', cost, cut };
    if (s.day < s.campaignReadyDay) return { ok: false, why: 'Ready on day ' + s.campaignReadyDay, cost, cut };
    if (s.money < cost) return { ok: false, why: 'Not enough money', cost, cut };
    return { ok: true, cost, cut };
  }
  function campaign(s) {
    const c = campaignInfo(s); if (!c.ok) return c;
    s.money -= c.cost; s.effects.push({ type: 'campaign', left: 96, cut: c.cut }); s.campaignReadyDay = s.day + 8;
    note(s, 'conservation', 'good', 'Conservation campaign launched', 'Demand falls ' + Math.round(c.cut * 100) + '% for 4 days.', { b: hq(s).id });
    return c;
  }

  function serialize(s) { return JSON.stringify(s); }
  function deserialize(txt) {
    const s = JSON.parse(txt);
    if (!s || ![1, 2, 3, SAVE_VERSION].includes(s.v) || !Array.isArray(s.buildings) || !Array.isArray(s.pipe) || !s.buildings.every(b => DEFS[b.type])) throw new Error('Unrecognised save');
    if (s.pipe.length === LEGACY_N * LEGACY_N) {
      for (const layer of ['road', 'pipe', 'sewer', 'drain', 'trees']) {
        const old = s[layer], expanded = new Array(N * N).fill(0);
        if (Array.isArray(old) && old.length === LEGACY_N * LEGACY_N) {
          for (let y = 0; y < LEGACY_N; y++) for (let x = 0; x < LEGACY_N; x++) expanded[y * N + x] = old[y * LEGACY_N + x];
        }
        s[layer] = expanded;
      }
    }
    if (!Array.isArray(s.pipe) || s.pipe.length !== N * N) throw new Error('Unrecognised save');
    if (!s.allocation) s.allocation = {
      priority: ['hospital', 'residential', 'village', 'government', 'commercial', 'farms'],
      percent: { hospital: 100, residential: 100, village: 80, government: 70, commercial: 50, farms: 60 }
    };
    if (!s.campaign) s.campaign = { level: 1, unlocked: 1, completed: {}, levelDay: 1, coverageDays: 0, events: {}, growthPolicy: 'balanced', lastGrowthDay: 0 };
    s.campaign.level = clamp(s.campaign.level || 1, 1, LEVELS.length);
    s.campaign.unlocked = clamp(s.campaign.unlocked || s.campaign.level, s.campaign.level, LEVELS.length);
    s.campaign.completed = s.campaign.completed || {};
    s.campaign.levelDay = s.campaign.levelDay || 1;
    s.campaign.coverageDays = Math.max(0, s.campaign.coverageDays || 0);
    s.campaign.events = s.campaign.events || {};
    s.campaign.growthPolicy = ['controlled', 'balanced', 'rapid'].includes(s.campaign.growthPolicy) ? s.campaign.growthPolicy : 'balanced';
    s.campaign.lastGrowthDay = s.campaign.lastGrowthDay || 0;
    s.rev = s.rev || 0;
    s.rng = s.rng || 1;
    s.v = SAVE_VERSION;
    netCache = { key: '' };
    return s;
  }

  return { N, DEFS, TILES, NET_UP, RAIN, OBJECTIVES, EVENT_NAMES, WIN_DAYS, WIN_SUSTAIN, WIN_POLL, LEVELS, ALLOCATION_KEYS,
    idx, inMap, isWater, riverCenter, mapLimit, population, createGame, step, networks, buildingAt, footprintRing, touches, condEff, output, active, effect, hq, centre,
    gwEfficiency, treatEff, riverFactor, dailyNeed, allocationCategory, drainProtection, storedWater, storageCap, rates, sustainCount, forecastLead,
    canPlace, linkHint, place, canTile, tileCost, placeTiles, repairCost, repair, repairLeak, repairAll, upgradeInfo, upgrade, upgradeNet, demolishAt, campaignInfo, campaign, fireEvent, startRain, advanceCampaign, advanceLevel, serialize, deserialize };
})();
if (typeof module !== 'undefined') module.exports = Sim;
