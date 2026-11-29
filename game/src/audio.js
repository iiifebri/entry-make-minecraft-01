// All the sound the game makes: short synthesised beeps through WebAudio, no files. The context is
// created on the first real gesture, as browsers require.

export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx !== null) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.22;
    this.master.connect(this.ctx.destination);
    return true;
  }

  tone({ from = 440, to = from, dur = 0.12, type = 'square', gain = 0.5, delay = 0 }) {
    if (this.muted || !this.ensure()) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + dur);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(gain, start + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(env);
    env.connect(this.master);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  dig() {
    this.tone({ from: 210, to: 120, dur: 0.09, type: 'triangle', gain: 0.35 });
  }

  place() {
    this.tone({ from: 300, to: 190, dur: 0.1, type: 'square', gain: 0.28 });
  }

  turn() {
    this.tone({ from: 240, to: 420, dur: 0.16, type: 'sawtooth', gain: 0.2 });
    this.tone({ from: 480, to: 620, dur: 0.18, type: 'triangle', gain: 0.14, delay: 0.05 });
  }

  jump() {
    this.tone({ from: 380, to: 540, dur: 0.08, type: 'triangle', gain: 0.16 });
  }

  shard() {
    this.tone({ from: 660, dur: 0.1, type: 'triangle', gain: 0.3 });
    this.tone({ from: 990, dur: 0.12, type: 'triangle', gain: 0.24, delay: 0.08 });
    this.tone({ from: 1320, dur: 0.16, type: 'sine', gain: 0.2, delay: 0.16 });
  }

  win() {
    [523, 659, 784, 1046].forEach((f, i) => {
      this.tone({ from: f, dur: 0.22, type: 'triangle', gain: 0.26, delay: i * 0.12 });
    });
  }

  lose() {
    this.tone({ from: 320, to: 90, dur: 0.5, type: 'sawtooth', gain: 0.3 });
    this.tone({ from: 160, to: 60, dur: 0.6, type: 'square', gain: 0.18, delay: 0.1 });
  }

  sizzle() {
    this.tone({ from: 700, to: 200, dur: 0.3, type: 'sawtooth', gain: 0.18 });
  }
}
