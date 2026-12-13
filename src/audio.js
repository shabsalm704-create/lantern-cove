// Every sound in Lantern Cove, synthesized with Web Audio (no sound files): lake ambience,
// a gentle pentatonic music loop, the line's creak under tension, and one-shot effects.
// Nothing plays until the first click or key (browsers require a gesture); M toggles mute.

let ac = null;
let master = null;
let sfxBus = null;
let musicBus = null;
let ambienceBus = null;
let noiseBuffer = null;
let muted = false;
let phase = 'dawn';
let tensionVoice = null;
let musicTimer = 0;

function bus(volume, destination) {
  const node = ac.createGain();
  node.gain.value = volume;
  node.connect(destination);
  return node;
}

function makeNoise() {
  const length = ac.sampleRate * 2;
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** A shaped tone: frequency (optionally gliding), waveform, start, duration, volume. */
function tone(freq, type, when, duration, volume, destination = sfxBus, glideTo = 0, attack = 0.005) {
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, when + duration);
  amp.gain.setValueAtTime(0.0001, when);
  amp.gain.exponentialRampToValueAtTime(volume, when + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(amp);
  amp.connect(destination);
  osc.start(when);
  osc.stop(when + duration + 0.05);
}

/** A filtered noise burst, the base of splashes, whooshes and clicks. */
function noise(when, duration, volume, filterType, freq, freqTo = 0, q = 0.8, destination = sfxBus) {
  const source = ac.createBufferSource();
  source.buffer = noiseBuffer;
  const filter = ac.createBiquadFilter();
  filter.type = filterType;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, when);
  if (freqTo) filter.frequency.exponentialRampToValueAtTime(freqTo, when + duration);
  const amp = ac.createGain();
  amp.gain.setValueAtTime(0.0001, when);
  amp.gain.exponentialRampToValueAtTime(volume, when + Math.min(0.02, duration / 4));
  amp.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  source.connect(filter);
  filter.connect(amp);
  amp.connect(destination);
  source.start(when, Math.random() * 1.5);
  source.stop(when + duration + 0.05);
}

function startAmbience() {
  // Soft water: looping noise, low-passed, its level swelling slowly like small waves.
  const source = ac.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const low = ac.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 380;
  const swell = ac.createGain();
  swell.gain.value = 0.18;
  const lfo = ac.createOscillator();
  lfo.frequency.value = 0.13;
  const depth = ac.createGain();
  depth.gain.value = 0.08;
  lfo.connect(depth);
  depth.connect(swell.gain);
  source.connect(low);
  low.connect(swell);
  swell.connect(ambienceBus);
  source.start();
  lfo.start();
  // The line under strain: a low sawtooth through a narrow band, silent until a fight.
  const creak = ac.createOscillator();
  creak.type = 'sawtooth';
  creak.frequency.value = 80;
  const band = ac.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 6;
  band.frequency.value = 600;
  const level = ac.createGain();
  level.gain.value = 0;
  creak.connect(band);
  band.connect(level);
  level.connect(sfxBus);
  creak.start();
  tensionVoice = { creak, band, level };
}

const SCALES = {
  dawn: [0, 2, 4, 7, 9],
  day: [0, 2, 4, 7, 9],
  dusk: [0, 3, 5, 7, 10],
  night: [0, 3, 5, 7, 10],
};
const ROOTS = { dawn: 62, day: 64, dusk: 60, night: 57 };
const PROGRESSION = [0, 3, 1, 4];
let beat = 0;
let nextBeatTime = 0;
let melodyStep = 2;

function midi(note) {
  return 440 * 2 ** ((note - 69) / 12);
}

function scheduleMusic() {
  if (!ac) return;
  const beatLength = 60 / 74 / 2; // eighth notes at 74 bpm
  while (nextBeatTime < ac.currentTime + 0.3) {
    const when = nextBeatTime;
    const scale = SCALES[phase];
    const root = ROOTS[phase];
    const bar = Math.floor(beat / 8) % PROGRESSION.length;
    const chord = scale[PROGRESSION[bar]];
    if (beat % 8 === 0) {
      tone(midi(root - 24 + chord), 'sine', when, beatLength * 7, 0.22, musicBus, 0, 0.04);
      tone(midi(root - 12 + chord), 'triangle', when, beatLength * 8, 0.05, musicBus, 0, 0.6);
      tone(midi(root - 12 + chord + 7), 'sine', when, beatLength * 8, 0.04, musicBus, 0, 0.8);
    }
    if (beat % 8 === 4) tone(midi(root - 24 + chord + 7), 'sine', when, beatLength * 3, 0.12, musicBus, 0, 0.03);
    // A wandering pluck melody over the scale, resting often so it never nags.
    if (Math.random() < (phase === 'night' ? 0.38 : 0.52)) {
      melodyStep = Math.max(0, Math.min(9, melodyStep + Math.floor(Math.random() * 5) - 2));
      const octave = Math.floor(melodyStep / 5);
      const note = root + scale[melodyStep % 5] + octave * 12;
      tone(midi(note), 'triangle', when, beatLength * 2.6, 0.075, musicBus);
      tone(midi(note + 12), 'sine', when, beatLength * 1.2, 0.02, musicBus);
    }
    beat += 1;
    nextBeatTime += beatLength;
  }
}

