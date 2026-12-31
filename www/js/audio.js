/* All music and sound effects are synthesized with the Web Audio API (no asset files). */
(function () {
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  /* chords are [root, third, fifth]; lead is 16 steps of chord-tone indexes (-1 = rest) */
  const TRACKS = {
    menu:      { bpm: 96,  wave: 'triangle', lead: [0,-1,1,-1,2,-1,3,-1,2,-1,1,-1,2,-1,-1,-1], chords: [[57,60,64],[53,57,60],[48,52,55],[55,59,62]], drums: 'soft' },
    city:      { bpm: 126, wave: 'square',   lead: [0,-1,2,0,3,-1,2,1,0,-1,2,0,4,3,2,1],       chords: [[52,55,59],[48,52,55],[55,59,62],[50,54,57]], drums: 'rock' },
    halloween: { bpm: 108, wave: 'sawtooth', lead: [0,-1,-1,1,2,-1,1,-1,0,-1,-1,4,3,-1,-1,-1], chords: [[50,53,56],[49,52,56],[50,53,57],[46,50,53]], drums: 'soft' },
    summer:    { bpm: 118, wave: 'square',   lead: [2,-1,3,2,-1,1,0,-1,2,-1,3,4,-1,3,2,-1],    chords: [[55,59,62],[60,64,67],[57,60,64],[62,66,69]], drums: 'latin' },
    winter:    { bpm: 112, wave: 'sine',     lead: [3,3,3,-1,4,4,4,-1,3,4,2,-1,1,-1,0,-1],     chords: [[60,64,67],[57,60,64],[53,57,60],[55,59,62]], drums: 'bells' },
    tropical:  { bpm: 104, wave: 'triangle', lead: [0,2,-1,3,-1,2,1,-1,4,-1,3,2,-1,1,2,-1],    chords: [[53,57,60],[58,62,65],[55,58,62],[60,64,67]], drums: 'latin' },
    neon:      { bpm: 134, wave: 'sawtooth', lead: [0,1,2,3,0,1,2,3,4,3,2,1,4,3,2,1],          chords: [[45,48,52],[45,48,52],[41,45,48],[43,47,50]], drums: 'four' }
  };

  const Sound = {
    ctx: null, track: null, pending: 'menu', step: 0, nextTime: 0, timer: null, engine: null,
    music: 0.6, sfx: 0.8, muted: false,
    /* Must be called from a user gesture (browser autoplay rules). */
    unlock() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = (this.ctx = new AC());
      this.master = c.createGain(); this.master.connect(c.destination);
      this.musicBus = c.createGain(); this.musicBus.connect(this.master);
      this.fade = c.createGain(); this.fade.connect(this.musicBus);
      this.sfxBus = c.createGain(); this.sfxBus.connect(this.master);
      const len = c.sampleRate;
      this.noise = c.createBuffer(1, len, len);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.apply();
      this.play(this.pending);
      this.timer = setInterval(() => this.schedule(), 40);
    },
    apply(s) {
      if (s) { this.music = s.music; this.sfx = s.sfx; this.muted = s.muted; }
      if (!this.ctx) return;
      this.master.gain.value = this.muted ? 0 : 1;
      this.musicBus.gain.value = this.music * 0.35;
      this.sfxBus.gain.value = this.sfx * 0.6;
    },
    /* One sequencer only, so two music tracks can never overlap. */
    play(name) {
      const stage = CR.STAGES.find(s => s.id === name);
      const preferred = stage && stage.theme;
      const trackName = TRACKS[name] ? name : (TRACKS[preferred] ? preferred : stage && stage.weather === 'snow' ? 'winter' : stage && stage.weather === 'dust' ? 'summer' : stage && stage.weather === 'rain' ? 'neon' : stage && stage.weather === 'leaves' ? 'halloween' : stage && stage.weather === 'petals' ? 'tropical' : 'city');
      this.pending = trackName;
      name = trackName;
      if (!this.ctx || this.track === name) return;
      const t = this.ctx.currentTime, g = this.fade.gain;
      const old = this.fade;                        // fade the old track out, then drop its queued notes
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.0001, t + 0.25);
      setTimeout(() => old.disconnect(), 300);
      this.fade = this.ctx.createGain(); this.fade.connect(this.musicBus);
      this.fade.gain.setValueAtTime(0.0001, t + 0.25);
      this.fade.gain.linearRampToValueAtTime(1, t + 1);
      this.track = name; this.step = 0; this.nextTime = t + 0.3;
    },
    schedule() {
      const c = this.ctx;
      if (!c || !this.track || c.state !== 'running') return;
      const tr = TRACKS[this.track], dur = 60 / tr.bpm / 4;
      if (this.nextTime < c.currentTime - 0.2) this.nextTime = c.currentTime + 0.05;
      while (this.nextTime < c.currentTime + 0.2) {
        const s = this.step % 16, ch = tr.chords[Math.floor(this.step / 16) % tr.chords.length], t = this.nextTime, out = this.fade;
        const notes = [ch[0], ch[1], ch[2], ch[0] + 12, ch[1] + 12];
        if (s % 2 === 0) this.tone(midi(ch[0] - 12), t, dur * 1.6, 'triangle', s % 8 === 0 ? 0.55 : 0.32, out);
        const n = tr.lead[s];
        if (n >= 0) this.tone(midi(notes[n] + 12), t, dur * (tr.drums === 'bells' ? 3 : 1.4), tr.wave, tr.wave === 'sine' || tr.wave === 'triangle' ? 0.3 : 0.11, out);
        if (s === 0) ch.forEach(m => this.tone(midi(m), t, dur * 15, 'sine', 0.09, out, 0.15));
        const d = tr.drums;
        if ((d === 'four' && s % 4 === 0) || (d !== 'soft' && d !== 'bells' && s % 8 === 0) || (d === 'soft' && s === 0)) this.tone(130, t, 0.14, 'sine', 0.8, out, 0.003, 40);
        if ((d === 'rock' || d === 'four') && s % 8 === 4) this.hiss(t, 0.12, 0.3, 1800, out);
        if (d === 'latin' && (s === 3 || s === 6 || s === 10 || s === 12)) this.hiss(t, 0.05, 0.25, 3500, out);
        if (d !== 'soft' && s % 2 === 0) this.hiss(t, 0.03, d === 'bells' ? 0.08 : 0.14, 7000, out);
        this.step++; this.nextTime += dur;
      }
    },
    tone(freq, t, dur, type, vol, out, attack = 0.008, endFreq) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.01));
      o.connect(g); g.connect(out || this.sfxBus);
      o.start(t); o.stop(t + dur + 0.05);
    },
    hiss(t, dur, vol, freq, out, type = 'highpass', endFreq) {
      const c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, t);
      if (endFreq) f.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(out || this.sfxBus);
      src.start(t); src.stop(t + dur + 0.02);
    },
    fx(name) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const seq = (notes, gap, type, vol, len) => notes.forEach((n, i) => this.tone(midi(n), t + i * gap, len, type, vol));
      switch (name) {
        case 'click': this.tone(660, t, 0.07, 'triangle', 0.35, null, 0.004, 880); break;
        case 'coin': seq([83, 88], 0.06, 'square', 0.18, 0.16); break;
        case 'move': this.hiss(t, 0.16, 0.25, 500, null, 'bandpass', 2400); break;
        case 'crash': this.hiss(t, 0.7, 0.9, 3000, null, 'lowpass', 120); this.tone(110, t, 0.5, 'sawtooth', 0.6, null, 0.004, 30); break;
        case 'shield': this.hiss(t, 0.3, 0.4, 2500, null, 'bandpass', 600); seq([76, 69], 0.07, 'sine', 0.5, 0.3); break;
        case 'gameover': seq([64, 60, 57, 52], 0.17, 'triangle', 0.5, 0.35); break;
        case 'unlock': seq([60, 64, 67, 72, 76, 79], 0.07, 'triangle', 0.4, 0.4); break;
        case 'buy': seq([72, 76, 84], 0.08, 'square', 0.2, 0.25); this.hiss(t, 0.2, 0.15, 6000); break;
        case 'upgrade': seq([55, 62, 67, 74, 79], 0.055, 'sawtooth', 0.16, 0.22); break;
        case 'achievement': seq([72, 72, 79, 84], 0.11, 'square', 0.2, 0.35); break;
        case 'error': seq([52, 47], 0.1, 'sawtooth', 0.22, 0.14); break;
        case 'boost': this.hiss(t, 0.9, 0.5, 200, null, 'bandpass', 3000); break;
        case 'powerup': seq([67, 74, 79, 86], 0.045, 'triangle', 0.32, 0.22); break;
        case 'jump': this.hiss(t, 0.42, 0.42, 420, null, 'bandpass', 4200); seq([72, 79, 84], 0.055, 'triangle', 0.28, 0.18); break;
        case 'count': this.tone(520, t, 0.15, 'square', 0.2); break;
        case 'go': this.tone(1040, t, 0.3, 'square', 0.22); break;
      }
    },
    engineSet(speed) {
      if (!this.ctx) return;
      if (speed <= 0) {
        if (this.engine) { this.engine.o.stop(); this.engine = null; }
        return;
      }
      if (!this.engine) {
        const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
        o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0.12;
        o.connect(f); f.connect(g); g.connect(this.sfxBus); o.start();
        this.engine = { o, g };
      }
      this.engine.o.frequency.setTargetAtTime(38 + speed * 0.11, this.ctx.currentTime, 0.1);
    }
  };
  document.addEventListener('visibilitychange', () => {
    if (!Sound.ctx) return;
    if (document.hidden) Sound.ctx.suspend(); else Sound.ctx.resume();
  });
  CR.Sound = Sound;
  CR.TRACKS = TRACKS;
})();
