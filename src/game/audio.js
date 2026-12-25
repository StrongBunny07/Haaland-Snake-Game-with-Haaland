class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (enabled) this.unlock();
  }

  unlock() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  playTone(freqStart, freqEnd, duration, type = "sine", gainPeak = 0.08) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  eat() {
    this.playTone(390, 740, 0.11, "triangle", 0.11);
    setTimeout(() => this.playTone(620, 980, 0.12, "sine", 0.07), 45);
  }

  turn() {
    this.playTone(210, 250, 0.035, "sine", 0.025);
  }

  whistle() {
    this.playTone(185, 92, 0.28, "sawtooth", 0.07);
    setTimeout(() => this.playTone(145, 70, 0.3, "triangle", 0.07), 110);
  }

  victory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, n * 1.02, 0.2, "triangle", 0.1), i * 110);
    });
  }
}

export const soundEngine = new SoundEngine();
