// Lowride Life Radio Live Stream + Now Playing Poller + Web Audio Studio SFX / MPC Synth

export const STATION_API = {
  streamMp3: 'https://stream.lowrideliferadio.com/stream',
  streamHls: 'https://stream.lowrideliferadio.com/hls/live.m3u8',
  nowPlaying: 'https://stream.lowrideliferadio.com/api/nowplaying',
};

export class StudioAudio {
  constructor(onNowPlaying, onPlayState) {
    this.onNowPlaying = onNowPlaying;
    this.onPlayState = onPlayState;
    this.playing = false;
    this.np = { title: 'Lowride Life Radio', artist: 'South Side Austin · Live 24/7', show: 'ON AIR', listeners: null };
    this.audio = new Audio();
    this.audio.preload = 'none';
    this.audio.crossOrigin = 'anonymous';
    this.audio.setAttribute('playsinline', '');
    this.ctx = null;
    this.vuLevel = 0.08;

    this.audio.addEventListener('playing', () => {
      this.playing = true;
      this.onPlayState?.(true);
    });
    this.audio.addEventListener('pause', () => {
      this.playing = false;
      this.onPlayState?.(false);
    });
    this.audio.addEventListener('error', () => {
      this.playing = false;
      this.onPlayState?.(false, 'Stream reconnecting…');
    });

    this.pollNowPlaying();
    this._pollTimer = setInterval(() => this.pollNowPlaying(), 15000);
  }

  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async toggleLive() {
    this.ensureCtx();
    if (this.playing) {
      this.audio.pause();
      this.audio.src = '';
      return false;
    }
    const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent || '');
    const src = (isIOS && this.audio.canPlayType('application/vnd.apple.mpegurl'))
      ? STATION_API.streamHls
      : STATION_API.streamMp3 + '?t=' + Date.now();
    this.audio.src = src;
    try {
      await this.audio.play();
      return true;
    } catch (_) {
      // Fallback to MP3 if HLS failed
      if (src !== STATION_API.streamMp3) {
        this.audio.src = STATION_API.streamMp3 + '?t=' + Date.now();
        try { await this.audio.play(); return true; } catch (e2) { /* ignore */ }
      }
      this.onPlayState?.(false, 'Tap LIVE again to start audio');
      return false;
    }
  }

  async pollNowPlaying() {
    try {
      const r = await fetch(STATION_API.nowPlaying + '?_=' + Math.floor(Date.now() / 5000), { cache: 'no-store' });
      if (!r.ok) return;
      const d = await r.json();
      const nowObj = d.now || d;
      this.np = {
        title: (nowObj.title || d.title || 'Lowride Life Radio').trim(),
        artist: (nowObj.artist || d.artist || 'South Side Austin · Live 24/7').trim(),
        show: d.show || (d.on_air ? 'ON AIR' : 'AUTO DJ'),
        listeners: typeof d.listeners === 'number' ? d.listeners : null,
      };
      this.onNowPlaying?.(this.np);
    } catch (_) {
      // Keep last known metadata silently
    }
  }

  getVuLevel(timeSec) {
    if (this.playing) {
      const beat = Math.abs(Math.sin(timeSec * 5.2)) * 0.42 + Math.abs(Math.sin(timeSec * 11.7)) * 0.28 + Math.random() * 0.2;
      this.vuLevel = this.vuLevel * 0.72 + Math.min(0.98, 0.22 + beat) * 0.28;
    } else {
      const idle = 0.08 + Math.abs(Math.sin(timeSec * 1.9)) * 0.08;
      this.vuLevel = this.vuLevel * 0.85 + idle * 0.15;
    }
    return this.vuLevel;
  }

  // MPC 16-Pad Synthesizer (0..15)
  playMpcPad(padIndex) {
    const ctx = this.ensureCtx();
    if (!ctx) return 'Pad ' + (padIndex + 1);
    const t = ctx.currentTime;
    const labels = [
      '808 Sub Kick', 'South Side Kick', 'Grimy Snare', 'Crisp Clap',
      'Closed Hat', 'Open Hat', 'Lowrider Cowbell', 'Rimshot',
      'Dark Minor Chord', 'G-Funk Lead', 'Rhodes Stab', 'Vinyl Brass',
      'Bass Glide C', 'Bass Glide F', 'Bass Glide G', 'Airhorn Drop'
    ];
    const kind = padIndex % 16;

    if (kind === 0 || kind === 1) {
      // 808 Kick
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(kind === 0 ? 135 : 170, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + (kind === 0 ? 0.42 : 0.22));
      g.gain.setValueAtTime(0.85, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (kind === 0 ? 0.48 : 0.28));
      osc.connect(g).connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.5);
    } else if (kind === 2 || kind === 3 || kind === 4 || kind === 5) {
      // Noise percussion (snare, clap, hats)
      const dur = kind === 5 ? 0.32 : kind === 4 ? 0.07 : 0.18;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter();
      flt.type = kind >= 4 ? 'highpass' : 'bandpass';
      flt.frequency.value = kind >= 4 ? 7200 : kind === 3 ? 1600 : 1100;
      const g = ctx.createGain();
      g.gain.setValueAtTime(kind >= 4 ? 0.35 : 0.65, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(flt).connect(g).connect(ctx.destination);
      src.start(t);
      if (kind === 2) {
        const tone = ctx.createOscillator(), tg = ctx.createGain();
        tone.frequency.setValueAtTime(195, t);
        tone.frequency.exponentialRampToValueAtTime(110, t + 0.1);
        tg.gain.setValueAtTime(0.45, t); tg.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
        tone.connect(tg).connect(ctx.destination); tone.start(t); tone.stop(t + 0.12);
      }
    } else if (kind === 6 || kind === 7) {
      // Cowbell / Rimshot
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      o1.type = 'square'; o2.type = 'square';
      o1.frequency.value = kind === 6 ? 545 : 420;
      o2.frequency.value = kind === 6 ? 815 : 1650;
      g.gain.setValueAtTime(0.28, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o1.connect(g); o2.connect(g); g.connect(ctx.destination);
      o1.start(t); o2.start(t); o1.stop(t + 0.17); o2.stop(t + 0.17);
    } else if (kind >= 8 && kind <= 11) {
      // Chords / Synth stabs
      const chords = [
        [220, 261.6, 329.6, 392],
        [440, 523.25, 659.25],
        [196, 233.1, 293.7, 349.2],
        [174.6, 220, 261.6, 329.6]
      ];
      const notes = chords[kind - 8];
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.18, t);
      master.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
      master.connect(lp).connect(ctx.destination);
      notes.forEach(f => {
        const o = ctx.createOscillator();
        o.type = kind === 9 ? 'sawtooth' : 'triangle';
        o.frequency.setValueAtTime(f, t);
        o.connect(master); o.start(t); o.stop(t + 0.68);
      });
    } else if (kind >= 12 && kind <= 14) {
      // Deep bass glide
      const freqs = [65.4, 87.3, 98.0];
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(freqs[kind - 12] * 1.12, t);
      o.frequency.exponentialRampToValueAtTime(freqs[kind - 12], t + 0.14);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 340;
      g.gain.setValueAtTime(0.45, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      o.connect(lp).connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + 0.48);
    } else {
      // Classic radio brass drop
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(392, t);
      o.frequency.linearRampToValueAtTime(415, t + 0.08);
      o.frequency.linearRampToValueAtTime(392, t + 0.42);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2100;
      g.gain.setValueAtTime(0.24, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      o.connect(lp).connect(g).connect(ctx.destination);
      o.start(t); o.stop(t + 0.48);
    }
    return labels[kind];
  }

  // Hydraulic Switch Hiss + Heavy Sub Thump
  playHydraulics() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Pneumatic hiss
    const dur = 0.24;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2600; bp.Q.value = 1.4;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(0.32, t); ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(bp).connect(ng).connect(ctx.destination);
    src.start(t);

    // Hydraulic pump whine + chassis thump
    const pump = ctx.createOscillator(), pg = ctx.createGain();
    pump.type = 'sawtooth';
    pump.frequency.setValueAtTime(140, t);
    pump.frequency.exponentialRampToValueAtTime(420, t + 0.14);
    pg.gain.setValueAtTime(0.14, t); pg.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    pump.connect(pg).connect(ctx.destination); pump.start(t); pump.stop(t + 0.19);

    const thump = ctx.createOscillator(), tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(95, t + 0.05);
    thump.frequency.exponentialRampToValueAtTime(32, t + 0.32);
    tg.gain.setValueAtTime(0.55, t + 0.05); tg.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    thump.connect(tg).connect(ctx.destination); thump.start(t + 0.05); thump.stop(t + 0.38);
  }

  // Basketball bounce thud
  playBounce(intensity = 0.7) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(130 + intensity * 40, t);
    o.frequency.exponentialRampToValueAtTime(52, t + 0.13);
    g.gain.setValueAtTime(Math.min(0.5, 0.18 + intensity * 0.32), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + 0.17);
  }

  // Studio chime / radio bumper cue for Mimi & Lola dialogue
  playStudioCue(host = 'mimi') {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = host === 'mimi' ? [329.6, 392.0, 493.9, 659.3] : [261.6, 311.1, 392.0, 523.3];
    notes.forEach((freq, idx) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      const st = t + idx * 0.09;
      o.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.18, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.36);
      o.connect(g).connect(ctx.destination);
      o.start(st); o.stop(st + 0.38);
    });
  }
}