/** Start sound on the first gesture (later calls just resume it). */
export function startAudio() {
  if (ac) {
    if (ac.state === 'suspended') ac.resume();
    return;
  }
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  ac = new Context();
  master = ac.createGain();
  master.gain.value = muted ? 0 : 0.85;
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.ratio.value = 6;
  master.connect(limiter);
  limiter.connect(ac.destination);
  sfxBus = bus(0.9, master);
  ambienceBus = bus(0.6, master);
  const echo = ac.createDelay();
  echo.delayTime.value = 0.42;
  const feedback = bus(0.33, echo);
  echo.connect(feedback);
  echo.connect(master);
  musicBus = bus(0.5, master);
  musicBus.connect(echo);
  noiseBuffer = makeNoise();
  startAmbience();
  nextBeatTime = ac.currentTime + 0.2;
  musicTimer = window.setInterval(scheduleMusic, 120);
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.85, ac.currentTime, 0.05);
  return muted;
}

/** The music and ambience follow the time of day. */
export function setAudioPhase(next) {
  phase = next;
}

/** The creak of the line, louder and higher as tension climbs; silent when not fighting. */
export function setLineTension(tension, fighting) {
  if (!tensionVoice) return;
  const t = ac.currentTime;
  const level = fighting ? 0.012 + tension * tension * 0.09 : 0;
  tensionVoice.level.gain.setTargetAtTime(level, t, 0.05);
  tensionVoice.creak.frequency.setTargetAtTime(60 + tension * 150, t, 0.08);
  tensionVoice.band.frequency.setTargetAtTime(400 + tension * 1500, t, 0.08);
}

function now() {
  return ac.currentTime + 0.005;
}

export const sfx = {
  click() {
    if (!ac) return;
    tone(1200, 'triangle', now(), 0.06, 0.06);
  },
  cast(power) {
    if (!ac) return;
    noise(now(), 0.35 + power * 0.2, 0.25, 'bandpass', 2600, 500, 1.2);
    tone(500, 'sine', now(), 0.25, 0.03, sfxBus, 260);
  },
  plop() {
    if (!ac) return;
    const t = now();
    tone(700, 'sine', t, 0.14, 0.22, sfxBus, 160);
    noise(t, 0.25, 0.12, 'lowpass', 1400, 300);
  },
  nibble() {
    if (!ac) return;
    tone(980, 'sine', now(), 0.05, 0.06, sfxBus, 600);
  },
  bite() {
    if (!ac) return;
    const t = now();
    tone(880, 'sine', t, 0.7, 0.16);
    tone(1320, 'sine', t + 0.06, 0.6, 0.1);
    noise(t, 0.3, 0.2, 'lowpass', 1800, 300);
    tone(320, 'sine', t, 0.18, 0.2, sfxBus, 90);
  },
  hooked() {
    if (!ac) return;
    const t = now();
    tone(140, 'sine', t, 0.25, 0.35, sfxBus, 60);
    tone(440, 'triangle', t + 0.05, 0.2, 0.08, sfxBus, 660);
  },
  reelTick() {
    if (!ac) return;
    noise(now(), 0.02, 0.09, 'highpass', 3200);
  },
  snap() {
    if (!ac) return;
    const t = now();
    noise(t, 0.12, 0.4, 'highpass', 2500);
    tone(1900, 'square', t, 0.22, 0.08, sfxBus, 180);
    tone(90, 'sine', t + 0.02, 0.3, 0.2, sfxBus, 40);
  },
  splash(size) {
    if (!ac) return;
    const t = now();
    noise(t, 0.35 + size * 0.5, 0.18 + size * 0.22, 'lowpass', 2200, 300);
    noise(t + 0.05, 0.25 + size * 0.3, 0.08 + size * 0.1, 'bandpass', 900, 400, 0.6);
    if (size > 0.5) tone(120, 'sine', t, 0.3, 0.25 * size, sfxBus, 50);
  },
  escape() {
    if (!ac) return;
    const t = now();
    tone(523, 'triangle', t, 0.25, 0.08);
    tone(392, 'triangle', t + 0.18, 0.4, 0.08);
  },
  coin(count) {
    if (!ac) return;
    const t = now();
    for (let i = 0; i < Math.min(5, count); i += 1) {
      tone(1568 + (i % 2) * 520, 'triangle', t + i * 0.07, 0.25, 0.07);
    }
  },
  fanfare(rarity) {
    if (!ac) return;
    const t = now();
    const notes = [0, 4, 7, 12, 16, 19, 24].slice(0, 3 + rarity);
    notes.forEach((step, i) => {
      tone(midi(67 + step), 'triangle', t + i * 0.09, 0.5 + i * 0.05, 0.1);
      tone(midi(55 + step), 'sine', t + i * 0.09, 0.6, 0.05);
    });
    tone(midi(43), 'sine', t, 1.4, 0.16, sfxBus, 0, 0.05);
  },
  row() {
    if (!ac) return;
    const t = now();
    noise(t, 0.5, 0.14, 'lowpass', 900, 250);
    noise(t + 0.7, 0.5, 0.14, 'lowpass', 900, 250);
  },
  dayEnd() {
    if (!ac) return;
    const t = now();
    [57, 64, 69, 72].forEach((n, i) => tone(midi(n), 'sine', t + i * 0.15, 2.2, 0.07, sfxBus, 0, 0.1));
  },
  win() {
    if (!ac) return;
    const t = now();
    [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => {
      tone(midi(n), 'triangle', t + i * 0.12, 0.9, 0.1);
      tone(midi(n - 12), 'sine', t + i * 0.12, 1.2, 0.05);
    });
  },
  lose() {
    if (!ac) return;
    const t = now();
    [64, 60, 57, 52].forEach((n, i) => tone(midi(n), 'sine', t + i * 0.3, 1.2, 0.08));
  },
};

export function stopAudio() {
  if (musicTimer) window.clearInterval(musicTimer);
}
