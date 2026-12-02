// Sunnypatch Garden — sound.
// Every effect is synthesised with WebAudio: no audio files, no network.
// The context is created on the first player gesture, as browsers require.

export class GardenAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.startMusic();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.ctx) void this.ctx.resume();
  }

  tone(freq, dur, type, gain, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, gain, when = 0, lowpass = 1200) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start(t0);
  }

  plant() {
    this.tone(520, 0.12, 'triangle', 0.16);
    this.tone(780, 0.14, 'triangle', 0.12, 0.06);
  }

  water() {
    this.noise(0.28, 0.14, 0, 900);
    this.tone(660, 0.2, 'sine', 0.06, 0.02, 330);
  }

  harvest() {
    this.tone(523, 0.1, 'triangle', 0.16);
    this.tone(659, 0.1, 'triangle', 0.16, 0.07);
    this.tone(784, 0.16, 'triangle', 0.16, 0.14);
  }

  coin() {
    this.tone(988, 0.09, 'sine', 0.14);
    this.tone(1319, 0.18, 'sine', 0.12, 0.07);
  }

  error() {
    this.tone(160, 0.16, 'square', 0.07, 0, 110);
  }

  pop() {
    this.noise(0.1, 0.12, 0, 700);
    this.tone(300, 0.1, 'triangle', 0.1, 0, 520);
  }

  shoo() {
    this.tone(900, 0.09, 'sine', 0.1, 0, 1400);
    this.tone(1200, 0.09, 'sine', 0.08, 0.08, 1600);
  }

  chime() {
    this.tone(392, 0.25, 'sine', 0.1);
    this.tone(523, 0.3, 'sine', 0.1, 0.12);
    this.tone(659, 0.35, 'sine', 0.08, 0.24);
  }

  refill() {
    this.noise(0.3, 0.1, 0, 1400);
    this.tone(440, 0.12, 'sine', 0.08, 0.18, 660);
  }

  win() {
    const notes = [523, 659, 784, 1047, 784, 1047];
    notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.15, i * 0.13));
  }

  lose() {
    const notes = [392, 330, 262];
    notes.forEach((f, i) => this.tone(f, 0.3, 'sine', 0.1, i * 0.18));
  }

  // A soft pentatonic pluck that wanders on its own, quiet enough to sit
  // under the effects. It only runs while the game is being played.
  startMusic() {
    if (this.musicTimer !== null) return;
    const scale = [262, 294, 330, 392, 440, 523, 587];
    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.ctx || document.hidden) return;
      const step = this.musicStep++;
      const note = scale[(step * 3 + 1) % scale.length];
      this.tone(note, 0.5, 'sine', 0.035);
      if (step % 4 === 2) this.tone(scale[(step + 2) % scale.length] / 2, 0.8, 'sine', 0.025);
    }, 900);
  }

  // The season is over: stop the wandering pluck instead of letting the
  // interval run on behind the end card.
  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
