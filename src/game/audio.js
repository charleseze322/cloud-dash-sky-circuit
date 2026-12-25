export class AudioFX {
  constructor() {
    this.context = null;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === "suspended") this.context.resume().catch(() => {});
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    try {
      this.context = new AudioContextClass();
      if (this.context.state === "suspended") this.context.resume().catch(() => {});
    } catch {
      this.context = null;
    }
  }

  tone(startFrequency, endFrequency, duration, waveform, volume, delay = 0) {
    const context = this.context;
    if (!context || context.state !== "running") return;

    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(startFrequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.015);
  }

  playRing(multiplier) {
    const pitch = 560 * 1.12 ** Math.max(0, Math.min(7, multiplier - 1));
    this.tone(pitch, pitch * 1.42, 0.24, "sine", 0.075);
    this.tone(pitch * 1.5, pitch * 1.8, 0.2, "triangle", 0.035, 0.035);
  }

  playWhoosh(kind) {
    const pitch = kind === "hop" ? 330 : 270;
    this.tone(pitch, 125, kind === "hop" ? 0.18 : 0.14, "triangle", 0.035);
  }

  playSpeedUp() {
    this.tone(390, 880, 0.38, "sine", 0.065);
  }

  playZoneChange(zoneNumber) {
    const root = 440 + Math.max(0, zoneNumber - 2) * 55;
    this.tone(root, root * 1.08, 0.52, "sine", 0.045);
    this.tone(root * 1.25, root * 1.38, 0.48, "triangle", 0.032, 0.045);
    this.tone(root * 1.5, root * 1.62, 0.44, "sine", 0.028, 0.09);
  }

  playCrash() {
    const context = this.context;
    if (!context || context.state !== "running") return;

    const duration = 0.09;
    const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length);
    }

    const noise = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const noiseGain = context.createGain();
    noise.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.value = 1500;
    noiseGain.gain.setValueAtTime(0.09, context.currentTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(context.destination);
    noise.start();
    noise.stop(context.currentTime + duration);

    this.tone(135, 48, 0.17, "triangle", 0.16);
  }

  dispose() {
    if (!this.context || this.context.state === "closed") return;
    this.context.close().catch(() => {});
    this.context = null;
  }
}