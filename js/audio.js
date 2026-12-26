/* Coilbound — tiny WebAudio synth for punchy, dependency-free sound effects. */
(function () {
  'use strict';

  const STORAGE_KEY = 'coilbound-muted';

  class Sfx {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.noiseBuf = null;
      this.muted = false;
      try { this.muted = localStorage.getItem(STORAGE_KEY) === '1'; } catch (e) { /* ignore */ }
      this.lastPlay = Object.create(null);
    }

    ensure() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return true;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.42;
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        comp.attack.value = 0.003;
        comp.release.value = 0.18;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
        const len = Math.floor(this.ctx.sampleRate * 0.6);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        return true;
      } catch (e) {
        this.ctx = null;
        return false;
      }
    }

    setMuted(muted) {
      this.muted = !!muted;
      try { localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    tone(freq, freqEnd, dur, type, vol, delay = 0, attack = 0.004) {
      const ctx = this.ctx;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (freqEnd && freqEnd !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    }

    noise(dur, vol, delay = 0, freq = 1400, q = 0.8, type = 'lowpass') {
      const ctx = this.ctx;
      const t0 = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const filt = ctx.createBiquadFilter();
      filt.type = type;
      filt.frequency.setValueAtTime(freq, t0);
      filt.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    }

    arp(notes, step, dur, type, vol, delay = 0) {
      notes.forEach((f, i) => this.tone(f, f, dur, type, vol, delay + i * step));
    }

    play(name) {
      if (this.muted) return;
      const now = performance.now();
      const gap = name === 'hit' ? 35 : name === 'shoot' ? 45 : 0;
      if (gap && this.lastPlay[name] && now - this.lastPlay[name] < gap) return;
      this.lastPlay[name] = now;
      if (!this.ensure()) return;
      switch (name) {
        case 'click':
          this.tone(520, 420, 0.05, 'square', 0.09);
          break;
        case 'select':
          this.tone(520, 660, 0.07, 'square', 0.09);
          this.tone(880, 990, 0.12, 'square', 0.08, 0.06);
          break;
        case 'levelup':
          this.arp([523, 659, 784, 1047], 0.065, 0.16, 'square', 0.1);
          this.arp([262, 392], 0.13, 0.25, 'triangle', 0.12);
          break;
        case 'upgrade':
          this.arp([659, 880, 1175], 0.055, 0.13, 'square', 0.09);
          break;
        case 'shoot':
          this.tone(780, 420, 0.09, 'square', 0.055);
          break;
        case 'spit':
          this.tone(280, 520, 0.14, 'sine', 0.1);
          break;
        case 'arc':
          this.tone(1500, 400, 0.12, 'sawtooth', 0.065);
          this.noise(0.12, 0.08, 0, 3600, 1.5, 'highpass');
          break;
        case 'lance':
          this.tone(1200, 260, 0.22, 'sawtooth', 0.07);
          this.tone(1800, 900, 0.12, 'square', 0.035);
          break;
        case 'mine':
          this.tone(190, 90, 0.08, 'square', 0.07);
          break;
        case 'explode':
          this.noise(0.32, 0.28, 0, 700, 0.6);
          this.tone(130, 45, 0.26, 'sawtooth', 0.16);
          break;
        case 'hit':
          this.tone(240, 160, 0.045, 'square', 0.035);
          break;
        case 'kill':
          this.tone(520, 260, 0.11, 'triangle', 0.1);
          this.noise(0.08, 0.07, 0.02, 1800);
          break;
        case 'eat':
          this.tone(330, 520, 0.08, 'square', 0.09);
          this.tone(660, 880, 0.11, 'square', 0.08, 0.07);
          break;
        case 'apple':
          this.tone(660, 660, 0.08, 'triangle', 0.11);
          this.tone(990, 990, 0.14, 'triangle', 0.11, 0.08);
          break;
        case 'pickup':
          this.tone(240, 390, 0.07, 'triangle', 0.09);
          break;
        case 'hurt':
          this.tone(220, 70, 0.22, 'sawtooth', 0.16);
          this.noise(0.16, 0.12, 0, 900);
          break;
        case 'wall':
          this.tone(110, 45, 0.26, 'square', 0.18);
          this.noise(0.22, 0.22, 0, 500, 0.7);
          break;
        case 'self':
          this.tone(300, 90, 0.2, 'sawtooth', 0.14);
          break;
        case 'hammer':
          this.tone(160, 60, 0.25, 'sawtooth', 0.2);
          this.noise(0.3, 0.24, 0, 600, 0.6);
          break;
        case 'wave':
          this.arp([392, 523, 659, 784], 0.075, 0.16, 'square', 0.075);
          break;
        case 'boss':
          this.tone(70, 48, 0.9, 'sawtooth', 0.16);
          this.tone(105, 72, 0.8, 'square', 0.06, 0.12);
          this.noise(0.7, 0.1, 0.05, 260, 0.7);
          break;
        case 'summon':
          this.tone(320, 640, 0.16, 'sine', 0.07);
          break;
        case 'teleport':
          this.tone(900, 200, 0.18, 'sine', 0.08);
          break;
        case 'gameover':
          this.arp([392, 330, 262, 196, 131], 0.14, 0.34, 'triangle', 0.13);
          this.noise(0.5, 0.1, 0.5, 500);
          break;
        case 'win':
          this.arp([523, 659, 784, 1047, 1319], 0.07, 0.2, 'square', 0.1);
          break;
        default:
          this.tone(440, 440, 0.06, 'square', 0.05);
      }
    }
  }

  window.CB_AUDIO = new Sfx();
})();
