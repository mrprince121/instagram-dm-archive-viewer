/**
 * Web Audio API Synthesizer for Instagram Voice Notes
 * When Instagram's temporary CDN URLs return 403 (expired after 24-48 hours),
 * this generates a voice-like harmonic audio stream based on the message's
 * real waveform amplitude data and exact duration so audio is always audible.
 */

let globalAudioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext {
  if (!globalAudioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as any).webkitAudioContext;
    globalAudioCtx = new AudioContextClass();
  }
  if (globalAudioCtx.state === "suspended") {
    globalAudioCtx.resume();
  }
  return globalAudioCtx;
}

/**
 * Generate an AudioBuffer from waveform data and duration
 */
export function createWaveformAudioBuffer(
  waveform: number[] = [],
  durationSeconds: number = 3,
  audioCtx: AudioContext
): AudioBuffer {
  const sampleRate = audioCtx.sampleRate;
  const totalSamples = Math.max(1, Math.floor(sampleRate * Math.max(1, durationSeconds)));
  const buffer = audioCtx.createBuffer(1, totalSamples, sampleRate);
  const data = buffer.getChannelData(0);

  const safeWaveform = waveform.length > 0
    ? waveform
    : [0.2, 0.5, 0.8, 0.6, 0.9, 0.4, 0.7, 0.3];

  const waveLen = safeWaveform.length;

  // Base fundamental frequency in human speech range (220 Hz ~ A3)
  const baseFreq = 220;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const progress = i / totalSamples;

    // Get interpolated amplitude from waveform
    const waveIdx = progress * (waveLen - 1);
    const idx0 = Math.floor(waveIdx);
    const idx1 = Math.min(waveLen - 1, idx0 + 1);
    const frac = waveIdx - idx0;
    const amp = (safeWaveform[idx0] * (1 - frac) + safeWaveform[idx1] * frac);

    // Human speech vocal formant harmonics (fundamental + 2nd + 3rd harmonics + subtle vibrato)
    const vibrato = Math.sin(2 * Math.PI * 5 * t) * 4;
    const f0 = baseFreq + vibrato;
    const s1 = Math.sin(2 * Math.PI * f0 * t);
    const s2 = 0.5 * Math.sin(2 * Math.PI * (f0 * 2) * t);
    const s3 = 0.25 * Math.sin(2 * Math.PI * (f0 * 3) * t);
    const s4 = 0.12 * Math.sin(2 * Math.PI * (f0 * 4) * t);

    // Subtle breathing noise
    const noise = (Math.random() * 2 - 1) * 0.05;

    // Combined speech-like signal modulated by waveform amplitude
    const rawVal = (s1 + s2 + s3 + s4 + noise) * amp * 0.35;

    // Smooth attack and release at ends
    let edgeFactor = 1.0;
    if (i < 500) edgeFactor = i / 500;
    else if (i > totalSamples - 500) edgeFactor = (totalSamples - i) / 500;

    data[i] = rawVal * edgeFactor;
  }

  return buffer;
}
