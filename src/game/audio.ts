class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0,
    slideTo?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSelect() {
    this.playTone(540, 0.06, 'triangle', 0.07, 0, 620);
  }

  public playSwap() {
    this.playTone(380, 0.09, 'sine', 0.08, 0, 520);
  }

  public playInvalid() {
    this.playTone(210, 0.12, 'sawtooth', 0.05, 0, 150);
  }

  public playMatch(combo: number) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
    const base = scale[Math.min(combo - 1, scale.length - 1)];
    this.playTone(base, 0.14, 'triangle', 0.13, 0, base * 1.12);
    this.playTone(base * 1.5, 0.12, 'sine', 0.07, 0.03);
  }

  public playSpecialCreate() {
    this.playTone(659.25, 0.12, 'triangle', 0.11, 0);
    this.playTone(987.77, 0.18, 'sine', 0.11, 0.06);
  }

  public playStripeBlast() {
    this.playTone(880, 0.22, 'sawtooth', 0.08, 0, 220);
    this.playTone(440, 0.2, 'triangle', 0.1, 0.03, 180);
  }

  public playWrappedBlast() {
    this.playTone(180, 0.25, 'triangle', 0.16, 0, 55);
    this.playTone(320, 0.18, 'sine', 0.1, 0.02, 90);
  }

  public playColorBomb() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.18, 'triangle', 0.1, idx * 0.045);
    });
  }

  public playHammer() {
    this.playTone(240, 0.14, 'square', 0.09, 0, 80);
  }

  public playVictory() {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((n, i) => {
      this.playTone(n, 0.35, 'triangle', 0.12, i * 0.09);
    });
  }

  public playGameOver() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => {
      this.playTone(n, 0.28, 'sine', 0.1, i * 0.12);
    });
  }
}

export const soundEngine = new SoundEngine();
