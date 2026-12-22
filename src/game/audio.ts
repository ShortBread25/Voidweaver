import { loadSettings, saveSettings } from './save';

export type SfxName =
  | 'click' | 'shoot' | 'crush' | 'switch' | 'hit' | 'kill' | 'pickup' | 'hurt' | 'buy'
  | 'wave' | 'boss' | 'slash' | 'snap' | 'dash' | 'win' | 'lose' | 'deny' | 'bossHit' | 'zone' | 'pulse';
export type Mood = 'off' | 'menu' | 'battle' | 'boss' | 'shop';

class AudioSys {
  ctx: AudioContext | null = null;
  master!: GainNode;
  sfxBus!: GainNode;
  musicBus!: GainNode;
  noiseBuf!: AudioBuffer;
  volume = 0.6;
  muted = false;
  mood: Mood = 'off';
  rootSemi = 0;
  step = 0;
  nextTime = 0;
  timer: number | null = null;
  lastPickup = 0;
  styleTier = 0;
  setStyleTier(tier: number) { this.styleTier = Math.max(0, Math.min(6, tier)); }

  constructor() {
    const s = loadSettings();
    this.volume = s.volume;
    this.muted = s.muted;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      this.master = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.sfxBus.gain.value = 0.9;
      this.musicBus.gain.value = 0.45;
      this.sfxBus.connect(this.master);
      this.musicBus.connect(this.master);
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 1.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.applyVolume();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  }

  applyVolume() {
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
  }
  setVolume(v: number) {
    this.volume = v;
    saveSettings({ volume: this.volume, muted: this.muted });
    this.applyVolume();
  }
  setMuted(m: boolean) {
    this.muted = m;
    saveSettings({ volume: this.volume, muted: this.muted });
    this.applyVolume();
  }

  tone(f: number, t: number, dur: number, type: OscillatorType, vol: number, dest: AudioNode, slideTo?: number, attack = 0.01) {
    const c = this.ctx!;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  noise(t: number, dur: number, vol: number, ftype: BiquadFilterType, f0: number, dest: AudioNode, f1?: number) {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const fl = c.createBiquadFilter();
    fl.type = ftype;
    fl.frequency.setValueAtTime(f0, t);
    if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl);
    fl.connect(g);
    g.connect(dest);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }

