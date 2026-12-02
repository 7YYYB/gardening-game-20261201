/**
 * Procedural offline WebAudio sound effects for soil, water, harvest chimes, and day transitions.
 */

export class CourtyardAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          this.ctx = null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, duration, type = 'sine', gainPeak = 0.08, delay = 0, endFreq = freq) {
    const ctx = this.unlock();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playPlant() {
    this.playTone(170, 0.08, 'triangle', 0.08, 0, 115);
    this.playTone(330, 0.07, 'sine', 0.05, 0.04, 420);
  }

  playWater() {
    this.playTone(520, 0.09, 'sine', 0.05, 0, 740);
    this.playTone(680, 0.1, 'sine', 0.045, 0.05, 920);
    this.playTone(610, 0.12, 'triangle', 0.03, 0.1, 460);
  }

  playCompost() {
    this.playTone(145, 0.11, 'triangle', 0.07, 0, 95);
    this.playTone(260, 0.1, 'sine', 0.045, 0.05, 340);
  }

  playHarvest() {
    this.playTone(523.25, 0.12, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.08, 0.06);
    this.playTone(783.99, 0.2, 'sine', 0.09, 0.12);
  }

  playCoin() {
    this.playTone(880, 0.08, 'sine', 0.07, 0);
    this.playTone(1174.66, 0.16, 'sine', 0.07, 0.055);
  }

  playRefill() {
    this.playTone(392, 0.12, 'sine', 0.06, 0, 523.25);
    this.playTone(523.25, 0.14, 'sine', 0.06, 0.08, 659.25);
  }

  playEndDay() {
    this.playTone(392.0, 0.35, 'triangle', 0.065, 0);
    this.playTone(493.88, 0.35, 'triangle', 0.055, 0.07);
    this.playTone(587.33, 0.45, 'sine', 0.065, 0.14);
  }
}
