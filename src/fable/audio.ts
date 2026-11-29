/**
 * Procedural Web Audio synthesizer for the animated storybook fable.
 * Produces warm acoustic-like marimba, plucked harp, playful low bassoon swells,
 * and gentle comedic foley synchronized to the animation timeline.
 */

interface TimedCue {
  id: string;
  time: number;
  play: (ctx: AudioContext, dest: AudioNode, at: number) => void;
}

export class FableAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private mediaDest: MediaStreamAudioDestinationNode | null = null;
  private muted = false;
  private lastBeatIndex = -1;
  private firedCues = new Set<string>();
  private cues: TimedCue[];

  constructor() {
    this.cues = this.buildCues();
  }

  public init(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getStreamForRecording(): MediaStream | null {
    this.init();
    if (!this.ctx || !this.masterGain) return null;
    if (!this.mediaDest) {
      this.mediaDest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.mediaDest);
    }
    return this.mediaDest.stream;
  }

  public resetAt(timeSec: number): void {
    this.lastBeatIndex = Math.floor(timeSec * 2) - 1;
    this.firedCues.clear();
    for (const cue of this.cues) {
      if (cue.time < timeSec - 0.15) {
        this.firedCues.add(cue.id);
      }
    }
  }

  public tick(timeSec: number, isPlaying: boolean): void {
    if (!isPlaying || !this.ctx || !this.masterGain) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;

    // Gentle 8th-note storybook score (120 bpm => 2 beats per second)
    const beatIndex = Math.floor(timeSec * 2);
    if (beatIndex > this.lastBeatIndex && beatIndex >= 0) {
      this.lastBeatIndex = beatIndex;
      this.playScoreBeat(beatIndex, timeSec, now);
    }

    // Narrative foley & expressive character cues
    for (const cue of this.cues) {
      if (!this.firedCues.has(cue.id) && timeSec >= cue.time && timeSec < cue.time + 0.45) {
        this.firedCues.add(cue.id);
        cue.play(this.ctx, this.masterGain, now);
      }
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    at: number,
    attack = 0.012,
    slideToFreq?: number,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, at + duration);
    }

    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(gainPeak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(at);
    osc.stop(at + duration + 0.03);
  }

  private playScoreBeat(beat: number, timeSec: number, at: number): void {
    // F major pentatonic & warm pastoral chords: F4=349.23, G4=392, A4=440, C5=523.25, D5=587.33, F5=698.46
    const foxMelody = [349.23, 440.0, 523.25, 440.0, 587.33, 523.25, 440.0, 392.0];
    const tiptoeMelody = [523.25, 587.33, 698.46, 587.33, 523.25, 659.25, 587.33, 440.0];
    const wolfBass = [174.61, 0, 196.0, 0, 146.83, 0, 130.81, 0];

    if (timeSec < 6.0) {
      // Gentle woodland marimba stroll
      const note = foxMelody[beat % foxMelody.length];
      this.playTone(note, 0.36, 'triangle', 0.14, at, 0.01);
      if (beat % 4 === 0) {
        this.playTone(174.61, 0.85, 'sine', 0.12, at, 0.03);
      }
    } else if (timeSec >= 6.0 && timeSec < 10.5) {
      // Wolf's boastful swagger bassoon-like rhythm
      const bass = wolfBass[beat % wolfBass.length];
      if (bass > 0) {
        this.playTone(bass, 0.34, 'sawtooth', 0.06, at, 0.02);
        this.playTone(bass * 0.5, 0.38, 'sine', 0.14, at, 0.02);
      }
    } else if (timeSec >= 10.5 && timeSec < 18.5) {
      // Calm curious harp pluck
      const note = foxMelody[(beat + 2) % foxMelody.length];
      if (beat % 2 === 0) {
        this.playTone(note, 0.45, 'sine', 0.12, at, 0.015);
      }
    } else if (timeSec >= 18.5 && timeSec < 23.0) {
      // Heavy comedic strain pulses
      if (beat % 2 === 0) {
        this.playTone(130.81, 0.25, 'triangle', 0.16, at, 0.015, 110);
      }
    } else if (timeSec >= 23.0 && timeSec < 29.0) {
      // Light playful tiptoe pizzicato while fox takes the side trail
      const note = tiptoeMelody[beat % tiptoeMelody.length];
      this.playTone(note, 0.18, 'sine', 0.14, at, 0.008);
      if (beat % 3 === 0) {
        this.playTone(123.47, 0.22, 'triangle', 0.09, at, 0.015, 108);
      }
    } else if (timeSec >= 36.5 && timeSec < 43.0) {
      // Warm resolving storybook chord progression on the moral
      if (beat % 4 === 0) {
        const chord = beat % 8 === 0 ? [261.63, 349.23, 440.0, 523.25] : [293.66, 392.0, 440.0, 587.33];
        chord.forEach((f, idx) => {
          this.playTone(f, 1.4, 'sine', 0.08, at + idx * 0.06, 0.03);
        });
      }
    }
  }

  private buildCues(): TimedCue[] {
    return [
      {
        id: 'wolf-land',
        time: 5.8,
        play: (_ctx, _dest, at) => {
          this.playTone(110, 0.24, 'sine', 0.28, at, 0.005, 52);
        },
      },
      {
        id: 'wolf-flex',
        time: 7.8,
        play: (_ctx, _dest, at) => {
          this.playTone(196, 0.14, 'triangle', 0.14, at, 0.01, 294);
          this.playTone(261.63, 0.18, 'triangle', 0.12, at + 0.14, 0.01, 349.23);
        },
      },
      {
        id: 'fox-idea',
        time: 14.4,
        play: (_ctx, _dest, at) => {
          this.playTone(698.46, 0.28, 'sine', 0.16, at, 0.008);
          this.playTone(880.0, 0.36, 'sine', 0.16, at + 0.09, 0.008);
          this.playTone(1046.5, 0.55, 'sine', 0.14, at + 0.18, 0.008);
        },
      },
      {
        id: 'wolf-greedy-eyes',
        time: 16.5,
        play: (_ctx, _dest, at) => {
          this.playTone(523.25, 0.15, 'triangle', 0.13, at, 0.01, 783.99);
          this.playTone(659.25, 0.2, 'triangle', 0.13, at + 0.12, 0.01, 987.77);
        },
      },
      {
        id: 'berry-pluck-1',
        time: 26.8,
        play: (_ctx, _dest, at) => {
          this.playTone(783.99, 0.22, 'sine', 0.14, at, 0.006, 987.77);
        },
      },
      {
        id: 'berry-pluck-2',
        time: 27.3,
        play: (_ctx, _dest, at) => {
          this.playTone(880.0, 0.22, 'sine', 0.14, at, 0.006, 1046.5);
        },
      },
      {
        id: 'boulder-heave',
        time: 29.8,
        play: (_ctx, _dest, at) => {
          this.playTone(130.81, 0.35, 'triangle', 0.22, at, 0.01, 78);
        },
      },
      {
        id: 'wolf-jaw-drop',
        time: 31.6,
        play: (_ctx, _dest, at) => {
          // Gentle comical downward slide whistle
          this.playTone(740, 0.45, 'sine', 0.16, at, 0.015, 220);
        },
      },
      {
        id: 'fox-toss-berry',
        time: 33.9,
        play: (_ctx, _dest, at) => {
          this.playTone(440, 0.28, 'sine', 0.14, at, 0.01, 784);
          this.playTone(698.46, 0.25, 'sine', 0.13, at + 0.45, 0.01);
        },
      },
      {
        id: 'moral-chime',
        time: 37.2,
        play: (_ctx, _dest, at) => {
          const harp = [349.23, 440.0, 523.25, 659.25, 698.46];
          harp.forEach((f, idx) => {
            this.playTone(f, 1.5, 'sine', 0.1, at + idx * 0.09, 0.02);
          });
        },
      },
    ];
  }
}
