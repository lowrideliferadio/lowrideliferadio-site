// Full Functioning Akai MPC Live III & MPC One Web Audio Workstation Engine
// 16 Velocity Pads, 2 Banks (South Side Boom-Bap/808 + G-Funk/Lowrider Chops), 16-Step Sequencer,
// Real-time Rec/Overdub, Note Repeat, 16 Levels, Full Level, Q-Link Filter/Res/Pitch/Drive, Tap Tempo & 3 Preset Beats!

export const BANK_A = [
  { name: '808 Sub',    color: '#ff4d79', type: '808',   freq: 48 },
  { name: 'Boom Kick',  color: '#ff4d79', type: 'kick',  freq: 62 },
  { name: 'Grimy Snr',  color: '#ffd147', type: 'snare', freq: 185 },
  { name: 'Dust Clap',  color: '#ffd147', type: 'clap',  freq: 1450 },
  { name: 'Closed Hat', color: '#ff4d79', type: 'chat',  freq: 8200 },
  { name: 'Open Hat',   color: '#ff4d79', type: 'ohat',  freq: 7400 },
  { name: 'Rim Shot',   color: '#ffd147', type: 'rim',   freq: 520 },
  { name: 'Cowbell',    color: '#ffd147', type: 'cow',   freq: 545 },
  { name: 'Dark Pno 1', color: '#38e8c6', type: 'chord', notes: [196, 233.1, 293.7, 349.2] },
  { name: 'Dark Pno 2', color: '#38e8c6', type: 'chord', notes: [174.6, 207.7, 261.6, 311.1] },
  { name: 'Soul Chop',  color: '#b478ff', type: 'chord', notes: [220, 261.6, 329.6, 392.0] },
  { name: 'Brass Stab', color: '#b478ff', type: 'brass', freq: 293.7 },
  { name: 'Crash Cym',  color: '#38e8c6', type: 'crash', freq: 6200 },
  { name: 'Tom Low',    color: '#38e8c6', type: 'tom',   freq: 115 },
  { name: 'Vinyl Grit', color: '#b478ff', type: 'vinyl', freq: 1200 },
  { name: 'Radio Drop', color: '#b478ff', type: 'horn',  freq: 392 },
];

export const BANK_B = [
  { name: 'G-Funk 808', color: '#ff4d79', type: '808',   freq: 55 },
  { name: 'Slap Kick',  color: '#ff4d79', type: 'kick',  freq: 72 },
  { name: 'Tight Snr',  color: '#ffd147', type: 'snare', freq: 215 },
  { name: 'West Clap',  color: '#ffd147', type: 'clap',  freq: 1700 },
  { name: 'Whistle C',  color: '#38e8c6', type: 'gfunk', freq: 523.25 },
  { name: 'Whistle Eb', color: '#38e8c6', type: 'gfunk', freq: 622.25 },
  { name: 'Whistle F',  color: '#38e8c6', type: 'gfunk', freq: 698.46 },
  { name: 'Whistle G',  color: '#38e8c6', type: 'gfunk', freq: 783.99 },
  { name: 'Bass C',     color: '#b478ff', type: 'bass',  freq: 65.41 },
  { name: 'Bass Eb',    color: '#b478ff', type: 'bass',  freq: 77.78 },
  { name: 'Bass F',     color: '#b478ff', type: 'bass',  freq: 87.31 },
  { name: 'Bass G',     color: '#b478ff', type: 'bass',  freq: 98.00 },
  { name: 'Rhodes Fm',  color: '#ff4d79', type: 'chord', notes: [174.6, 207.7, 261.6, 349.2] },
  { name: 'Rhodes Cm',  color: '#ff4d79', type: 'chord', notes: [130.8, 155.6, 196.0, 233.1] },
  { name: 'Talkbox',    color: '#ffd147', type: 'brass', freq: 329.6 },
  { name: 'Sub Drop',   color: '#b478ff', type: '808',   freq: 41.2 },
];