  play(name: SfxName) {
    if (this.muted || !this.ensure() || !this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime;
    const d = this.sfxBus;
    switch (name) {
      case 'click': this.tone(660, t, 0.07, 'triangle', 0.25, d, 880); break;
      case 'shoot': this.tone(900 + Math.random() * 200, t, 0.12, 'sine', 0.16, d, 280); this.noise(t, 0.05, 0.05, 'highpass', 4000, d); break;
      case 'crush': this.tone(70, t, 0.25, 'sawtooth', 0.14, d, 40); break;
      case 'switch': this.tone(220, t, 0.25, 'sine', 0.3, d, 880); this.tone(440, t, 0.25, 'triangle', 0.15, d, 110); break;
      case 'hit': this.tone(300, t, 0.06, 'square', 0.07, d, 150); break;
      case 'bossHit': this.tone(140, t, 0.08, 'square', 0.1, d, 80); break;
      case 'kill': this.tone(500, t, 0.18, 'triangle', 0.22, d, 90); this.noise(t, 0.15, 0.12, 'bandpass', 1500, d, 300); break;
      case 'pickup': {
        const n = performance.now();
        if (n - this.lastPickup < 40) return;
        this.lastPickup = n;
        this.tone(1000 + Math.random() * 600, t, 0.12, 'sine', 0.1, d, 1800);
        break;
      }
      case 'hurt': this.tone(120, t, 0.3, 'sawtooth', 0.35, d, 40); this.noise(t, 0.2, 0.25, 'lowpass', 1200, d, 200); break;
      case 'buy': [660, 880, 1320].forEach((f, i) => this.tone(f, t + i * 0.06, 0.2, 'triangle', 0.2, d)); break;
      case 'wave': this.tone(196, t, 0.5, 'sawtooth', 0.14, d, 392); this.tone(392, t + 0.15, 0.5, 'triangle', 0.14, d); break;
      case 'boss':
        this.tone(55, t, 1.6, 'sawtooth', 0.4, d, 41);
        this.tone(58, t, 1.6, 'square', 0.2, d, 43);
        this.noise(t, 1.4, 0.25, 'lowpass', 400, d, 3000);
        break;
      case 'slash':
        this.noise(t, 0.7, 0.9, 'highpass', 800, d, 8000);
        this.tone(2400, t, 0.5, 'sawtooth', 0.3, d, 60);
        this.tone(60, t, 1.2, 'sine', 0.8, d, 25);
        break;
      case 'snap':
        this.noise(t, 0.12, 0.9, 'bandpass', 3500, d);
        this.tone(800, t, 0.15, 'square', 0.35, d, 100);
        this.tone(55, t, 0.5, 'sine', 0.8, d, 30);
        break;
      case 'dash': this.noise(t, 0.2, 0.2, 'bandpass', 500, d, 3000); break;
      case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, t + i * 0.12, 0.5, 'triangle', 0.22, d)); break;
      case 'lose': [440, 370, 294, 220, 147].forEach((f, i) => this.tone(f, t + i * 0.2, 0.6, 'sawtooth', 0.15, d)); break;
      case 'deny': this.tone(150, t, 0.15, 'square', 0.15, d, 100); break;
      case 'zone': this.tone(90, t, 0.4, 'sawtooth', 0.25, d, 30); this.noise(t, 0.3, 0.3, 'lowpass', 800, d, 100); break;
      case 'pulse': this.tone(300, t, 0.3, 'sine', 0.12, d, 600); break;
    }
  }

  // ---------- music ----------
  setMood(m: Mood, root = 0) {
    this.rootSemi = root;
    if (m === this.mood) return;
    this.mood = m;
    if (m === 'off') {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      return;
    }
    if (!this.ctx) return; // will be started upon first interaction via resumeMusic()
    this.startTimer();
  }
  resumeMusic() {
    if (!this.ensure() || this.mood === 'off') return;
    if (!this.timer) this.startTimer();
  }
  startTimer() {
    if (!this.ctx) return;
    if (this.timer) clearInterval(this.timer);
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 40);
  }

  schedule() {
    const c = this.ctx;
    if (!c || this.mood === 'off') return;
    const bpm = (this.mood === 'menu' ? 72 : this.mood === 'shop' ? 92 : this.mood === 'battle' ? 124 : 148) + (this.mood === 'boss' ? this.styleTier * 2 : this.styleTier * 3);
    const stepDur = 60 / bpm / 4;
    while (this.nextTime < c.currentTime + 0.15) {
      this.playStep(this.step, this.nextTime, stepDur);
      this.nextTime += stepDur;
      this.step++;
    }
  }

  playStep(step: number, t: number, sd: number) {
    const m = this.musicBus;
    const s = step % 16;
    const bar = Math.floor(step / 16) % 4;
    const prog = [0, 8, 3, 10];
    const chordRoot = prog[bar] + this.rootSemi;
    const f = (semi: number, oct = 0) => 110 * Math.pow(2, (semi + oct * 12) / 12);
    const minor = [0, 3, 7, 10];
    const mood = this.mood;
    if (mood === 'menu' || mood === 'shop') {
      if (s === 0) {
        [0, 3, 7, 12].forEach((iv) => this.tone(f(chordRoot + iv, -1), t, sd * 16, 'sine', 0.12, m, undefined, 0.8));
        this.tone(f(chordRoot, -2), t, sd * 16, 'triangle', 0.15, m, undefined, 0.3);
      }
      if (s % 2 === 0 && (mood === 'shop' || Math.random() < 0.55)) {
        const iv = minor[(s / 2 + bar) % 4];
        this.tone(f(chordRoot + iv, 1), t, sd * 4, 'sine', mood === 'shop' ? 0.1 : 0.07, m);
      }
      if (mood === 'shop' && s % 4 === 0) this.tone(f(chordRoot, -2), t, sd * 3, 'triangle', 0.14, m);
    } else {
      const boss = mood === 'boss';
      if (s % 4 === 0) {
        this.tone(120, t, 0.18, 'sine', 0.5, m, 40);
      }
      if (boss && (s === 4 || s === 12)) this.noise(t, 0.12, 0.2, 'bandpass', 1800, m);
      if (!boss && (s === 4 || s === 12)) this.noise(t, 0.08, 0.1, 'bandpass', 2400, m);
      if (s % 2 === 1) this.noise(t, 0.03, boss ? 0.07 : 0.05, 'highpass', 7000, m);
      if (this.styleTier >= 3 && s % 4 === 2) this.noise(t, 0.045, 0.035 + this.styleTier * 0.006, 'highpass', 9000, m);
      if (this.styleTier >= 5 && s % 2 === 0) this.tone(f(chordRoot + [7, 10, 12, 15][(s / 2 + bar) % 4], 2), t, sd * 1.2, 'triangle', 0.025 + this.styleTier * 0.004, m);
      // bass
      if (boss ? true : s % 2 === 0) {
        const o = boss && s % 4 === 2 ? 1 : 0;
        this.tone(f(chordRoot, -2 + o), t, sd * 1.6, 'sawtooth', 0.14, m);
      }
      // arp
      const arpIv = minor[(s * (boss ? 3 : 1) + bar) % 4];
      if (s % 2 === 0 || boss) this.tone(f(chordRoot + arpIv, 1 + (s % 8 > 4 ? 1 : 0)), t, sd * 1.5, boss ? 'sawtooth' : 'square', 0.035, m);
      if (s === 0) this.tone(f(chordRoot, 0), t, sd * 16, 'triangle', 0.1, m, undefined, 0.4);
    }
  }
}

export const audio = new AudioSys();
