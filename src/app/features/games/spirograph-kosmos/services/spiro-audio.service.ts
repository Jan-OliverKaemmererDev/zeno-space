import { Injectable, inject } from '@angular/core';
import { AudioService } from '../../../../core/services/audio.service';

/**
 * Service managing harmonic audio resonance and gear feedback for Spirograph-Kosmos.
 */
@Injectable({
  providedIn: 'root',
})
export class SpiroAudioService {
  private readonly audioService = inject(AudioService);

  private audioCtx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private lastGearClickTime = 0;

  // Harmonious Pentatonic Chords & Frequencies (Hz)
  private readonly harmonicNotes = [
    261.63, // C4
    293.66, // D4
    329.63, // E4
    392.0,  // G4
    440.0,  // A4
    523.25, // C5
    587.33, // D5
    659.25, // E5
    783.99, // G5
    880.0,  // A5
    1046.5, // C6
    1174.66 // D6
  ];

  /**
   * Initializes the Web Audio context lazily on user gesture.
   */
  private initAudio(): AudioContext | null {
    if (this.audioCtx) return this.audioCtx;

    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return null;

      this.audioCtx = new AudioContextClass();
      this.sfxGain = this.audioCtx.createGain();
      this.sfxGain.gain.value = 0.28;
      this.sfxGain.connect(this.audioCtx.destination);
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  /**
   * Plays a crystalline harmonic tone when the curve completes a petal or lobe.
   * @param petalIndex Current petal index to cycle through the scale.
   */
  playPetalChime(petalIndex: number): void {
    if (this.audioService.isMuted()) return;

    const ctx = this.initAudio();
    if (!ctx || !this.sfxGain) {
      // Fallback to core AudioService playChime
      this.audioService.playChime(petalIndex % 10, 0.18);
      return;
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const freq = this.harmonicNotes[Math.abs(petalIndex) % this.harmonicNotes.length];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const noteGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Soft chime envelope: instant gentle attack, singing decay
    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

    osc.connect(noteGain);
    noteGain.connect(this.sfxGain);

    osc.onended = () => {
      try {
        osc.disconnect();
        noteGain.disconnect();
      } catch {}
    };

    osc.start(now);
    osc.stop(now + 1.25);
  }

  /**
   * Plays a delicate tactile mechanical tooth click when gears roll.
   */
  playGearToothTick(): void {
    if (this.audioService.isMuted()) return;

    const nowMs = performance.now();
    if (nowMs - this.lastGearClickTime < 60) return; // Debounce rapid clicks
    this.lastGearClickTime = nowMs;

    const ctx = this.initAudio();
    if (!ctx || !this.sfxGain) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200 + Math.random() * 400, now);
    filter.Q.setValueAtTime(4, now);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140 + Math.random() * 30, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.04, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  /**
   * Plays a triumphant cosmic harmony chord upon full pattern completion.
   */
  playCompletionCelebration(): void {
    if (this.audioService.isMuted()) return;

    // Arpeggiate 4 notes in succession
    const chordIndices = [0, 4, 7, 11];
    chordIndices.forEach((noteIdx, i) => {
      setTimeout(() => {
        this.playPetalChime(noteIdx);
      }, i * 140);
    });
  }
}

