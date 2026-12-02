class FizzAudioEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  /** Subtle carbonated slosh swish during the shake animation */
  public playShakeSwish(durationSec = 1.15): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const sampleCount = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < sampleCount; i++) {
      const t = i / ctx.sampleRate;
      const pulse = 0.45 + 0.55 * Math.abs(Math.sin(t * Math.PI * 7.5));
      data[i] = (Math.random() * 2 - 1) * pulse;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(750, now);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.12);
    gain.gain.setValueAtTime(0.1, now + durationSec - 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + durationSec);
  }

  /** Crisp cap pop + pressurized CO2 fizz burst */
  public playCapPopAndFizz(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Snappy hollow plastic "POP!"
    const popOsc = ctx.createOscillator();
    const popGain = ctx.createGain();
    popOsc.type = 'sine';
    popOsc.frequency.setValueAtTime(420, now);
    popOsc.frequency.exponentialRampToValueAtTime(115, now + 0.085);

    popGain.gain.setValueAtTime(0.32, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    popOsc.connect(popGain);
    popGain.connect(ctx.destination);
    popOsc.start(now);
    popOsc.stop(now + 0.1);

    // 2. Pressurized "PSSSHT" + sparkling fizz tail
    const fizzDur = 1.65;
    const sampleCount = Math.floor(ctx.sampleRate * fizzDur);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < sampleCount; i++) {
      const t = i / ctx.sampleRate;
      const hiss = Math.random() * 2 - 1;
      // Extra micro-crackle pops in the fizz tail
      const crackle = Math.random() > 0.985 ? (Math.random() * 2 - 1) * 2.2 : 0;
      const env = Math.exp(-t * 2.3);
      data[i] = (hiss * 0.65 + crackle * 0.35) * env;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2200, now);
    hp.frequency.exponentialRampToValueAtTime(3800, now + 0.4);

    const fizzGain = ctx.createGain();
    fizzGain.gain.setValueAtTime(0.001, now);
    fizzGain.gain.linearRampToValueAtTime(0.28, now + 0.025);
    fizzGain.gain.exponentialRampToValueAtTime(0.001, now + fizzDur);

    noiseSrc.connect(hp);
    hp.connect(fizzGain);
    fizzGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + fizzDur);
  }
}

export const fizzAudio = new FizzAudioEngine();
