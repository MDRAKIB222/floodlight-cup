// Synthesized sound only — no audio files. Whistle, kicks, tackles and a
// crowd bed whose volume follows the crowd meter, so noise you can hear
// is the extra man you earned.

export class Sound {
  constructor() {
    this.ctx = null;
    this.crowdGain = null;
    this.muted = false;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    // Crowd bed: filtered noise, gain driven by the crowd meter.
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; data[i] = last * 3.2; }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = 700; filter.Q.value = 0.45;
    this.crowdGain = this.ctx.createGain();
    this.crowdGain.gain.value = 0.0;
    src.connect(filter).connect(this.crowdGain).connect(this.ctx.destination);
    src.start();
  }

  setCrowd(level01) {
    if (!this.ctx || !this.crowdGain) return;
    const target = this.muted ? 0 : 0.015 + level01 * level01 * 0.16;
    this.crowdGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  kick(power = 0.5) { this.tone(120 + power * 60, 0.09, 'sine', 0.10 + power * 0.14, 55); }
  tackle() { this.tone(90, 0.12, 'triangle', 0.14, 48); }
  post() { this.tone(1180, 0.5, 'triangle', 0.10, 900); }
  whistle(blasts = 1) {
    for (let i = 0; i < blasts; i++) {
      setTimeout(() => this.tone(2350, blasts > 1 && i === blasts - 1 ? 0.55 : 0.18, 'square', 0.045, 2250), i * 260);
    }
  }
  goalRoar() {
    if (!this.ctx || this.muted) return;
    this.setCrowd(1);
    [392, 494, 587, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.5, 'triangle', 0.10), i * 110));
  }
  uiClick() { this.tone(660, 0.06, 'triangle', 0.06); }
}
