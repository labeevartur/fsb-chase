// Процедурный Web Audio API синтезатор эффектов погони
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._lastTapAt = 0;
    this._lastTurboAt = 0;
  }

  unlock() {
    if (this.muted) return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch (_) {
      this.ctx = null;
    }
  }

  setMuted(m) {
    this.muted = !!m;
  }

  _ready() {
    if (this.muted) return null;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  join() {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(520, t);
      o.frequency.exponentialRampToValueAtTime(880, t + 0.09);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.14);
    } catch (_) {}
  }

  count(isGo = false) {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = isGo ? 'sawtooth' : 'square';
      if (isGo) {
        o.frequency.setValueAtTime(660, t);
        o.frequency.exponentialRampToValueAtTime(990, t + 0.22);
        g.gain.setValueAtTime(0.14, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.38);
      } else {
        o.frequency.setValueAtTime(440, t);
        g.gain.setValueAtTime(0.1, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        o.connect(g).connect(ctx.destination);
        o.start(t);
        o.stop(t + 0.17);
      }
    } catch (_) {}
  }

  tap(turbo = false) {
    const ctx = this._ready();
    if (!ctx) return;
    const now = performance.now();
    if (now - this._lastTapAt < 45) return;
    this._lastTapAt = now;

    try {
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = turbo ? 'sawtooth' : 'triangle';
      const base = turbo ? 260 + Math.random() * 90 : 155 + Math.random() * 45;
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * 1.45, t + 0.045);
      g.gain.setValueAtTime(turbo ? 0.065 : 0.04, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.06);
    } catch (_) {}
  }

  turbo() {
    const ctx = this._ready();
    if (!ctx) return;
    const now = performance.now();
    if (now - this._lastTurboAt < 650) return;
    this._lastTurboAt = now;

    try {
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(520, t);
      o.frequency.exponentialRampToValueAtTime(1180, t + 0.22);
      o.frequency.exponentialRampToValueAtTime(680, t + 0.44);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.48);
    } catch (_) {}
  }

  arrest() {
    const ctx = this._ready();
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const s = ctx.createOscillator();
      const sg = ctx.createGain();
      s.type = 'sawtooth';
      s.frequency.setValueAtTime(600, t);
      s.frequency.linearRampToValueAtTime(1150, t + 0.18);
      s.frequency.linearRampToValueAtTime(620, t + 0.36);
      s.frequency.linearRampToValueAtTime(1200, t + 0.54);
      sg.gain.setValueAtTime(0.08, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
      s.connect(sg).connect(ctx.destination);
      s.start(t);
      s.stop(t + 0.6);

      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        const st = t + 0.22 + i * 0.08;
        o.frequency.setValueAtTime(freq, st);
        g.gain.setValueAtTime(0.11, st);
        g.gain.exponentialRampToValueAtTime(0.001, st + 0.65);
        o.connect(g).connect(ctx.destination);
        o.start(st);
        o.stop(st + 0.68);
      });
    } catch (_) {}
  }
}
