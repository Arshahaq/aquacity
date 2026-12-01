/* ===== interface, input and game loop ===== */
(() => {
  const $ = id => document.getElementById(id);
  const D = Sim.DEFS, N = Sim.N, idx = Sim.idx;
  const SAVE_KEY = 'aquacity.save.v1', SLOT_PREFIX = 'aquacity.save.slot.', SLOT_INDEX = 'aquacity.save.index', PREF_KEY = 'aquacity.settings', HOUR_SEC = 1.25, CLOCK_EPSILON = 1e-12;
  let S = null, speed = 1, resumeSpeed = 1, selectedSlot = 1, acc = 0, last = 0, uiAt = 0, seenDay = 0, memorySave = null, storageOk = true, overShown = false, startedCampaign = false;
  let prefs = { speed: 1, growthPolicy: 'balanced', reducedMotion: false };
  try { const storedPrefs = JSON.parse(localStorage.getItem(PREF_KEY) || 'null'); if (storedPrefs) prefs = { speed: [0, 1, 2, 4].includes(storedPrefs.speed) ? storedPrefs.speed : 1, growthPolicy: ['controlled', 'balanced', 'rapid'].includes(storedPrefs.growthPolicy) ? storedPrefs.growthPolicy : 'balanced', reducedMotion: !!storedPrefs.reducedMotion }; } catch (e) { storageOk = false; }
  let settingsBack = 'main-menu';
  const ui = { menu: null, waterTab: 'build', tool: null, alertsShut: window.innerWidth < 720, alertsBig: false, dockShut: window.innerWidth < 720, modal: null, armed: null, touchPlace: null };
  const view = Render.view;

  const ICON = {
    drop: '<path d="M12 2c4 5.2 7 8.9 7 12.5A7 7 0 0 1 5 14.5C5 10.9 8 7.2 12 2z"/>',
    up: '<path d="M12 3l8 9h-5v9H9v-9H4z"/>', down: '<path d="M12 21l-8-9h5V3h6v9h5z"/>',
    ground: '<path d="M3 5h18v3H3zm0 6c3-2 6 2 9 0s6 2 9 0v3c-3 2-6-2-9 0s-6-2-9 0zm0 7h18v3H3z"/>',
    face: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zM8.500 8a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zm7 0a1.600 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM7 14c1 2.6 2.800 4 5 4s4-1.4 5-4z" fill-rule="evenodd"/>',
    haz: '<path d="M12 2l11 19H1zm-1.300 7v6h2.600V9zm0 7.500V19h2.600v-2.500z" fill-rule="evenodd"/>',
    coin: '<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1 4v1.3C9.200 7.700 8 8.800 8 10.4c0 3.300 6 2.3 6 4.1 0 1.300-2.700 1.5-5.500.2V17c.8.400 1.600.6 2.500.7V19h2v-1.4c1.900-.4 3-1.5 3-3.100 0-3.400-6-2.5-6-4.2 0-1.2 2.400-1.4 4.700-.4V7.6A8 8 0 0 0 13 7.2V6z" fill-rule="evenodd"/>',
    cal: '<path d="M6 2h3v3h6V2h3v3h3v17H3V5h3zm-.5 8v9.5h13V10z" fill-rule="evenodd"/>',
    pause: '<path d="M6 4h4v16H6zm8 0h4v16h-4z"/>', play: '<path d="M7 4l13 8-13 8z"/>', ff: '<path d="M2 5l10 7-10 7zm10 0l10 7-10 7z"/>', fff: '<path d="M1 6l8 6-8 6zm7 0l8 6-8 6zm7 0l8 6-8 6z"/>',
    menu: '<path d="M3 5h18v3H3zm0 5.500h18v3H3zM3 16h18v3H3z"/>',
    bell: '<path d="M12 2a2 2 0 0 1 2 2.200c3 .8 4.500 3.300 4.500 6.300 0 4 1 5.500 2.500 6.500v2H3v-2c1.500-1 2.500-2.500 2.500-6.500 0-3 1.500-5.500 4.500-6.300A2 2 0 0 1 12 2zm-3 18h6a3 3 0 0 1-6 0z"/>',
    house: '<path d="M12 3l10 8.500h-3V21h-5v-6h-4v6H5v-9.500H2z"/>',
    pipe: '<path d="M2 4h4v2h7a5 5 0 0 1 5 5v7h2v4h-8v-4h2v-7a1 1 0 0 0-1-1H6v2H2z"/>',
    tank: '<path d="M12 1c3 3.6 5 6 5 8.500a5 5 0 0 1-10 0C7 7 9 4.600 12 1zM3 17c3-2 6 2 9 0s6 2 9 0v4c-3 2-6-2-9 0s-6-2-9 0z"/>',
    upg: '<path d="M12 2l9 9h-5v5H8v-5H3zM8 18h8v4H8z"/>',
    dozer: '<path d="M3 8h8l2 6h3v-3h2v6h4v3H2v-5h1zm2 2v4h5.500L9.200 10z" fill-rule="evenodd"/>',
    eye: '<path d="M12 5c6 0 10 7 10 7s-4 7-10 7-10-7-10-7 4-7 10-7zm0 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" fill-rule="evenodd"/>',
    target: '<path d="M11 1h2v3.100A8 8 0 0 1 19.900 11H23v2h-3.100A8 8 0 0 1 13 19.900V23h-2v-3.100A8 8 0 0 1 4.100 13H1v-2h3.100A8 8 0 0 1 11 4.100zm1 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 3.500a2.500 2.5 0 1 1 0 5 2.500 2.500 0 0 1 0-5z" fill-rule="evenodd"/>',
    wrench: '<path d="M14.500 2a6 6 0 0 1 5.800 7.600L22 11l-2.500.5-1.700-2.100-3.200-.4-.4-3.200L12.600 4a6 6 0 0 1 1.900-2zM11 9.500l3.500 3.500-8 8.500a2.500 2.500 0 0 1-3.5-3.500z"/>',
    rain: '<path d="M7 14a5 5 0 0 1-.5-9.970A6.500 6.500 0 0 1 19 6.500 4 4 0 0 1 18 14zm0 2l-2 6h2.500l2-6zm6 0l-2 6h2.500l2-6zm6 0l-2 6h2.500l2-6z"/>',
    sun: '<path d="M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM11 1h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM4.200 2.800L7 5.6 5.600 7 2.800 4.200zM18.400 17l2.800 2.8-1.400 1.400L17 18.400zM17 5.600l2.800-2.800 1.4 1.4L18.400 7zM2.800 19.800L5.600 17 7 18.400l-2.800 2.800z"/>',
    moon: '<path d="M14 2a10 10 0 1 0 8 14A8.500 8.500 0 0 1 14 2z"/>'
  };
  const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f0 = v => Math.round(v).toLocaleString('en-US');
  const money = v => (v < 0 ? '−$' : '$') + f0(Math.abs(v));
  const tone = (v, warnAt, badAt, invert) => (invert ? (v >= badAt ? 'bad' : v >= warnAt ? 'warn' : 'good') : (v <= badAt ? 'bad' : v <= warnAt ? 'warn' : 'good'));

  /* update the DOM in place so buttons survive live refreshes */
  function morph(el, html) {
    const t = document.createElement('template'); t.innerHTML = html;
    sync(el, t.content);
  }
  function sync(a, b) {
    const an = [...a.childNodes], bn = [...b.childNodes];
    for (let i = 0; i < bn.length; i++) {
      const x = an[i], y = bn[i];
      if (!x) { a.appendChild(y.cloneNode(true)); continue; }
      if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.dataset && (x.dataset.key || '') !== (y.dataset.key || ''))) { a.replaceChild(y.cloneNode(true), x); continue; }
      if (x.nodeType === 3) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
      for (const at of [...x.attributes]) if (!y.hasAttribute(at.name) && !(x.nodeName === 'CANVAS')) x.removeAttribute(at.name);
      for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value) { x.setAttribute(at.name, at.value); if (x.nodeName === 'INPUT' && at.name === 'value' && document.activeElement !== x) x.value = at.value; }
      if (x.nodeName !== 'CANVAS') sync(x, y);
    }
    for (let i = an.length - 1; i >= bn.length; i--) a.removeChild(an[i]);
  }
  function paintIcons(root) { for (const c of root.querySelectorAll('canvas[data-art]')) if (c.dataset.drawn !== c.dataset.art) { Art.icon(c, c.dataset.art); c.dataset.drawn = c.dataset.art; } }

  let toastT = 0;
  function toast(msg) { const el = $('toast'); el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (el.hidden = true), 2300); }

  /* ---------- HUD ---------- */
  function renderHud() {
    const r = Sim.rates(S), stored = Sim.storedWater(S), cap = Sim.storageCap(S), g = S.gw.level / S.gw.cap;
    const level = Sim.LEVELS[S.campaign.level - 1];
    const short = r.demand > 1 && r.delivered / r.demand < 0.92;
    const coverage = r.demand > 0 ? r.delivered / r.demand : 1;
    const scarcity = coverage >= 0.9 ? 'Normal supply' : coverage >= 0.75 ? 'Mild shortage' : coverage >= 0.5 ? 'Severe shortage' : 'Emergency';
    const scarcityColor = coverage >= 0.9 ? 'good' : coverage >= 0.75 ? 'warn' : 'bad';
    const hr = String(S.hour).padStart(2, '0') + ':00';
    const wIcon = S.rain ? 'rain' : (S.hour >= 19 || S.hour < 6) ? 'moon' : 'sun';
    const sky = S.rain ? Sim.RAIN[S.rain.type].name : Sim.effect(S, 'drought') ? 'Drought' : S.nextRain && S.nextRain.announced ? 'Rain day ' + S.nextRain.day : 'Clear';
    const stat = (key, icon, label, value, extra = '', alarm = false, tip = '') => `<div class="stat panel${alarm ? ' alarm' : ''}" data-key="${key}" title="${tip}"><span class="med">${ic(icon)}</span><div><small>${label}</small><b>${value}</b>${extra}</div></div>`;
    const meter = (f, col) => `<div class="meter"><i style="width:${Math.round(Math.max(0, Math.min(1, f)) * 100)}%;background:${col}"></i></div>`;
    const C = { good: 'var(--good)', warn: 'var(--warn)', bad: 'var(--bad)' };
    morph($('stats'),
      stat('day', wIcon, esc(sky), `Day ${S.day} <em>${hr}</em>`, meter(S.hour / 24, '#ffd877'), false, 'Current day and weather') +
      stat('level', 'house', `Player Level ${S.campaign.level}`, esc(level.name), meter(Sim.population(S) / level.population, '#ffd877'), false, `${level.objective} Population: ${Sim.population(S)} / ${level.population}.`) +
      stat('store', 'drop', 'Clean stored', `${f0(stored)} <em>/ ${f0(cap)} kL</em>`, meter(cap ? stored / cap : 0, 'var(--water)'), S.dryHours > 0 || (cap && stored / cap < 0.1), 'Clean water held in reservoirs and rain tanks') +
      stat('prod', 'up', 'Production /day', `<span class="${r.produced + 1 >= r.demand ? 'good' : 'warn'}">${f0(r.produced)}</span> <em>kL</em>`, '', false, 'Treated, harvested and recycled water over the last 24 hours') +
      stat('use', 'down', 'Consumption /day', `<span class="${short ? 'bad' : ''}">${f0(r.delivered)}</span> <em>/ ${f0(r.demand)} kL</em>`, '', short, 'Water delivered compared with water demanded') +
      stat('crisis', 'haz', 'Scarcity stage', `<span class="${scarcityColor}">${scarcity}</span> <em>${Math.round(coverage * 100)}% met</em>`, meter(coverage, C[scarcityColor]), coverage < 0.5, 'City-wide water supply stage') +
      stat('gw', 'ground', 'Groundwater', `<span class="${tone(g * 100, 35, 15)}">${Math.round(g * 100)}%</span> <em>${f0(S.gw.level)} kL</em>`, meter(g, C[tone(g * 100, 35, 15)]), g < 0.15, 'Aquifer reserve') +
      stat('hap', 'face', 'Happiness', `<span class="${tone(S.happiness, 55, 35)}">${Math.round(S.happiness)}%</span>`, meter(S.happiness / 100, C[tone(S.happiness, 55, 35)]), false, 'City happiness. Health risk: ' + Math.round(S.health) + '%') +
      stat('poll', 'haz', 'Pollution', `<span class="${tone(S.pollution, 35, 60, true)}">${Math.round(S.pollution)}%</span>`, meter(S.pollution / 100, C[tone(S.pollution, 35, 60, true)]), S.pollution >= 75, 'Defeat if it stays at 85% for a day') +
      stat('money', 'coin', 'Money', `<span class="${S.money < 0 ? 'bad' : ''}">${money(S.money)}</span>`, '', false, 'Income arrives at midnight'));
    const b = (v, n, label) => `<button class="btn sm${speed === v ? ' on' : ''}" data-act="speed" data-v="${v}" title="${label}" aria-label="${label}" aria-pressed="${speed === v}">${ic(n)}</button>`;
    morph($('clock'), b(0, 'pause', 'Pause (Space)') + b(1, 'play', 'Normal speed (1)') + b(2, 'ff', 'Double speed (2)') + b(4, 'fff', 'Four times speed (3)') + `<button class="btn sm" data-act="menu" aria-label="Game menu">${ic('menu')} Menu</button>`);
    document.documentElement.style.setProperty('--hudh', Math.round($('hud').offsetHeight) + 'px');
  }

  function renderMandate() {
    const level = S.campaign.level || 1, scenario = Sim.LEVELS[level - 1], served = Math.min(scenario.days, S.campaign.levelDay - 1);
    const residents = Sim.population(S), coverage = S.campaign.coverageDays || 0;
    morph($('mandate'), `<h3>Level ${level} · ${esc(scenario.name)}</h3>
      <p>${S.freePlay ? 'Campaign complete. The city is yours to manage.' : esc(scenario.objective)}</p>
      <div class="row"><span>Level days</span><b>${served} / ${scenario.days}</b></div>
      <div class="meter"><i style="width:${Math.min(100, served / scenario.days * 100)}%;background:#ffd877"></i></div>
      <div class="row"><span>Population</span><b>${residents} / ${scenario.population}</b></div>
      <div class="row"><span>Water demand challenge</span><b>${scenario.demandTarget} kL/day</b></div>
      <div class="row"><span>Supply streak</span><b>${coverage} / ${scenario.coverageDays} days</b></div>
      <div class="row"><span>Growth policy</span><b>${esc(S.campaign.growthPolicy || 'balanced')}</b></div>
      <div class="order">Unlocked districts: ${Sim.mapLimit(S)} × ${Sim.mapLimit(S)} tiles · Next level: ${level < Sim.LEVELS.length ? esc(Sim.LEVELS[level].name) : 'Final level'}</div>`);
  }

  /* ---------- notifications ---------- */
  const NOTE_ICON = { rain: 'rain', shortage: 'drop', pipe: 'wrench', sewage: 'pipe', pollution: 'haz', groundwater: 'ground', upgrade: 'upg', conservation: 'face', event: 'bell' };
  let noteSig = '';
  function renderAlerts(force) {
    const unread = S.notes.filter(n => !n.read).length;
    $('alerts').className = 'panel' + (ui.alertsShut ? ' shut' : '') + (ui.alertsBig ? ' big' : '');
    morph($('alertsHead'), `${ic('bell')}<span class="grow">Alerts</span>${unread ? `<span class="pill">${unread}</span>` : ''}<span aria-hidden="true">${ui.alertsShut ? '▸' : '▾'}</span>`);
    $('alertsHead').setAttribute('aria-expanded', String(!ui.alertsShut));
    $('alertsSize').textContent = ui.alertsBig ? 'Show less' : 'Show more';
    const list = S.notes.slice(0, ui.alertsBig ? 40 : 12);
    const sig = list.map(n => n.id + (n.read ? 'r' : '')).join(',');
    if (sig === noteSig && !force) return; noteSig = sig;
    morph($('noteList'), list.map(n => `<button class="note ${n.sev}${n.read ? '' : ' unread'}" data-act="note" data-id="${n.id}" data-key="n${n.id}"><span class="dot">${ic(NOTE_ICON[n.type] || 'bell')}</span><span><strong>${esc(n.title)}</strong><span>${esc(n.text)}</span><time>Day ${n.day}, ${String(n.hour).padStart(2, '0')}:00${n.target ? ' · tap to locate' : ''}</time></span></button>`).join(''));
  }
  function locate(u, v, h) { Render.focus(u, v, Math.max(Render.cam.z, 1.15)); view.mark = { u, v, h, until: performance.now() / 1000 + 6 }; }
  function selectBuilding(b, move) {
    view.selected = { kind: 'b', id: b.id }; ui.dockShut = false;
    if (move) { const c = Sim.centre(b); locate(c.x, c.y, Art.HEIGHT[b.type]); }
  }
  function openNote(id) {
    const n = S.notes.find(q => q.id === id); if (!n) return;
    n.read = true; setTool(null); closeMenu();
    if (n.target) {
      if (n.target.b) { const b = S.buildings.find(q => q.id === n.target.b); if (b) selectBuilding(b, true); else toast('That building is no longer there'); }
      else {
        const x = Math.floor(n.target.x), y = Math.floor(n.target.y);
        locate(n.target.x + 0.5, n.target.y + 0.5, 20);
        const b = Sim.buildingAt(S, x, y); view.selected = b ? { kind: 'b', id: b.id } : { kind: Sim.isWater(x, y) ? 'river' : 'tile', x, y }; ui.dockShut = false;
      }
    }
    if (window.innerWidth < 720) ui.alertsShut = true;
    refresh(true);
  }

  /* ---------- toolbar & flyout ---------- */
  const RAIL = [['buildings', 'house', 'Buildings'], ['infra', 'pipe', 'Infrastructure'], ['water', 'tank', 'Water management'], ['upgrades', 'upg', 'Upgrades']];
  function renderRail() { morph($('rail'), RAIL.map(([k, i, l]) => `<button class="tool panel${ui.menu === k ? ' on' : ''}" data-act="rail" data-v="${k}" aria-pressed="${ui.menu === k}">${ic(i)}<span>${l}</span></button>`).join('')); }
  const card = (key, name, cost, sub) => `<button class="card${ui.tool === key ? ' on' : ''}${cost > S.money ? ' poor' : ''}" data-act="pick" data-v="${key}" data-key="c${key}" title="${esc((D[key] || Sim.TILES[key] || { desc: 'Remove buildings, lines and trees.' }).desc)}"><canvas data-art="${key}" width="256" height="168"></canvas><strong>${esc(name)}</strong><span class="cost">${sub || money(cost)}</span></button>`;
  function renderFlyout() {
    const el = $('flyout');
    if (!ui.menu) { el.hidden = true; return; }
    el.hidden = false;
    const head = t => `<div class="dockhead"><h3>${t}</h3><button class="x" data-act="close-menu" aria-label="Close panel">✕</button></div>`;
    let html = '';
    if (ui.menu === 'buildings') {
      html = head('Buildings') + `<div class="scroll" data-key="s-b"><div class="cards"><p class="blurb">Homes and farms earn money and use water. Place them beside roads, water mains and sewers.</p>` + Object.keys(D).filter(k => D[k].cat === 'buildings').map(k => card(k, D[k].name, D[k].cost)).join('') + `</div></div>`;
    } else if (ui.menu === 'infra') {
      html = head('Infrastructure') + `<div class="scroll" data-key="s-i"><div class="cards"><p class="blurb">Drag on the map to draw a line. A Street Bundle lays road, water main and sewer together.</p>` + Object.entries(Sim.TILES).map(([k, t]) => card(k, t.name, t.cost, '$' + t.cost + ' a tile')).join('') + card('bulldoze', 'Demolish', 0, 'Remove') + `</div></div>`;
    } else if (ui.menu === 'water') {
      html = head('Water management') + `<div class="seg"><button class="btn sm${ui.waterTab === 'build' ? ' on' : ''}" data-act="wtab" data-v="build">Facilities</button><button class="btn sm${ui.waterTab === 'allocation' ? ' on' : ''}" data-act="wtab" data-v="allocation">Allocation</button><button class="btn sm${ui.waterTab === 'control' ? ' on' : ''}" data-act="wtab" data-v="control">Controls</button><button class="btn sm${ui.waterTab === 'orders' ? ' on' : ''}" data-act="wtab" data-v="orders">Orders</button></div>`;
      if (ui.waterTab === 'build') html += `<div class="scroll" data-key="s-wb"><div class="cards">` + Object.keys(D).filter(k => D[k].cat === 'water' && !D[k].unique).map(k => card(k, D[k].name, D[k].cost)).join('') + `</div></div>`;
      else if (ui.waterTab === 'allocation') {
        const names = { hospital: 'Hospital', residential: 'Residential city', village: 'Village', government: 'Government & school', commercial: 'Commercial areas', farms: 'Farms' };
        const rows = Sim.ALLOCATION_KEYS.map((category, i) => {
          const list = S.buildings.filter(b => Sim.active(b) && Sim.allocationCategory(b) === category);
          const requested = list.reduce((a, b) => a + Sim.dailyNeed(S, b), 0);
          const actual = list.reduce((a, b) => a + (b.need || 0) * (b.sat != null ? b.sat : 1), 0);
          const percent = S.allocation.percent[category];
          const allocated = requested * percent / 100;
          const fulfilled = requested > 0 ? Math.max(0, Math.min(1, actual / requested)) : 1;
          const shortage = Math.max(0, allocated - actual);
          const rank = S.allocation.priority.indexOf(category) + 1;
          return `<div class="ctl" data-key="a${category}"><h4><span>${names[category]}</span><span class="${shortage > 1 ? 'bad' : 'good'}">${Math.round(fulfilled * 100)}% fulfilled</span></h4>
            <p>Requested ${f0(requested)} kL · Allocated ${f0(allocated)} kL · Delivered ${f0(actual)} kL · Shortage ${f0(shortage)} kL</p>
            <div class="slider"><label for="alloc${category}">Supply limit</label><input id="alloc${category}" type="range" min="0" max="100" step="5" value="${percent}" data-allocation="${category}" aria-label="${names[category]} supply limit"><b>${percent}%</b></div>
            <div class="slider"><label for="priority${category}">Priority rank</label><select id="priority${category}" data-priority="${category}" aria-label="${names[category]} priority">${[1,2,3,4,5,6].map(n => `<option value="${n}"${rank === n ? ' selected' : ''}>${n}</option>`).join('')}</select></div></div>`;
        }).join('');
        html += `<div class="scroll" data-key="s-wa"><div class="ctl"><h4><span>Available clean water</span><b>${f0(Sim.rates(S).produced)} kL/day</b></h4><p>Sliders cap demand by area. Lower-priority areas share only the clean water left after higher-priority categories.</p></div>${rows}</div>`;
      }
      else if (ui.waterTab === 'control') {
        const c = Sim.campaignInfo(S), leaks = Object.values(S.leaks).filter(l => l.seen).length, worn = S.buildings.filter(b => Sim.active(b) && b.cond < 65).length;
        const pumps = S.buildings.filter(b => (b.type === 'well' || b.type === 'intake') && Sim.active(b));
        html += `<div class="scroll" data-key="s-wc">` + pumps.map((b, i) => `<div class="ctl" data-key="p${b.id}"><h4><span>${D[b.type].name}${pumps.filter(q => q.type === b.type).length > 1 ? ' ' + (i + 1) : ''}</span><span>${Math.round(b.setting * 100)}%</span></h4><p>${b.type === 'well' ? 'Pumping rate. Aquifer at ' + Math.round(S.gw.level / S.gw.cap * 100) + '%, efficiency ' + Math.round(Sim.gwEfficiency(S) * 100) + '%.' : 'River at ' + Math.round(Sim.riverFactor(S) * 100) + '% of normal flow.'} Drawing ${f0(b.flow * 24)} kL a day.</p><input type="range" id="pump${b.id}" min="0" max="100" step="5" value="${Math.round(b.setting * 100)}" data-pump="${b.id}" aria-label="${D[b.type].name} pumping rate"></div>`).join('') +
          `<div class="ctl"><h4>Conservation campaign</h4><p>Cuts demand by ${Math.round(c.cut * 100)}% for 4 days.</p><button class="btn sm go" data-act="campaign" aria-disabled="${!c.ok}">${c.ok ? 'Launch for $' + c.cost : esc(c.why)}</button></div>
          <div class="ctl"><h4><span>Water rationing</span><span class="${S.rationing ? 'warn' : ''}">${S.rationing ? 'On' : 'Off'}</span></h4><p>Cuts demand by 20% outside the hospital. Residents dislike it.</p><button class="btn sm${S.rationing ? ' on' : ''}" data-act="ration">${S.rationing ? 'Lift rationing' : 'Start rationing'}</button></div>
          <div class="ctl"><h4>Repair crews</h4><p>${leaks} leak(s) and ${worn} worn building(s).</p><button class="btn sm gold" data-act="repair-all" aria-disabled="${!leaks && !worn}">${ic('wrench')} Repair everything</button></div>
          <div class="ctl"><h4>Pipe view</h4><p>Fade buildings to trace blue clean mains, amber raw water and purple sewers.</p><button class="btn sm${view.overlay ? ' on' : ''}" data-act="overlay">${view.overlay ? 'Show buildings' : 'Show pipes'}</button></div></div>`;
      } else {
        html += `<div class="scroll" data-key="s-wo"><div class="ctl"><h4>Officer's orders</h4><ul class="orders">` + Sim.OBJECTIVES.map(o => `<li class="${S.done[o.id] ? 'done' : ''}"><span>${S.done[o.id] ? '✔' : '○'} ${esc(o.text)}</span><b>$${o.reward}</b></li>`).join('') + `</ul></div>
        <div class="ctl"><h4><span>Mandate</span><span>${Sim.sustainCount(S)} / ${Sim.WIN_SUSTAIN}</span></h4><p>A day is sustainable when at least 95% of demand is met, pollution is under 50% and groundwater is above 20%. Win on day 30 or later with ${Sim.WIN_SUSTAIN} such days among the last 30 and pollution under ${Sim.WIN_POLL}%.</p></div>
        <div class="ctl"><h4>Conservation awards</h4><p>${Object.keys(S.ach).length} of 7 earned. Awards pay a cash bonus.</p></div></div>`;
      }
    } else {
      const nets = [['pipe', 'Water pipeline network', 'Fewer bursts, smaller leaks'], ['sewer', 'Sewer network', 'Fewer and weaker sewage leaks'], ['drain', 'Drainage system', 'Each drain protects a wider area']];
      html = head('Upgrades') + `<div class="scroll" data-key="s-u">` + nets.map(([k, n, why]) => { const lv = S.net[k], cost = lv < 3 ? Sim.NET_UP[k][lv - 1] : 0; return `<div class="uprow" data-key="net${k}"><div><strong>${n} · Lv ${lv}</strong><small>${why}</small></div><span></span><button class="btn sm go" data-act="up-net" data-v="${k}" aria-disabled="${lv >= 3 || cost > S.money}">${lv >= 3 ? 'Max' : money(cost)}</button></div>`; }).join('') +
        [...S.buildings].sort((a, b) => (D[a.type].cat === 'water' ? 0 : 1) - (D[b.type].cat === 'water' ? 0 : 1) || a.type.localeCompare(b.type) || a.id - b.id).map(b => { const u = Sim.upgradeInfo(S, b); return `<div class="uprow" data-key="u${b.id}"><div><strong>${D[b.type].name} · Lv ${b.level}</strong><small>${b.upg ? 'Upgrading, ' + b.upg + 'h left' : b.build ? 'Under construction' : 'Condition ' + Math.round(b.cond) + '%'}</small></div><button class="btn sm" data-act="locate" data-id="${b.id}" aria-label="Locate">${ic('target')}</button><button class="btn sm go" data-act="up" data-id="${b.id}" aria-disabled="${!u.ok}">${b.level >= 3 ? 'Max' : b.upg ? '…' : money(D[b.type].up[b.level - 1])}</button></div>`; }).join('') + `</div>`;
    }
    morph(el, html); paintIcons(el);
  }
  function closeMenu() { ui.menu = null; renderRail(); renderFlyout(); }

  /* ---------- tools ---------- */
  const isLine = t => t && (Sim.TILES[t] || t === 'bulldoze');
  function setTool(t) {
    ui.tool = t; view.tool = t; view.preview = null; ui.armed = null; ui.touchPlace = null;
    $('map').classList.toggle('placing', !!t);
    if (t) view.selected = null;
    renderHint();
  }
  function renderHint() {
    const el = $('hint'), t = ui.tool;
    if (!t) { el.hidden = true; return; }
    el.hidden = false;
    let title, sub, confirm = '';
    if (t === 'bulldoze') { title = 'Demolish'; sub = ui.armed ? 'Click ' + D[ui.armed.type].name + ' again to confirm' : 'Click a building, or drag along lines to remove them'; }
    else if (Sim.TILES[t]) { title = Sim.TILES[t].name; const p = view.preview; sub = p && p.tiles ? `${p.count} tile(s) · ${money(p.cost)}${p.bad ? ' · not enough money for all' : ''}` : 'Drag to draw. Move the camera with the right button, arrow keys or two fingers.'; }
    else {
      title = D[t].name + ' · ' + money(D[t].cost);
      const p = view.preview;
      sub = p && p.type ? (p.ok ? Sim.linkHint(S, t, p.x, p.y) : p.why) : D[t].desc;
      if (ui.touchPlace && p && p.ok) confirm = `<button class="btn sm go" data-act="confirm-place">Build here</button>`;
    }
    morph(el, `<div><strong>${esc(title)}</strong><small>${esc(sub)}</small></div>${confirm}<button class="btn sm danger" data-act="cancel-tool">Done</button>`);
  }
  function previewAt(sx, sy) {
    const t = Render.tileAt(sx, sy); view.hover = t;
    const k = ui.tool; if (!k) return;
    if (D[k]) {
      const [w, h] = D[k].size, [wx, wy] = [(sx), (sy)];
      const c = Render.cam, [W, H] = Render.size(), mx = (wx - W / 2) / c.z + c.x, my = (wy - H / 2) / c.z + c.y;
      const u = (mx / 32 + my / 16) / 2, v = (my / 16 - mx / 32) / 2;
      const x = Math.round(u - w / 2), y = Math.round(v - h / 2), r = Sim.canPlace(S, k, x, y);
      view.preview = { type: k, x, y, ok: r.ok, why: r.why };
    } else if (!drag) linePreview([[t.x, t.y]]);
    renderHint();
  }
  function linePath(a, b) {
    const out = []; let x = a.x, y = a.y; const xFirst = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
    const goX = () => { while (x !== b.x) { x += Math.sign(b.x - x); out.push([x, y]); } };
    const goY = () => { while (y !== b.y) { y += Math.sign(b.y - y); out.push([x, y]); } };
    out.push([x, y]); if (xFirst) { goX(); goY(); } else { goY(); goX(); }
    return out.filter(p => Sim.inMap(p[0], p[1]));
  }
  function linePreview(list) {
    const k = ui.tool; let cost = 0, count = 0;
    const tiles = list.filter(p => Sim.inMap(p[0], p[1])).map(([x, y]) => {
      let ok;
      if (k === 'bulldoze') { const i = idx(x, y); ok = !!(S.road[i] || S.pipe[i] || S.sewer[i] || S.drain[i] || S.trees[i] || Sim.buildingAt(S, x, y)); }
      else { ok = Sim.canTile(S, k, x, y); if (ok) cost += Sim.tileCost(S, k, x, y); }
      if (ok) count++; return [x, y, ok];
    });
    view.preview = { tiles, cost, count, bad: k === 'bulldoze' || cost > S.money };
  }
  function commitLine(list) {
    const k = ui.tool;
    if (k === 'bulldoze') {
      let n = 0, what = '', why = '';
      if (list.length === 1) {
        const [x, y] = list[0], b = ui.clickedBuilding || Sim.buildingAt(S, x, y);
        if (b) {
          if (b.type === 'hq') return toast('Headquarters cannot be removed');
          if (!ui.armed || ui.armed.id !== b.id) { ui.armed = b; view.selected = { kind: 'b', id: b.id }; return renderHint(); }
          const r = Sim.demolishAt(S, b.x, b.y); ui.armed = null; view.selected = null; toast(r.ok ? `${r.what} removed. Recovered ${money(r.back)}` : r.why); return refresh(true);
        }
      }
      for (const [x, y] of list) { if (Sim.buildingAt(S, x, y)) continue; const r = Sim.demolishAt(S, x, y); if (r.ok) { n++; what = r.what; } else why = r.why; }
      if (n) toast(n === 1 ? what + ' removed' : n + ' items removed'); else if (list.length === 1) toast(why || 'Nothing to remove');
    } else {
      const r = Sim.placeTiles(S, k, list);
      if (r.n) toast(`${Sim.TILES[k].name}: ${r.n} tile(s) for ${money(r.spent)}`);
      else toast(list.some(([x, y]) => Sim.canTile(S, k, x, y)) ? 'Not enough money' : 'Cannot lay a line there');
    }
    refresh(true);
  }
  function placeBuilding() {
    const p = view.preview; if (!p || !p.type) return;
    const r = Sim.place(S, p.type, p.x, p.y);
    if (!r.ok) return toast(r.why);
    toast(`${D[p.type].name} under construction`);
    const hint = Sim.linkHint(S, p.type, p.x, p.y); if (hint.startsWith('Then')) setTimeout(() => toast(hint), 1200);
    ui.touchPlace = null;
    if (D[p.type].cost > S.money) setTool(null); else { const c = Sim.canPlace(S, p.type, p.x, p.y); view.preview = { type: p.type, x: p.x, y: p.y, ok: c.ok, why: c.why }; renderHint(); }
    refresh(true);
  }

  /* ---------- inspector ---------- */
  function chart() {
    const h = S.hist.slice(-20), r = Sim.rates(S);
    const pts = [...h, { delivered: r.delivered, demand: r.demand, produced: r.produced, now: true }];
    if (pts.length < 2) pts.unshift(pts[0]);
    const max = Math.max(100, ...pts.map(p => Math.max(p.demand, p.produced))) * 1.12;
    const line = (k, col, dash) => `<polyline fill="none" stroke="${col}" stroke-width="2" ${dash ? 'stroke-dasharray="4 3"' : ''} vector-effect="non-scaling-stroke" points="${pts.map((p, i) => `${(4 + i / (pts.length - 1) * 242).toFixed(1)},${(80 - p[k] / max * 74).toFixed(1)}`).join(' ')}"/>`;
    return `<div class="chart"><svg viewBox="0 0 250 84" preserveAspectRatio="none" role="img" aria-label="Daily demand, production and delivery">${line('demand', '#ffcb52', true)}${line('produced', '#6fe392')}${line('delivered', '#4cc6ff')}<text x="6" y="12" fill="#a6cad8" font-size="9">${f0(max)} kL</text></svg><div class="legend"><span><i style="background:#ffcb52"></i>Demand</span><span><i style="background:#6fe392"></i>Produced</span><span><i style="background:#4cc6ff"></i>Delivered</span></div></div>`;
  }
  const fact = (l, v, c = '') => `<div><small>${l}</small><b class="${c}">${v}</b></div>`;
  function renderDock() {
    let sel = view.selected;
    if (sel && sel.kind === 'b' && !S.buildings.some(b => b.id === sel.id)) sel = view.selected = null;
    const head = (title, sub) => morph($('dockHead'), `<h3>${esc(title)}${sub ? ` <small style="font:500 11px var(--body);color:var(--muted)">${esc(sub)}</small>` : ''}</h3><div>${sel ? `<button class="x" data-act="deselect">City stats</button>` : ''}<button class="x" data-act="dock-toggle" aria-label="${ui.dockShut ? 'Expand panel' : 'Collapse panel'}">${ui.dockShut ? '▲' : '▼'}</button></div>`);
    $('dock').classList.toggle('shut', ui.dockShut);
    $('dock').hidden = window.innerWidth < 720 && (!!ui.menu || !!ui.tool);
    let html = '';
    if (!sel) {
      const r = Sim.rates(S);
      head('Water statistics', 'kL per day, last 24 hours');
      const treated = r.sewage > 0 ? Math.max(0, 1 - r.untreated / r.sewage) : 1;
      html = `<div class="city" data-key="city"><div class="flows">${fact('River pumped', f0(r.river))}${fact('Well pumped', f0(r.well))}${fact('Rain used', f0(r.rain))}${fact('Recycled', f0(r.recycled))}${fact('Treated', f0(r.treated))}${fact('Leaked', f0(r.leaked), r.leaked > 1 ? 'warn' : '')}${fact('Sewage treated', Math.round(treated * 100) + '%', treated < 0.6 ? 'bad' : treated < 0.95 ? 'warn' : 'good')}${fact('Health risk', Math.round(S.health) + '%', tone(S.health, 35, 60, true))}${fact('River level', Math.round(Sim.riverFactor(S) * 100) + '%', tone(S.river * 100, 70, 52))}${fact('Recharging', f0(S.gw.pending) + ' kL')}${fact('Net yesterday', S.hist.length ? money(S.hist[S.hist.length - 1].income - S.hist[S.hist.length - 1].expense) : '—')}${fact('Met yesterday', S.hist.length ? Math.round(S.hist[S.hist.length - 1].ratio * 100) + '%' : '—')}</div>${chart()}</div>`;
    } else if (sel.kind === 'b') {
      const b = S.buildings.find(q => q.id === sel.id), d = D[b.type], u = Sim.upgradeInfo(S, b), L = b.level - 1;
      head(d.name, 'Level ' + b.level + ' of 3');
      const st = b.build > 0 ? ['Under construction: ' + b.build + 'h left', 'warn'] : !['recharge', 'pollution'].includes(b.type) && !b.pwater ? ['Not connected. Lay a water main beside it.', 'bad'] : b.flooded > 0 ? ['Flooded. Storm drains nearby would protect it.', 'bad'] : b.need > 0 && b.sat < 0.7 ? ['Short of water.', 'bad'] : b.cond < 45 ? ['Worn out. Repair to restore output.', 'warn'] : !b.psewer && (d.kind === 'home' || d.kind === 'civic') ? ['No sewer: waste is polluting the ground.', 'warn'] : b.type === 'stp' && !b.psewer ? ['Not on the sewer, so it has nothing to treat.', 'bad'] : b.type === 'recycler' && !(b.flow > 0) ? ['Idle. Needs a water main and a sewer that reaches a treatment plant.', 'warn'] : b.type === 'wtp' && b.flow <= 0.01 && S.hist.length ? ['Standing by. Storage is full or no raw water is arriving.', ''] : [d.desc, ''];
      let facts = fact('Condition', Math.round(b.cond) + '%', tone(b.cond, 70, 40)) + fact('Upkeep', money(d.maint[L]) + ' a day');
      if (d.demand && d.demand[L] > 0) facts += fact('Water use', f0(Sim.dailyNeed(S, b)) + ' kL/day') + fact('Supplied', Math.round(b.sat * 100) + '%', tone(b.sat * 100, 90, 70)) + fact('Wastewater', f0(Sim.dailyNeed(S, b) * b.sat * d.ret) + ' kL/day');
      if (d.residents) facts += fact('Residents', d.residents[L]);
      if (d.income && d.income[L]) facts += fact('Earns up to', money(d.income[L]) + ' a day');
      if (b.type === 'intake' || b.type === 'well') facts += fact('Pump capacity', f0(d.cap[L]) + ' kL/day') + fact('Pumping now', f0(b.flow * 24) + ' kL/day');
      if (b.type === 'well') facts += fact('Aquifer capacity', f0(S.gw.cap) + ' kL') + fact('Groundwater level', f0(S.gw.level) + ' kL', tone(S.gw.level / S.gw.cap * 100, 35, 15)) + fact('Pump efficiency', Math.round(Sim.gwEfficiency(S) * 100) + '%') + fact('Recharge pending', f0(S.gw.pending) + ' kL') + fact('Change today', (S.gw.level >= S.gw.startToday ? '+' : '−') + f0(Math.abs(S.gw.level - S.gw.startToday)) + ' kL');
      if (b.type === 'wtp') facts += fact('Capacity', f0(d.cap[L]) + ' kL/day') + fact('Producing', f0(b.flow * 24) + ' kL/day') + fact('Water quality factor', Math.round(Sim.treatEff(S) * 100) + '%');
      if (b.type === 'reservoir' || b.type === 'harvester') facts += fact('Stored', f0(b.stored) + ' / ' + f0(d.cap[L]) + ' kL') + fact(b.type === 'harvester' ? 'Supplying now' : 'Net flow', (b.flow < 0 ? '−' : '+') + f0(Math.abs(b.flow * 24)) + ' kL/day');
      if (b.type === 'harvester') facts += fact('Catch in moderate rain', f0(Math.min(d.cap[L], d.catch[L] * 22)) + ' kL');
      if (b.type === 'recharge') facts += fact('Recharge in moderate rain', f0(d.cap[L] * 22) + ' kL') + fact('Soaking in', f0(S.gw.pending) + ' kL');
      if (b.type === 'stp' || b.type === 'recycler') facts += fact('Capacity', f0(d.cap[L]) + ' kL/day') + fact(b.type === 'stp' ? 'Treating' : 'Returning', f0(b.flow * 24) + ' kL/day');
      if (b.type === 'recycler') facts += fact('Recovery', Math.round(d.yield[L] * 100) + '%');
      if (b.type === 'pollution') facts += fact('Removes', d.cap[L] + ' points/day') + fact('Leak detection', 'Instant', 'good');
      if (b.type === 'hq') facts += fact('Forecast lead', Sim.forecastLead(S) + ' days') + fact('Auto repair crews', b.level >= 3 ? 'On' : 'At level 3');
      const pump = (b.type === 'well' || b.type === 'intake') && b.build <= 0 ? `<div class="slider"><label for="insPump">Pumping rate</label><input id="insPump" type="range" min="0" max="100" step="5" value="${Math.round(b.setting * 100)}" data-pump="${b.id}"><b>${Math.round(b.setting * 100)}%</b></div>` : '';
      const rc = Sim.repairCost(b);
      html = `<div class="insp" data-key="b${b.id}"><canvas data-art="${b.type}" data-key="art${b.type}" width="208" height="148"></canvas><div><p class="msg ${st[1]}">${esc(st[0])}</p><div class="facts" style="margin-top:6px">${facts}</div>${pump}</div><div class="acts">
        <button class="btn gold" data-act="repair" data-id="${b.id}" aria-disabled="${b.cond >= 99.5 || b.build > 0 || S.money < rc}">${ic('wrench')} ${b.cond >= 99.5 ? 'Repair' : 'Repair ' + money(rc)}</button>
        <button class="btn go" data-act="up" data-id="${b.id}" aria-disabled="${!u.ok}">${ic('upg')} ${b.level >= 3 ? 'Max level' : b.upg > 0 ? 'Upgrading ' + b.upg + 'h' : 'Upgrade ' + money(d.up[L])}</button>
        ${b.type !== 'hq' ? `<button class="btn sm danger" data-act="demolish" data-id="${b.id}">${ui.armed && ui.armed.id === b.id ? 'Confirm demolish' : 'Demolish'}</button>` : ''}</div></div>`;
    } else if (sel.kind === 'river') {
      head('River', 'raw water source');
      html = `<div data-key="river"><p class="msg">Build a River Intake on the bank to pump raw water. It must be treated before anyone can drink it.</p><div class="facts" style="margin-top:8px">${fact('Flow level', Math.round(Sim.riverFactor(S) * 100) + '%', tone(S.river * 100, 70, 52))}${fact('City pollution', Math.round(S.pollution) + '%', tone(S.pollution, 35, 60, true))}${fact('Treatment efficiency', Math.round(Sim.treatEff(S) * 100) + '%')}${fact('Untreated sewage', f0(Sim.rates(S).untreated) + ' kL/day', Sim.rates(S).untreated > 8 ? 'bad' : 'good')}</div></div>`;
    } else {
      const i = idx(sel.x, sel.y);
      const layers = ['pipe', 'sewer', 'drain', 'road'].filter(l => S[l][i]);
      if (!layers.length) { view.selected = null; return renderDock(); }
      head(layers.map(l => Sim.TILES[l].name).join(' + '), `tile ${sel.x}, ${sel.y}`);
      html = `<div data-key="t${i}">` + layers.map(l => {
        const key = l[0] + i, leak = (l === 'pipe' || l === 'sewer') && S.leaks[key] && S.leaks[key].seen, lv = S.net[l];
        const broken = Object.values(S.leaks).filter(q => q.kind === l && q.seen).length, total = S[l].reduce((a, v) => a + v, 0);
        const connected = l === 'pipe'
          ? S.buildings.filter(b => Sim.active(b) && Sim.networks(S).w.of(b) === Sim.networks(S).w.find(i)).length
          : l === 'sewer'
            ? S.buildings.filter(b => Sim.active(b) && Sim.networks(S).sw.of(b) === Sim.networks(S).sw.find(i)).length
            : 0;
        const flow = l === 'pipe' ? Math.max(0, Sim.rates(S).delivered + Sim.rates(S).leaked) : l === 'sewer' ? Sim.rates(S).sewage : 0;
        const capacity = l === 'pipe' ? [1500, 2400, 3600][lv - 1] : l === 'sewer' ? [1300, 2100, 3200][lv - 1] : [900, 1500, 2200][lv - 1];
        return `<div class="uprow" style="grid-template-columns:minmax(0,1fr) auto auto auto" data-key="l${l}"><div><strong>${Sim.TILES[l].name}${lv ? ' · network Lv ' + lv : ''} <span class="${leak ? 'bad' : 'good'}">${leak ? '· LEAKING' : ''}</span></strong><small>${l === 'road' ? 'Gives buildings street access.' : `Condition ${leak ? 'Damaged' : 'Good'} · Flow ${f0(flow)} kL/day · Capacity ${f0(capacity)} kL/day · Connected buildings ${connected}${l === 'pipe' && leak ? ' · Leakage ' + [26,18,11][lv-1] + ' kL/day' : ''}`}</small></div>
        ${l === 'pipe' || l === 'sewer' ? `<button class="btn sm gold" data-act="fix" data-v="${key}" aria-disabled="${!leak}">Repair ${leak ? (l === 'pipe' ? '$60' : '$80') : ''}</button>` : '<span></span>'}
        ${lv ? `<button class="btn sm go" data-act="up-net" data-v="${l}" aria-disabled="${lv >= 3}">${lv >= 3 ? 'Max' : 'Upgrade ' + money(Sim.NET_UP[l][lv - 1])}</button>` : '<span></span>'}<button class="btn sm danger" data-act="remove" data-v="${l}">Remove</button></div>`;
      }).join('') + `</div>`;
    }
    morph($('dockBody'), html); paintIcons($('dockBody'));
  }

  function refresh(all) {
    if (!S) return;
    renderHud(); renderMandate(); renderAlerts(all); renderRail(); renderFlyout(); renderDock(); renderHint();
    $('ovBtn').classList.toggle('on', view.overlay);
  }

  /* ---------- save / load / modal ---------- */
  function readSave(slot = selectedSlot) {
    try { return localStorage.getItem(SLOT_PREFIX + slot) || (slot === 1 ? localStorage.getItem(SAVE_KEY) : null) || (slot === selectedSlot ? memorySave : null); }
    catch (e) { storageOk = false; return slot === selectedSlot ? memorySave : null; }
  }
  function saveIndex() {
    try { return JSON.parse(localStorage.getItem(SLOT_INDEX) || '{}'); } catch (e) { return {}; }
  }
  function availableSlots() {
    const index = saveIndex();
    return [1, 2, 3].map(slot => {
      const txt = readSave(slot);
      if (!txt) return { slot, state: null, stamp: 0 };
      try { return { slot, state: Sim.deserialize(txt), stamp: index[slot] || 0 }; }
      catch (e) { return { slot, state: null, stamp: 0 }; }
    });
  }
  function save(manual) {
    if (!S || (S.over && !S.over.win)) { if (manual) toast('The game is over. Start a new city.'); return; }
    const txt = Sim.serialize(S); memorySave = txt;
    try {
      localStorage.setItem(SLOT_PREFIX + selectedSlot, txt);
      if (selectedSlot === 1) localStorage.setItem(SAVE_KEY, txt);
      const index = saveIndex(); index[selectedSlot] = Date.now(); localStorage.setItem(SLOT_INDEX, JSON.stringify(index));
      storageOk = true;
    } catch (e) { storageOk = false; }
    if (manual) toast(storageOk ? 'Game saved in this browser' : 'This browser blocks storage. Saved until you close the page.');
  }
  function adopt(state) {
    S = state; seenDay = S.day; acc = 0; overShown = false; noteSig = ''; view.selected = null; view.mark = null; setTool(null); ui.menu = null;
    Render.invalidate(); Render.home(true); $('noteList').textContent = ''; refresh(true);
  }
  function load(slot = selectedSlot) {
    const txt = readSave(slot); if (!txt) return toast('No saved game in slot ' + slot);
    try { selectedSlot = slot; adopt(Sim.deserialize(txt)); startedCampaign = true; closeModal(); speed = prefs.speed; toast('Loaded slot ' + slot + ', day ' + S.day); refresh(true); }
    catch (e) { toast('That save could not be read'); }
  }
  function continueGame() {
    const slots = availableSlots().filter(q => q.state).sort((a, b) => b.stamp - a.stamp);
    if (!slots.length) return toast('No saved campaign yet');
    selectedSlot = slots[0].slot;
    load(selectedSlot);
  }
  function newGame(level = 1, unlocked = level, slot = selectedSlot, preserve = false) {
    let completed = {};
    if (preserve) {
      const prior = readSave(slot);
      if (prior) try { completed = Sim.deserialize(prior).campaign.completed || {}; } catch (e) { completed = {}; }
    }
    selectedSlot = slot;
    const state = Sim.createGame(undefined, level, unlocked);
    state.campaign.growthPolicy = prefs.growthPolicy;
    state.campaign.completed = completed;
    state.campaign.unlocked = Math.max(state.campaign.unlocked, unlocked);
    adopt(state); startedCampaign = true; closeModal(); speed = prefs.speed; save(false); refresh(true);
  }
  function openModal(kind, html) { ui.modal = kind; $('modal').innerHTML = `<div class="sheet panel${kind === 'main' ? ' mainmenu' : ''}" role="dialog" aria-modal="true">${html}</div>`; $('modal').hidden = false; const b = $('modal').querySelector('button'); if (b) b.focus({ preventScroll: true }); $('modal').firstChild.scrollTop = 0; }
  function closeModal() { ui.modal = null; $('modal').hidden = true; $('modal').textContent = ''; }
  const btn = (act, label, cls = '') => `<button class="btn ${cls}" data-act="${act}">${label}</button>`;
  function intro() { mainMenu(false); }
  function mainMenu(fromGame) {
    if (fromGame && startedCampaign) { resumeSpeed = speed; save(false); }
    speed = 0;
    const saved = availableSlots().filter(q => q.state).sort((a, b) => b.stamp - a.stamp)[0];
    openModal('main', `<h1>AquaCity<span>THE LAST DROP</span></h1>
      <p class="menu-sub">A living city. A finite river. Every drop is a decision.</p>
      <div class="menu-actions">
        ${btn('new-campaign', 'New Game', 'go')}
        <button class="btn${saved ? '' : ''}" data-act="continue" ${saved ? '' : 'disabled'}>Continue Game${saved ? ` · Slot ${saved.slot}, Day ${saved.state.day}` : ''}</button>
        ${btn('load-menu', 'Load Game')}
        ${btn('level-select', 'Level Selection')}
        ${btn('settings', 'Settings')}
        ${btn('help', 'How to Play')}
        ${btn('credits', 'Credits')}
        ${fromGame && startedCampaign && !S.over ? btn('return-game', 'Return to City', 'gold') : ''}
      </div>
      <p class="menu-foot">${saved ? 'Latest campaign: ' + esc(Sim.LEVELS[(saved.state.campaign.level || 1) - 1].name) : 'Start a campaign to take command of the water network.'} · Local saves stay on this device.</p>`);
  }
  function newCampaignMenu() {
    const slots = availableSlots();
    openModal('new-campaign', `<h2>Start a new campaign</h2><p>Choose a save slot. Existing progress in that slot will be replaced; other slots remain untouched.</p>
      <div class="btns">${slots.map(q => btn('start-campaign', `Slot ${q.slot}${q.state ? ' · replace Day ' + q.state.day : ' · empty'}`, q.state ? '' : 'go').replace('data-act="start-campaign"', `data-act="start-campaign" data-slot="${q.slot}"`)).join('')}</div>
      <div class="btns">${btn('main-menu', 'Back')}</div>`);
  }
  function levelSelect() {
    const latest = availableSlots().filter(q => q.state).sort((a, b) => b.stamp - a.stamp)[0];
    const slot = latest ? latest.slot : 1, unlocked = latest ? latest.state.campaign.unlocked : 1;
    openModal('levels', `<h2>Campaign levels</h2><p>Completed levels stay unlocked in your save. Starting a level creates a fresh city in the selected campaign slot.</p>
      <div class="ctl"><h4>Save slot ${slot}</h4><p>Seven distinct water challenges, with larger districts unlocked as you progress.</p></div>
      ${Sim.LEVELS.map((l, i) => `<div class="uprow"><div><strong>Level ${i + 1} · ${esc(l.name)}</strong><small>${esc(l.objective)} · Demand target ${l.demandTarget} kL/day · Unlock: ${esc(l.unlock)}${latest && latest.state.campaign.completed[i + 1] ? ' · Completed ' + latest.state.campaign.completed[i + 1].stars + '★' : ''}</small></div><button class="btn sm ${i + 1 <= unlocked ? 'go' : ''}" data-act="start-level" data-v="${i + 1}" data-slot="${slot}" ${i + 1 <= unlocked ? '' : 'disabled'}>${i + 1 <= unlocked ? 'Start' : 'Locked'}</button></div>`).join('')}
      <div class="btns">${btn('main-menu', 'Back')}</div>`);
  }
  function loadMenu() {
    const slots = availableSlots();
    openModal('load-menu', `<h2>Load Game</h2><p>Choose a local save slot.</p>${slots.map(q => `<div class="uprow"><div><strong>Slot ${q.slot}</strong><small>${q.state ? `${esc(Sim.LEVELS[(q.state.campaign.level || 1) - 1].name)} · Day ${q.state.day} · ${q.state.campaign.unlocked} level(s) unlocked` : 'Empty or unreadable'}</small></div><button class="btn sm go" data-act="load-slot" data-slot="${q.slot}" ${q.state ? '' : 'disabled'}>${q.state ? 'Load' : 'Empty'}</button></div>`).join('')}<div class="btns">${btn('main-menu', 'Back')}</div>`);
  }
  function settingsMenu(back) {
    settingsBack = back || 'main-menu';
    const speeds = [[0, 'Paused'], [1, '1×'], [2, '2×'], [4, '4×']];
    const policies = [['controlled', 'Controlled'], ['balanced', 'Balanced'], ['rapid', 'Rapid']];
    openModal('settings', `<h2>Settings</h2><div class="ctl"><h4>Simulation speed</h4><p>Default speed when resuming or starting a campaign.</p><div class="btns">${speeds.map(([v, n]) => `<button class="btn sm${prefs.speed === v ? ' on' : ''}" data-act="setting-speed" data-v="${v}">${n}</button>`).join('')}</div></div>
      <div class="ctl"><h4>City growth policy</h4><p>${S && startedCampaign ? 'Applies to this city and future campaigns.' : 'Applied when a campaign starts. Growth pauses during severe shortages or bankruptcy.'}</p><div class="btns">${policies.map(([v, n]) => `<button class="btn sm${prefs.growthPolicy === v ? ' on' : ''}" data-act="setting-growth" data-v="${v}">${n}</button>`).join('')}</div></div>
      <div class="ctl"><h4>Reduced motion</h4><p>Reduces ambient weather and street-life animation for a calmer view.</p><button class="btn sm${prefs.reducedMotion ? ' on' : ''}" data-act="setting-motion">${prefs.reducedMotion ? 'On' : 'Off'}</button></div>
      <div class="ctl"><h4>Audio</h4><p>Sound and music are not implemented in this standalone build.</p></div>
      <div class="btns">${btn(back || 'main-menu', 'Back', 'go')}</div>`);
  }
  function credits(back) {
    openModal('credits', `<h2>Credits</h2><p>AquaCity: The Last Drop is an original, self-contained city and water-management simulation.</p><p>Isometric artwork is drawn with canvas primitives. No external game assets or online services are required.</p><div class="btns">${btn(back || 'main-menu', 'Back', 'go')}</div>`);
  }
  function help(back) {
    openModal('help', `<h2>How to play</h2>
    <h4>The water chain</h4><ul><li>River Intake and Groundwater Well pump <b>raw water</b> (amber lines).</li><li>The Treatment Plant turns it into <b>clean water</b> (blue lines). Spare water fills reservoirs.</li><li>Used water drains down <b>sewers</b> (purple) to a Sewage Treatment Plant. A Recycling Facility can return it to the mains.</li><li>A building connects when a line runs on a tile beside it. Homes, schools and hospitals also need a road.</li></ul>
    <h4>Rain and the aquifer</h4><ul><li>Rain arrives about every 6 days and can be light, moderate, heavy, or fail.</li><li>Rainwater Harvesters fill their tanks. Recharge Pits send rain underground over several days.</li><li>Heavy rain floods buildings that lack storm drains nearby. Drains work best when they reach the river or a recharge pit.</li><li>Below 40% groundwater, wells weaken. Below 15%, the aquifer is permanently damaged.</li></ul>
    <h4>Winning and losing</h4><ul><li>A sustainable day meets 95% of demand with pollution under 50% and groundwater above 20%.</li><li>Win on day 30 or later with ${Sim.WIN_SUSTAIN} sustainable days among the last 30 and pollution under ${Sim.WIN_POLL}%.</li><li>Lose if storage is empty and supply stays below 65% for 18 hours, or pollution stays at 85% for a day.</li></ul>
    <h4>Controls</h4><ul><li>Drag or WASD / arrows to move. Wheel, pinch or + and − to zoom. Home recentres.</li><li>Space pauses, 1 2 3 set speed, R switches the 3D camera, V shows pipes, Esc cancels a tool.</li><li>Click any alert to fly to its location.</li></ul>
    <div class="btns">${btn(back, back === 'back-intro' ? 'Back' : back === 'close' ? 'Return to the city' : 'Back', 'go')}</div>`);
  }
  function menu() {
    resumeSpeed = speed;
    openModal('menu', `<h2>Paused · Level ${S.campaign.level}: ${esc(Sim.LEVELS[S.campaign.level - 1].name)}</h2><p style="color:var(--muted)">Day ${S.day}. Progress is preserved when you return to the main menu.</p><div class="btns">${btn('close', 'Resume', 'go')}${btn('save', 'Save game')}${btn('settings', 'Settings')}${btn('main-menu', 'Main Menu')}${btn('restart-level', 'Restart Level', 'danger')}</div>`);
  }
  function gameOver() {
    overShown = true; const o = S.over, h = S.hist;
    if (o.win && o.reason === 'level') {
      const level = o.level || S.campaign.level, info = Sim.LEVELS[level - 1];
      const delivered = h.reduce((a, x) => a + x.delivered, 0), saved = h.reduce((a, x) => a + x.rain + x.recycled, 0);
      const buildings = Math.max(0, S.buildings.length - (S.campaign.startingBuildings || 0));
      const next = level < Sim.LEVELS.length;
      openModal('level-complete', `<h2>Level ${level} complete</h2><p>${esc(info.name)} · ${esc(info.objective)}</p>
        <p>Reward: ${money(o.reward || 0)} · Unlocked: ${esc(info.unlock)}</p>
        <div class="brief"><div><b>${o.stars || 1}★</b><small>performance rating</small></div><div><b>${Sim.population(S).toLocaleString()}</b><small>population served</small></div><div><b>${Math.round(delivered).toLocaleString()} kL</b><small>water delivered</small></div><div><b>${Math.round(saved).toLocaleString()} kL</b><small>rainwater + reused</small></div><div><b>${Math.round(S.happiness)}%</b><small>city happiness</small></div><div><b>${money(S.money)}</b><small>money remaining · +${money(o.reward || 0)} reward</small></div><div><b>${buildings}</b><small>net buildings constructed</small></div><div><b>${S.campaign.levelDay - 1}</b><small>days in this level</small></div></div>
        <div class="btns">${next ? btn('next-level', 'Continue to Level ' + (level + 1), 'go') : btn('freeplay', 'Continue in Free Play', 'go')}${btn('replay-level', 'Replay Level')}${btn('main-menu', 'Main Menu')}</div>`);
      save(false);
      return;
    }
    const avg = h.length ? Math.round(h.reduce((a, x) => a + x.ratio, 0) / h.length * 100) : 100;
    openModal('over', `<h2>${o.win ? 'The city is secure' : o.reason === 'dry' ? 'The taps ran dry' : 'The city was poisoned'}</h2><p>${o.win ? 'You kept water flowing and the river clean. The council has confirmed you as Water Management Officer.' : o.reason === 'dry' ? 'Storage emptied and supply could not keep up. Add storage, recycling and rain capture before the next dry spell.' : 'Pollution stayed beyond safe limits. Treat all sewage, repair sewer leaks quickly and run a Pollution Control Centre.'}</p>
      <div class="brief"><div><b>${Math.max(1, h.length)}</b><small>days in office</small></div><div><b>${avg}%</b><small>average demand met</small></div><div><b>${Math.round(S.pollution)}%</b><small>final pollution</small></div><div><b>${Math.round(S.gw.level / S.gw.cap * 100)}%</b><small>groundwater left</small></div><div><b>${Sim.sustainCount(S)}</b><small>sustainable days in the last 30</small></div><div><b>${Object.keys(S.done).length}/${Sim.OBJECTIVES.length}</b><small>orders completed</small></div></div>
      <div class="btns">${o.win ? btn('freeplay', 'Keep playing', 'go') + btn('new', 'New city') : btn('new', 'New city', 'go') + (readSave() ? btn('load', 'Retry from last save') : '')}</div>`);
  }

  /* ---------- actions ---------- */
  function act(a, el) {
    const v = el.dataset.v, id = +el.dataset.id;
    const off = el.getAttribute('aria-disabled') === 'true';
    const say = (r, ok) => toast(r.ok ? ok : r.why);
    switch (a) {
      case 'speed': speed = +v; break;
      case 'menu': menu(); break;
      case 'rail': ui.menu = ui.menu === v ? null : v; setTool(null); if (window.innerWidth < 720) ui.alertsShut = true; break;
      case 'close-menu': ui.menu = null; break;
      case 'wtab': ui.waterTab = v; break;
      case 'pick': setTool(ui.tool === v ? null : v); if (window.innerWidth < 720) ui.menu = null; break;
      case 'cancel-tool': setTool(null); break;
      case 'confirm-place': placeBuilding(); break;
      case 'campaign': { const r = Sim.campaign(S); say(r, 'Campaign launched'); break; }
      case 'ration': S.rationing = !S.rationing; toast(S.rationing ? 'Rationing started' : 'Rationing lifted'); break;
      case 'repair-all': { const r = Sim.repairAll(S); toast(r.n ? `${r.n} repair(s) done for ${money(r.cost)}` : off ? 'Nothing needs repair' : 'Not enough money'); break; }
      case 'overlay': view.overlay = !view.overlay; break;
      case 'camera-3d': {
        view.mode3d = !view.mode3d;
        groundKey = '';
        sortKey = '';
        const btn = $('camera3dBtn');
        if (btn) btn.classList.toggle('on', view.mode3d);
        toast(view.mode3d ? 'Cinematic 3D view' : 'Classic isometric view');
        break;
      }
      case 'repair': { const r = Sim.repair(S, id); say(r, 'Repaired for ' + money(r.cost || 0)); break; }
      case 'up': { const r = Sim.upgrade(S, id); say(r, `Upgrade started, ready in ${r.hours} hours`); break; }
      case 'up-net': { const r = Sim.upgradeNet(S, v); say(r, 'Network upgraded for ' + money(r.cost || 0)); break; }
      case 'fix': { const r = Sim.repairLeak(S, v); say(r, 'Leak sealed for ' + money(r.cost || 0)); break; }
      case 'remove': { const s = view.selected; if (s && s.kind === 'tile') { const i = idx(s.x, s.y); S[v][i] = 0; delete S.leaks[v[0] + i]; S.rev++; toast(Sim.TILES[v].name + ' removed'); } break; }
      case 'demolish': { const b = S.buildings.find(q => q.id === id); if (!b) break; if (!ui.armed || ui.armed.id !== id) { ui.armed = b; break; } const r = Sim.demolishAt(S, b.x, b.y); ui.armed = null; view.selected = null; say(r, `${r.what} removed. Recovered ${money(r.back || 0)}`); break; }
      case 'locate': { const b = S.buildings.find(q => q.id === id); if (b) selectBuilding(b, true); if (window.innerWidth < 720) ui.menu = null; break; }
      case 'deselect': view.selected = null; ui.armed = null; break;
      case 'dock-toggle': ui.dockShut = !ui.dockShut; break;
      case 'note': openNote(id); return;
      case 'alerts-toggle': ui.alertsShut = !ui.alertsShut; break;
      case 'alerts-size': ui.alertsBig = !ui.alertsBig; break;
      case 'alerts-read': S.notes.forEach(n => (n.read = true)); break;
      case 'zoom-in': Render.zoomBy(1.3); return;
      case 'zoom-out': Render.zoomBy(1 / 1.3); return;
      case 'zoom-home': Render.home(false); return;
      case 'start': closeModal(); speed = 1; save(false); break;
      case 'new': newGame(); return;
      case 'new-campaign': newCampaignMenu(); return;
      case 'start-campaign': newGame(1, 1, +el.dataset.slot); return;
      case 'continue': continueGame(); return;
      case 'load-menu': loadMenu(); return;
      case 'load-slot': load(+el.dataset.slot); return;
      case 'level-select': levelSelect(); return;
      case 'start-level': { const slot = +el.dataset.slot, saveText = readSave(slot); let unlocked = 1; if (saveText) try { unlocked = Sim.deserialize(saveText).campaign.unlocked || 1; } catch (e) { unlocked = 1; } if (+v > unlocked) return toast('Complete the previous level to unlock this challenge'); newGame(+v, unlocked, slot, true); return; }
      case 'settings': settingsMenu(ui.modal === 'menu' ? 'back-menu' : 'main-menu'); return;
      case 'setting-speed': prefs.speed = +v; speed = prefs.speed; resumeSpeed = speed; try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) { storageOk = false; } settingsMenu(settingsBack); return;
      case 'setting-growth': prefs.growthPolicy = v; if (S && startedCampaign) { S.campaign.growthPolicy = v; save(false); } try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) { storageOk = false; } settingsMenu(settingsBack); return;
      case 'setting-motion': prefs.reducedMotion = !prefs.reducedMotion; Render.setReducedMotion(prefs.reducedMotion); try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) { storageOk = false; } settingsMenu(settingsBack); return;
      case 'credits': credits('main-menu'); return;
      case 'main-menu': mainMenu(startedCampaign); return;
      case 'return-game': closeModal(); speed = resumeSpeed; refresh(true); return;
      case 'restart-level': { const level = S.campaign.level, unlocked = S.campaign.unlocked; newGame(level, unlocked, selectedSlot, true); return; }
      case 'next-level': {
        const result = Sim.advanceLevel(S, S.campaign.level + 1);
        if (!result.ok) return toast(result.why);
        overShown = false; closeModal(); speed = 1; save(false); refresh(true); return;
      }
      case 'replay-level': { const level = S.campaign.level, unlocked = S.campaign.unlocked; newGame(level, unlocked, selectedSlot, true); return; }
      case 'load': load(); return;
      case 'save': save(true); closeModal(); break;
      case 'close': closeModal(); break;
      case 'help': help('back-intro'); return;
      case 'help-menu': help('back-menu'); return;
      case 'back-intro': intro(); return;
      case 'back-menu': menu(); return;
      case 'ask-restart': openModal('confirm', `<h2>Restart the city?</h2><p>A fresh city replaces this one and overwrites your save.</p><div class="btns">${btn('new', 'Restart', 'danger')}${btn('back-menu', 'Keep my city', 'go')}</div>`); return;
      case 'freeplay': S.over = null; S.freePlay = true; closeModal(); speed = 1; save(false); break;
    }
    refresh(true);
  }
  // after a mouse or touch click, release focus so Space keeps meaning pause
  document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el) return; if (e.detail > 0) el.blur(); act(el.dataset.act, el); });
  document.addEventListener('input', e => {
    const pumpId = e.target.dataset && e.target.dataset.pump;
    if (pumpId) {
      const b = S.buildings.find(q => q.id === +pumpId); if (b) { b.setting = e.target.value / 100; renderFlyout(); renderDock(); }
      return;
    }
    const category = e.target.dataset && e.target.dataset.allocation;
    if (category) {
      S.allocation.percent[category] = Math.max(0, Math.min(100, +e.target.value));
      S.rev++;
      renderFlyout();
    }
  });
  document.addEventListener('change', e => {
    if (e.target.dataset && e.target.dataset.pump) e.target.blur();
    const category = e.target.dataset && e.target.dataset.priority;
    if (category) {
      const rank = Math.max(1, Math.min(6, +e.target.value));
      const priority = S.allocation.priority.filter(v => v !== category);
      priority.splice(rank - 1, 0, category);
      S.allocation.priority = priority;
      S.rev++;
      renderFlyout();
    }
  });

  /* ---------- map input ---------- */
  const map = $('map'), pointers = new Map();
  let drag = null, pinch = 0;
  map.addEventListener('pointerdown', e => {
    try { map.setPointerCapture(e.pointerId); } catch (x) { /* synthetic events */ }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); drag = { mode: 'pinch' }; view.preview = null; return; }
    const line = isLine(ui.tool) && e.button === 0;
    drag = { mode: line ? 'line' : 'pan', x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, from: Render.tileAt(e.clientX, e.clientY), button: e.button, touch: e.pointerType !== 'mouse' };
    if (line) linePreview([[drag.from.x, drag.from.y]]);
  });
  map.addEventListener('pointermove', e => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (drag && drag.mode === 'pinch') {
      if (pointers.size < 2) return;
      const [a, b] = [...pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (drag.mx !== undefined) Render.pan(mx - drag.mx, my - drag.my);
      if (pinch > 0 && d > 0) { Render.zoomBy(d / pinch, mx, my); }
      pinch = d; drag.mx = mx; drag.my = my; return;
    }
    if (!drag) { previewAt(e.clientX, e.clientY); return; }
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
    if (drag.mode === 'line') { const t = Render.tileAt(e.clientX, e.clientY); drag.path = linePath(drag.from, t); linePreview(drag.path); renderHint(); }
    else if (drag.moved) { map.classList.add('panning'); Render.pan(e.clientX - drag.x, e.clientY - drag.y); }
    drag.x = e.clientX; drag.y = e.clientY;
  });
  function endPointer(e, cancelled) {
    pointers.delete(e.pointerId); map.classList.remove('panning');
    if (!drag) return;
    if (drag.mode === 'pinch') { if (!pointers.size) drag = null; return; }
    const d = drag; drag = null;
    if (cancelled) { view.preview = null; return; }
    if (d.button === 2) { if (!d.moved) { setTool(null); view.selected = null; refresh(); } return; }
    if (d.mode === 'line') { ui.clickedBuilding = null; const list = d.path || [[d.from.x, d.from.y]]; if (list.length === 1 && ui.tool === 'bulldoze') { const p = Render.pick(S, e.clientX, e.clientY); if (p && p.kind === 'b') ui.clickedBuilding = S.buildings.find(b => b.id === p.id); } commitLine(list); ui.clickedBuilding = null; view.preview = null; renderHint(); return; }
    if (d.moved) return;
    if (ui.tool) {
      const prev = ui.touchPlace;
      previewAt(e.clientX, e.clientY);
      if (d.touch) { const p = view.preview; if (prev && p && prev.x === p.x && prev.y === p.y) placeBuilding(); else { ui.touchPlace = p ? { x: p.x, y: p.y } : null; renderHint(); } }
      else placeBuilding();
      return;
    }
    const p = Render.pick(S, e.clientX, e.clientY);
    ui.armed = null;
    if (!p) view.selected = null;
    else if (p.kind === 'leak') { const l = S.leaks[p.key]; view.selected = { kind: 'tile', x: l.i % N, y: (l.i / N) | 0 }; ui.dockShut = false; }
    else { view.selected = p; ui.dockShut = false; }
    if (view.selected && window.innerWidth < 720) ui.menu = null;
    refresh();
  }
  map.addEventListener('pointerup', e => endPointer(e, false));
  map.addEventListener('pointercancel', e => endPointer(e, true));
  map.addEventListener('pointerleave', () => { if (!drag && !ui.touchPlace) { view.preview = null; view.hover = null; renderHint(); } });
  map.addEventListener('contextmenu', e => e.preventDefault());
  map.addEventListener('wheel', e => { e.preventDefault(); const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; Render.zoomBy(Math.exp(-Math.max(-300, Math.min(300, dy)) * 0.0016), e.clientX, e.clientY); }, { passive: false });
  $('mini').addEventListener('pointerdown', e => { const r = e.currentTarget.getBoundingClientRect(); Render.miniJump((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); });

  const keys = new Set();
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (ui.modal) { if (k === 'escape' && (ui.modal === 'menu' || ui.modal === 'confirm')) closeModal(); return; }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k) && !e.ctrlKey && !e.metaKey) { keys.add(k); e.preventDefault(); return; }
    if (k === ' ') { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); speed = speed ? 0 : 1; }
    else if (k === '1') speed = 1; else if (k === '2') speed = 2; else if (k === '3') speed = 4;
    else if (k === 'v') view.overlay = !view.overlay;
    else if (k === 'r') { view.mode3d = !view.mode3d; groundKey = ''; sortKey = ''; const btn = $('camera3dBtn'); if (btn) btn.classList.toggle('on', view.mode3d); toast(view.mode3d ? 'Cinematic 3D view' : 'Classic isometric view'); }
    else if (k === 'escape') { if (ui.tool) setTool(null); else if (ui.menu) ui.menu = null; else if (view.selected) view.selected = null; else menu(); }
    else if (k === '+' || k === '=') return Render.zoomBy(1.2);
    else if (k === '-') return Render.zoomBy(1 / 1.2);
    else if (k === 'home') return Render.home(false);
    else return;
    refresh();
  });
  window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  window.addEventListener('resize', () => { Render.resize(); refresh(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S && ui.modal !== 'intro') save(false); last = 0; });

  /* ---------- loop ---------- */
  function frame(now) {
    const t = now / 1000, dt = last ? Math.min(0.1, t - last) : 0.016; last = t;
    const mx = (keys.has('arrowleft') || keys.has('a') ? 1 : 0) - (keys.has('arrowright') || keys.has('d') ? 1 : 0);
    const my = (keys.has('arrowup') || keys.has('w') ? 1 : 0) - (keys.has('arrowdown') || keys.has('s') ? 1 : 0);
    if (mx || my) Render.pan(mx * dt * 620, my * dt * 620);
    const running = !ui.modal && speed > 0 && !S.over && !document.hidden;
    if (running) {
      acc += dt * speed / HOUR_SEC; let n = 0;
      while (acc + CLOCK_EPSILON >= 1 && n++ < 6 && !S.over) { Sim.step(S); acc = Math.max(0, acc - 1); }
      if (S.day !== seenDay) { seenDay = S.day; save(false); const y = S.hist[S.hist.length - 1]; if (y) toast(`Day ${y.day} closed: ${money(y.income - y.expense)} · ${y.sustainable ? 'sustainable day' : 'not sustainable'}`); }
    }
    Render.update(dt);
    Render.draw(S, t, running ? dt * Math.min(speed, 2) : 0, (S.hour + Math.min(1, acc)) % 24, running);
    if (t - uiAt > 0.3) { uiAt = t; refresh(false); }
    if (S.over && !overShown) gameOver();
    requestAnimationFrame(frame);
  }
  function boot(data) {
    Render.init(map, $('mini'));
    Render.setReducedMotion(prefs.reducedMotion);
    document.querySelector('[data-act="zoom-home"]').innerHTML = ic('target');
    $('camera3dBtn').innerHTML = '<strong style="font-size:11px">3D</strong>';
    $('ovBtn').innerHTML = ic('eye');
    let restored = null;
    if (data && data.save) try { restored = Sim.deserialize(data.save); } catch (e) { restored = null; }
    adopt(restored || Sim.createGame());
    startedCampaign = !!restored;
    if (restored) { speed = data.speed || 0; } else intro();
    window.claude?.hot?.snapshot?.(() => (ui.modal === 'intro' ? {} : { save: Sim.serialize(S), speed }));
    requestAnimationFrame(frame);
  }
  // exposed for automated playtests
  window.__aqua = { get state() { return S; }, get speed() { return speed; }, set speed(v) { speed = v; }, ui, view };
  if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});
})();