export const PRESET_BEATS = {
  southside: {
    name: 'South Side 92 BPM',
    bpm: 92, swing: 58, bank: 'A',
    steps: {
      1: [0, 3, 6, 10],
      0: [0, 10],
      2: [4, 12],
      4: [0, 2, 4, 6, 8, 10, 12, 14],
      5: [14],
      8: [0, 8],
      9: [12],
    }
  },
  lowrider: {
    name: 'Lowrider Bounce 86 BPM',
    bpm: 86, swing: 60, bank: 'B',
    steps: {
      1: [0, 7, 10],
      0: [0, 10],
      2: [4, 12],
      3: [4, 12],
      8: [0, 2, 10],
      10: [8],
      4: [0, 6],
      6: [12],
    }
  },
  grimy140: {
    name: 'Grimy 140',
    bpm: 140, swing: 52, bank: 'A',
    steps: {
      0: [0, 6, 10],
      1: [0, 10],
      2: [4, 12],
      3: [4, 12],
      4: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14, 15],
      7: [2, 14],
      11: [0, 8],
    }
  }
};

export class MpcWorkstation {
  constructor(onVisualUpdate) {
    this.onVisualUpdate = onVisualUpdate;
    this.ctx = null;
    this.masterGain = null;
    this.filterNode = null;
    this.driveNode = null;

    this.model = 'live3';
    this.bank = 'A';
    this.bpm = 92;
    this.swing = 56;
    this.volume = 0.85;
    this.cutoff = 14000;
    this.resonance = 1.2;
    this.pitchSemis = 0;
    this.drive = 0.25;

    this.playing = false;
    this.recording = false;
    this.overdub = false;
    this.metronome = false;
    this.fullLevel = true;
    this.levels16 = false;
    this.noteRepeatRate = 0;
    this.selectedPad = 0;
    this.mutedPads = new Set();

    this.grid = Array.from({ length: 16 }, () => new Array(16).fill(false));
    this.undoStack = [];
    this.currentStep = -1;
    this._timer = null;
    this._repeatTimer = null;
    this._tapTimes = [];
    this.lastHitLevel = 0;

    this.loadPreset('southside', false);
  }

  ensureAudio() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.driveNode = this.ctx.createWaveShaper();
      this._updateDriveCurve();
      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value = this.cutoff;
      this.filterNode.Q.value = this.resonance;
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.driveNode.connect(this.filterNode);
      this.filterNode.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  _updateDriveCurve() {
    if (!this.driveNode) return;
    const k = this.drive * 45;
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = k < 0.5 ? x : ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    this.driveNode.curve = curve;
  }

  setParam(key, val) {
    if (key === 'cutoff') {
      this.cutoff = val;
      if (this.filterNode) this.filterNode.frequency.setTargetAtTime(val, this.ctx.currentTime, 0.02);
    } else if (key === 'resonance') {
      this.resonance = val;
      if (this.filterNode) this.filterNode.Q.setTargetAtTime(val, this.ctx.currentTime, 0.02);
    } else if (key === 'pitch') {
      this.pitchSemis = val;
    } else if (key === 'drive') {
      this.drive = val;
      this._updateDriveCurve();
    } else if (key === 'volume') {
      this.volume = val;
      if (this.masterGain) this.masterGain.gain.setTargetAtTime(val, this.ctx.currentTime, 0.02);
    } else if (key === 'bpm') {
      this.bpm = Math.max(60, Math.min(180, Math.round(val)));
    } else if (key === 'swing') {
      this.swing = Math.max(50, Math.min(70, Math.round(val)));
    }
    this.onVisualUpdate?.();
  }

  getKit() { return this.bank === 'A' ? BANK_A : BANK_B; }

  pushUndo() {
    this.undoStack.push(this.grid.map(r => r.slice()));
    if (this.undoStack.length > 20) this.undoStack.shift();
  }

  undo() {
    if (!this.undoStack.length) return;
    this.grid = this.undoStack.pop();
    this.onVisualUpdate?.();
  }

  eraseSelected(all = false) {
    this.pushUndo();
    if (all) {
      this.grid = Array.from({ length: 16 }, () => new Array(16).fill(false));
    } else {
      this.grid[this.selectedPad].fill(false);
    }
    this.onVisualUpdate?.();
  }

