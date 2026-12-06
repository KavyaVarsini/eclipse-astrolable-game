/**
 * Procedural Web Audio API sound engine for G1721: Eclipse Astrolabe.
 * Synthesizes celestial background drone, night wind ambience, brass astrolabe clicks,
 * telescope optics whir, mirror chimes, star discovery chords, crumbling stone,
 * shadow warnings, and victory fanfare—with zero external asset failures.
 */

export class AudioEngine {
  constructor(initialSettings = {}) {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambientNodes = null;
    this.musicPlaying = false;
    this.arpeggioTimer = null;
    this.stepIdx = 0;

    this.settings = {
      master: initialSettings.master ?? 0.75,
      music: initialSettings.music ?? 0.55,
      sfx: initialSettings.sfx ?? 0.85,
      muted: initialSettings.muted ?? false,
    };
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this._applyVolumes();
  }

  setSettings(partial) {
    this.settings = { ...this.settings, ...partial };
    this._applyVolumes();
  }

  _applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const m = this.settings.muted ? 0 : this.settings.master;
    this.masterGain.gain.setTargetAtTime(m, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.settings.music, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfx, now, 0.04);
  }

  startMusic() {
    this.init();
    if (!this.ctx || this.musicPlaying) return;
    this.musicPlaying = true;

    // Warm celestial pad drone (D minor 9 / cosmic chord)
    const freqs = [146.83, 220.0, 261.63, 329.63]; // D3, A3, C4, E4
    const oscs = [];
    const padGain = this.ctx.createGain();
    padGain.gain.value = 0.09;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;

    padGain.connect(filter);
    filter.connect(this.musicGain);

    for (const f of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      osc.connect(padGain);
      osc.start();
      oscs.push(osc);
    }

    // Subtle night wind ambience using filtered noise
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 2.2;

    const windGain = this.ctx.createGain();
    windGain.gain.value = 0.045;

    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.musicGain);
    noise.start();

    this.ambientNodes = { oscs, noise, padGain, windGain };

    // Gentle celestial harp/glass arpeggio every 1.2s
    const scale = [293.66, 349.23, 440.0, 523.25, 659.25, 587.33, 440.0, 392.0];
    this.arpeggioTimer = setInterval(() => {
      if (!this.ctx || !this.musicPlaying || this.ctx.state !== 'running') return;
      const note = scale[this.stepIdx % scale.length];
      this.stepIdx++;
      this._playMusicTone(note, 0.9, 0.055, 'triangle');
    }, 1150);
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.arpeggioTimer) {
      clearInterval(this.arpeggioTimer);
      this.arpeggioTimer = null;
    }
    if (this.ambientNodes) {
      try {
        for (const o of this.ambientNodes.oscs) o.stop();
        this.ambientNodes.noise.stop();
      } catch {
        // Ignore already stopped
      }
      this.ambientNodes = null;
    }
  }

  _playMusicTone(freq, dur, vol, type = 'sine') {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  _playTone(freq, endFreq, dur, vol, type = 'sine') {
    this.init();
    if (!this.ctx || this.settings.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playJump() {
    this._playTone(230, 410, 0.14, 0.14, 'triangle');
  }

  playLand() {
    this._playTone(130, 65, 0.09, 0.12, 'sine');
  }

  playFragment() {
    this._playTone(587.33, 587.33, 0.2, 0.18, 'sine');
    setTimeout(() => this._playTone(880, 880, 0.35, 0.18, 'triangle'), 75);
  }

  playTelescopeMove() {
    this._playTone(180, 210, 0.05, 0.05, 'sine');
  }

  playAstrolabeTick() {
    this._playTone(420, 320, 0.06, 0.14, 'triangle');
  }

  playMirrorAdjust() {
    this._playTone(520, 560, 0.07, 0.11, 'sine');
  }

  playStarDiscovery() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this._playTone(n, n, 0.42, 0.16, 'sine'), idx * 80);
    });
  }

  playRayActivate() {
    this._playTone(440, 880, 0.28, 0.16, 'triangle');
    setTimeout(() => this._playTone(659.25, 1318.5, 0.35, 0.14, 'sine'), 80);
  }

  playCrumbleWarning() {
    this._playTone(190, 140, 0.11, 0.12, 'sawtooth');
  }

  playCrumbleCollapse() {
    this._playTone(140, 48, 0.28, 0.2, 'sawtooth');
  }

  playShadowWarning() {
    this._playTone(110, 92, 0.35, 0.15, 'sawtooth');
  }

  playCheckpoint() {
    this._playTone(440, 660, 0.25, 0.15, 'triangle');
    setTimeout(() => this._playTone(660, 880, 0.3, 0.14, 'sine'), 100);
  }

  playLevelComplete() {
    const chord = [440, 554.37, 659.25, 880, 1108.73];
    chord.forEach((n, i) => {
      setTimeout(() => this._playTone(n, n, 0.65, 0.18, 'triangle'), i * 95);
    });
  }

  playVictory() {
    const fanfare = [293.66, 440, 587.33, 739.99, 880, 1174.66];
    fanfare.forEach((n, i) => {
      setTimeout(() => this._playTone(n, n, 0.9, 0.2, 'triangle'), i * 115);
    });
  }

  playGameOver() {
    const notes = [330, 293.66, 246.94, 196.0];
    notes.forEach((n, i) => {
      setTimeout(() => this._playTone(n, n * 0.96, 0.45, 0.17, 'sine'), i * 140);
    });
  }
}
