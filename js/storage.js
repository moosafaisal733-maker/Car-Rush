/* Persistent save data and the coin economy. All mutations go through here. */
(function () {
  const KEY = 'carrush.save.v1';
  const defaults = () => ({
    v: 1, coins: 0, cars: ['starter'], car: 'starter', looks: {},
    owned: {}, stages: ['city'], stage: 'city', mode: 'normal',
    upgrades: {}, best: { easy: 0, normal: 0, hard: 0 }, board: [], name: '',
    achievements: [], daily: { last: '', streak: 0 },
    stats: { runs: 0, collected: 0, earned: 0, bestPassed: 0, topKmh: 0, driven: [] },
    settings: { music: 0.6, sfx: 0.8, muted: false, quality: 'high', vibration: true, controls: 'both' }
  });

  const int = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : d);
  const list = (v, valid, must) => {
    const out = Array.isArray(v) ? [...new Set(v.filter(x => valid.includes(x)))] : [];
    if (must && !out.includes(must)) out.unshift(must);
    return out;
  };
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

  /* Repair anything missing or tampered with so the game never crashes on a bad save. */
  function sanitize(raw) {
    const d = defaults(), r = obj(raw);
    const s = Object.assign(d, r);
    const def = defaults();
    s.coins = int(r.coins);
    s.cars = list(r.cars, CR.CARS.map(c => c.id), 'starter');
    if (!s.cars.includes(s.car)) s.car = 'starter';
    s.stages = list(r.stages, CR.STAGES.map(c => c.id), 'city');
    if (!s.stages.includes(s.stage)) s.stage = 'city';
    if (!CR.MODES[s.mode]) s.mode = 'normal';
    s.looks = obj(r.looks);
    s.owned = obj(r.owned);
    s.upgrades = {};
    CR.UPGRADES.forEach(u => (s.upgrades[u.id] = Math.min(int(obj(r.upgrades)[u.id]), u.costs.length)));
    s.best = {};
    Object.keys(CR.MODES).forEach(m => (s.best[m] = int(obj(r.best)[m])));
    s.board = (Array.isArray(r.board) ? r.board : []).filter(e => e && typeof e.name === 'string' && Number.isFinite(e.score) && CR.MODES[e.mode]);
    s.name = typeof r.name === 'string' ? r.name.slice(0, 14) : '';
    s.achievements = list(r.achievements, CR.ACHIEVEMENTS.map(a => a.id));
    s.daily = Object.assign(def.daily, obj(r.daily));
    s.stats = Object.assign(def.stats, obj(r.stats));
    if (!Array.isArray(s.stats.driven)) s.stats.driven = [];
    s.settings = Object.assign(def.settings, obj(r.settings));
    return s;
  }

  const Store = {
    persistent: true,
    data: null,
    onAchievement: null,
    load() {
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem(KEY)); } catch (e) { raw = null; }
      this.data = sanitize(raw);
      try { localStorage.setItem(KEY + '.probe', '1'); localStorage.removeItem(KEY + '.probe'); }
      catch (e) { this.persistent = false; }
      return this.data;
    },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); }
      catch (e) { this.persistent = false; }
    },
    reset() {
      const settings = this.data.settings;
      this.data = sanitize(null);
      this.data.settings = settings;
      this.save();
    },
    addCoins(n) {
      n = int(n);
      this.data.coins += n;
      this.data.stats.earned += n;
      this.save();
    },
    spend(n) {
      if (!Number.isInteger(n) || n < 0 || n > this.data.coins) return false;
      this.data.coins -= n;
      return true;
    },
    /* Purchases return 'ok', 'owned', 'poor' or 'invalid'. */
    buyCar(id) {
      const car = CR.CARS.find(c => c.id === id);
      if (!car) return 'invalid';
      if (this.data.cars.includes(id)) return 'owned';
      if (!this.spend(car.price)) return 'poor';
      this.data.cars.push(id);
      this.save(); this.check();
      return 'ok';
    },
    equipCar(id) {
      if (!this.data.cars.includes(id)) return false;
      this.data.car = id; this.save(); return true;
    },
    buyStage(id) {
      const st = CR.STAGES.find(c => c.id === id);
      if (!st) return 'invalid';
      if (this.data.stages.includes(id)) return 'owned';
      if (!this.spend(st.price)) return 'poor';
      this.data.stages.push(id);
      this.data.stage = id;
      this.save();
      return 'ok';
    },
    selectStage(id) {
      if (!this.data.stages.includes(id)) return false;
      this.data.stage = id; this.save(); return true;
    },
    owns(cat, id) {
      const item = CR.COSMETICS[cat].items.find(i => i.id === id);
      return !!item && (item.price === 0 || (this.data.owned[cat] || []).includes(id));
    },
    buyItem(cat, id) {
      const item = CR.COSMETICS[cat] && CR.COSMETICS[cat].items.find(i => i.id === id);
      if (!item) return 'invalid';
      if (this.owns(cat, id)) return 'owned';
      if (!this.spend(item.price)) return 'poor';
      (this.data.owned[cat] = this.data.owned[cat] || []).push(id);
      this.save();
      return 'ok';
    },
    look(carId) {
      return Object.assign({ paint: 'factory', stripes: 'none', skin: 'none', wheels: 'standard', spoiler: 'none', glow: 'none', effect: 'none' }, this.data.looks[carId || this.data.car]);
    },
    equipItem(carId, cat, id) {
      if (!this.owns(cat, id) || !this.data.cars.includes(carId)) return false;
      this.data.looks[carId] = Object.assign(this.look(carId), { [cat]: id });
      this.save(); return true;
    },
    setCustomColor(carId, hex) {
      if (!this.owns('paint', 'custom') || !/^#[0-9a-f]{6}$/i.test(hex)) return false;
      this.data.looks[carId] = Object.assign(this.look(carId), { paint: 'custom', custom: hex });
      this.save(); return true;
    },
    level(id) { return this.data.upgrades[id] || 0; },
    buyUpgrade(id) {
      const u = CR.UPGRADES.find(x => x.id === id);
      if (!u) return 'invalid';
      const l = this.level(id);
      if (l >= u.costs.length) return 'owned';
      if (!this.spend(u.costs[l])) return 'poor';
      this.data.upgrades[id] = l + 1;
      this.save();
      return 'ok';
    },
    bestOverall() { return Math.max(...Object.values(this.data.best)); },
    addScore(name, score, mode, stage) {
      name = String(name).replace(/\s+/g, ' ').trim().slice(0, 14) || 'Driver';
      const entry = { name, score: int(score), mode, stage, date: Date.now() };
      this.data.name = name;
      this.data.board.push(entry);
      this.data.board.sort((a, b) => b.score - a.score || a.date - b.date);
      this.data.board.length = Math.min(this.data.board.length, 200);
      this.save();
      return entry;
    },
    today(d = new Date()) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },
    dailyStatus(now = new Date()) {
      const { last, streak } = this.data.daily;
      const today = this.today(now);
      const y = new Date(now); y.setDate(y.getDate() - 1);
      const available = !last || today > last;
      const next = last === this.today(y) ? (streak % CR.DAILY.length) + 1 : 1;
      return { available, day: available ? next : streak, amount: CR.DAILY[(available ? next : streak || 1) - 1] };
    },
    claimDaily(now = new Date()) {
      const st = this.dailyStatus(now);
      if (!st.available) return 0;
      this.data.daily = { last: this.today(now), streak: st.day };
      this.addCoins(st.amount); this.check();
      return st.amount;
    },
    check() {
      let again = false;
      CR.ACHIEVEMENTS.forEach(a => {
        if (this.data.achievements.includes(a.id) || a.stat(this.data) < a.goal) return;
        this.data.achievements.push(a.id);
        this.data.coins += a.reward;
        this.data.stats.earned += a.reward;
        again = true;
        if (this.onAchievement) this.onAchievement(a);
      });
      if (again) { this.save(); this.check(); }
    }
  };

  /* Keep several open tabs from overwriting each other's purchases. */
  window.addEventListener('storage', e => { if (e.key === KEY) Store.load(); });
  CR.Store = Store;
  CR.SAVE_KEY = KEY;
})();