  loadPreset(key, autoNotify = true) {
    const p = PRESET_BEATS[key];
    if (!p) return;
    this.pushUndo();
    this.bpm = p.bpm;
    this.swing = p.swing;
    this.bank = p.bank;
    this.grid = Array.from({ length: 16 }, () => new Array(16).fill(false));
    for (const [padStr, stepArr] of Object.entries(p.steps)) {
      const pi = Number(padStr);
      for (const s of stepArr) this.grid[pi][s] = true;
    }
    if (autoNotify) this.onVisualUpdate?.();
  }

  tapTempo() {
    const now = performance.now();
    if (this._tapTimes.length && now - this._tapTimes[this._tapTimes.length - 1] > 2000) {
      this._tapTimes = [];
    }
    this._tapTimes.push(now);
    if (this._tapTimes.length > 5) this._tapTimes.shift();
    if (this._tapTimes.length >= 2) {
      let sum = 0;
      for (let i = 1; i < this._tapTimes.length; i++) sum += this._tapTimes[i] - this._tapTimes[i - 1];
      const avgMs = sum / (this._tapTimes.length - 1);
      this.bpm = Math.max(60, Math.min(180, Math.round(60000 / avgMs)));
      this.onVisualUpdate?.();
    }
  }

  triggerPad(padIdx, velocity = 1.0, fromSequencer = false) {
    const ctx = this.ensureAudio();
    if (!ctx) return;
    const actualPad = this.levels16 && !fromSequencer ? this.selectedPad : padIdx;
    if (this.mutedPads.has(actualPad) && fromSequencer) return;

    if (!fromSequencer) {
      this.selectedPad = this.levels16 ? this.selectedPad : padIdx;
      if (this.playing && (this.recording || this.overdub) && this.currentStep >= 0) {
        this.pushUndo();
        this.grid[actualPad][this.currentStep] = true;
      }
    }

    const kit = this.getKit();
    const spec = kit[actualPad % 16];
    const vel = this.fullLevel ? 1.0 : Math.max(0.25, Math.min(1.0, velocity));
    const levelSemis = (this.levels16 && !fromSequencer) ? (padIdx - 7) : 0;
    const pitchMul = Math.pow(2, (this.pitchSemis + levelSemis) / 12);
    this._synthHit(ctx, spec, vel, pitchMul);
    this.lastHitLevel = Math.min(1, 0.55 + vel * 0.45);
    this.onVisualUpdate?.(padIdx);
  }

