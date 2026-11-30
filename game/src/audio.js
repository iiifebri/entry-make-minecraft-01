// All of Tumblequarry's sound is synthesised with WebAudio: no files, no network, and nothing is
// created until the first key or click, so a page load never makes noise.
export class Sfx {
  constructor() {
    this.ctx = null;
  }

  ensure() {
    if (!this.ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  tone(freq, dur, type = 'square', volume = 0.05, slide = 0, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), start + dur);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  dig() {
    this.tone(170, 0.07, 'square', 0.05, -90);
  }

  place() {
    this.tone(300, 0.08, 'triangle', 0.06, 80);
  }

  rotate() {
    this.tone(480, 0.1, 'sine', 0.05, -150);
    this.tone(720, 0.1, 'sine', 0.03, 120, 0.06);
  }

  denied() {
    this.tone(110, 0.09, 'sawtooth', 0.035, -30);
  }

  shard() {
    this.tone(660, 0.1, 'triangle', 0.06, 220);
    this.tone(990, 0.14, 'sine', 0.045, 120, 0.07);
  }

  win() {
    [523, 659, 784, 1046].forEach((freq, i) => this.tone(freq, 0.18, 'triangle', 0.055, 0, i * 0.11));
  }

  lose() {
    [320, 240, 170].forEach((freq, i) => this.tone(freq, 0.24, 'sawtooth', 0.04, -20, i * 0.13));
  }
}