  _synthHit(ctx, spec, vel, pitchMul) {
    const t = ctx.currentTime;
    const out = this.driveNode;
    const type = spec.type;

    if (type === '808' || type === 'kick') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type === '808' ? 'sine' : 'triangle';
      const startF = (type === '808' ? 145 : 175) * pitchMul;
      const endF = spec.freq * pitchMul;
      const dur = type === '808' ? 0.55 : 0.24;
      o.frequency.setValueAtTime(startF, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(24, endF), t + (type === '808' ? 0.09 : 0.06));
      g.gain.setValueAtTime(0.95 * vel, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(out);
      o.start(t); o.stop(t + dur + 0.02);
    } else if (type === 'snare' || type === 'clap' || type === 'chat' || type === 'ohat' || type === 'crash' || type === 'vinyl') {
      const dur = type === 'crash' ? 0.65 : type === 'ohat' ? 0.34 : type === 'chat' ? 0.065 : type === 'vinyl' ? 0.45 : 0.19;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (type === 'vinyl' && Math.random() > 0.06 ? 0.18 : 1);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter();
      flt.type = (type === 'chat' || type === 'ohat' || type === 'crash') ? 'highpass' : 'bandpass';
      flt.frequency.value = Math.min(18000, spec.freq * pitchMul);
      const g = ctx.createGain();
      g.gain.setValueAtTime((type === 'chat' ? 0.38 : 0.72) * vel, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(flt).connect(g).connect(out);
      src.start(t);
      if (type === 'snare') {
        const body = ctx.createOscillator(), bg = ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(spec.freq * pitchMul, t);
        body.frequency.exponentialRampToValueAtTime(95 * pitchMul, t + 0.11);
        bg.gain.setValueAtTime(0.55 * vel, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
        body.connect(bg).connect(out); body.start(t); body.stop(t + 0.14);
      }
    } else if (type === 'cow' || type === 'rim') {
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      o1.type = 'square'; o2.type = 'square';
      o1.frequency.value = spec.freq * pitchMul;
      o2.frequency.value = (type === 'cow' ? 815 : 1620) * pitchMul;
      g.gain.setValueAtTime(0.32 * vel, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o1.connect(g); o2.connect(g); g.connect(out);
      o1.start(t); o2.start(t); o1.stop(t + 0.16); o2.stop(t + 0.16);
    } else if (type === 'tom' || type === 'bass') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type === 'bass' ? 'sawtooth' : 'sine';
      o.frequency.setValueAtTime(spec.freq * (type === 'tom' ? 1.5 : 1.08) * pitchMul, t);
      o.frequency.exponentialRampToValueAtTime(spec.freq * pitchMul, t + 0.14);
      g.gain.setValueAtTime(0.58 * vel, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (type === 'bass' ? 0.42 : 0.25));
      o.connect(g).connect(out); o.start(t); o.stop(t + 0.45);
    } else if (type === 'chord') {
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(0.24 * vel, t);
      bus.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      bus.connect(out);
      for (const f of spec.notes) {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f * pitchMul, t);
        o.connect(bus); o.start(t); o.stop(t + 0.75);
      }
    } else if (type === 'gfunk') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(spec.freq * 0.94 * pitchMul, t);
      o.frequency.exponentialRampToValueAtTime(spec.freq * pitchMul, t + 0.08);
      g.gain.setValueAtTime(0.32 * vel, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      o.connect(g).connect(out); o.start(t); o.stop(t + 0.58);
    } else {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(spec.freq * pitchMul, t);
      g.gain.setValueAtTime(0.28 * vel, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      o.connect(g).connect(out); o.start(t); o.stop(t + 0.45);
    }
  }

  _playClick(accent) {
    const ctx = this.ensureAudio();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = accent ? 1320 : 880;
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + 0.05);
  }

  startPlay(fromStart = false) {
    this.ensureAudio();
    if (fromStart) this.currentStep = -1;
    if (this.playing) return;
    this.playing = true;
    this._scheduleNextStep();
    this.onVisualUpdate?.();
  }

  stopPlay() {
    this.playing = false;
    this.recording = false;
    clearTimeout(this._timer);
    this.currentStep = -1;
    this.onVisualUpdate?.();
  }

  _scheduleNextStep() {
    if (!this.playing) return;
    this.currentStep = (this.currentStep + 1) % 16;
    if (this.metronome && this.currentStep % 4 === 0) {
      this._playClick(this.currentStep === 0);
    }
    for (let p = 0; p < 16; p++) {
      if (this.grid[p][this.currentStep]) {
        this.triggerPad(p, 0.92, true);
      }
    }
    this.onVisualUpdate?.();
    const base16 = (60 / this.bpm / 4) * 1000;
    const swingFactor = (this.currentStep % 2 === 0) ? (this.swing / 50) : ((100 - this.swing) / 50);
    this._timer = setTimeout(() => this._scheduleNextStep(), Math.max(40, base16 * swingFactor));
  }

  startNoteRepeat(padIdx) {
    this.triggerPad(padIdx, 1.0, false);
    if (!this.noteRepeatRate) return;
    this.stopNoteRepeat();
    const intervalMs = (60 / this.bpm) * (4 / this.noteRepeatRate) * 1000;
    this._repeatTimer = setInterval(() => this.triggerPad(padIdx, 0.95, false), Math.max(45, intervalMs));
  }

  stopNoteRepeat() {
    clearInterval(this._repeatTimer);
    this._repeatTimer = null;
  }

  toggleStep(padIdx, stepIdx) {
    this.pushUndo();
    this.grid[padIdx][stepIdx] = !this.grid[padIdx][stepIdx];
    this.onVisualUpdate?.();
  }

  decayVu(dt) {
    this.lastHitLevel = Math.max(0, this.lastHitLevel - dt * 2.6);
    return this.lastHitLevel;
  }
}
