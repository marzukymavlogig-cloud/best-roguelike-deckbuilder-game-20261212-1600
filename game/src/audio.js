// Synthesised sound for Ashes of the Ninth Bell — no audio files. Card
// whooshes, sword hits, block clangs, potion glugs, coins, and the game's
// signature: struck bells built from inharmonic partials (the real recipe
// for bell tone), from a handbell's ping to the Ninth Bell's deep toll.
// A quiet tower drone (two detuned sines + slow filter) runs underneath.
// Everything is created lazily on the first user gesture; M mutes.

let ctx = null;
let master = null;
let muted = false;
let droneStarted = false;

// ensureAudio: create the context on first interaction (autoplay policy).
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startDrone();
  return ctx;
}

// setMuted / isMuted: the M key and HUD button.
export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() {
  return muted;
}

// startDrone: the tower hums — low sines through a slowly breathing filter.
function startDrone() {
  if (droneStarted || !ctx) return;
  droneStarted = true;
  const gain = ctx.createGain();
  gain.gain.value = 0.035;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 220;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 90;
  lfo.connect(lfoGain).connect(filter.frequency);
  for (const freq of [55, 55.7, 110.4]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.connect(filter);
    osc.start();
  }
  filter.connect(gain).connect(master);
  lfo.start();
}

// tone: one oscillator note with an exponential decay envelope.
function tone(freq, { type = 'sine', dur = 0.2, vol = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

// noise: filtered white noise burst (whooshes, thuds, shatters).
function noise({ dur = 0.15, vol = 0.2, freq = 1200, q = 0.8, type = 'bandpass', delay = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

// bell: struck-bell tone from inharmonic partials [0.5, 1, 1.19, 1.5, 2,
// 2.74] with fast-decaying high partials — the game's signature sound.
export function bell(baseFreq = 660, vol = 0.22, dur = 1.6) {
  if (!ctx) return;
  const partials = [[0.5, 0.6], [1, 1], [1.19, 0.5], [1.5, 0.35], [2, 0.45], [2.74, 0.2], [3.36, 0.12]];
  for (const [ratio, amp] of partials) {
    tone(baseFreq * ratio, { dur: dur / (0.6 + ratio * 0.55), vol: vol * amp });
  }
  noise({ dur: 0.03, vol: vol * 0.5, freq: 3200, type: 'highpass' });
}

// sfx: the named sound palette the UI triggers.
export const sfx = {
  cardPlay: () => noise({ dur: 0.12, vol: 0.12, freq: 1800, q: 1.4 }),
  cardDraw: () => noise({ dur: 0.07, vol: 0.06, freq: 2400, q: 1.2 }),
  hit: () => { noise({ dur: 0.14, vol: 0.25, freq: 500, type: 'lowpass' }); tone(120, { type: 'triangle', dur: 0.16, vol: 0.22, slideTo: 60 }); },
  bigHit: () => { noise({ dur: 0.25, vol: 0.32, freq: 380, type: 'lowpass' }); tone(90, { type: 'triangle', dur: 0.3, vol: 0.3, slideTo: 45 }); bell(196, 0.12, 1.2); },
  block: () => { tone(880, { type: 'square', dur: 0.08, vol: 0.05 }); tone(1318, { dur: 0.14, vol: 0.08 }); },
  hurt: () => tone(220, { type: 'sawtooth', dur: 0.2, vol: 0.12, slideTo: 110 }),
  die: () => { tone(330, { type: 'triangle', dur: 0.5, vol: 0.16, slideTo: 55 }); noise({ dur: 0.4, vol: 0.14, freq: 700, type: 'lowpass' }); },
  heal: () => { tone(523, { dur: 0.3, vol: 0.1 }); tone(784, { dur: 0.4, vol: 0.1, delay: 0.09 }); },
  coin: () => { tone(1568, { dur: 0.09, vol: 0.1 }); tone(2093, { dur: 0.16, vol: 0.1, delay: 0.06 }); },
  potion: () => tone(400, { dur: 0.3, vol: 0.12, slideTo: 900 }),
  power: () => bell(523, 0.16, 1.4),
  select: () => tone(1046, { dur: 0.07, vol: 0.06 }),
  endTurn: () => bell(392, 0.1, 0.9),
  enemyTurn: () => bell(147, 0.14, 1.4),
  victory: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => bell(f, 0.16, 1.8), i * 150)); },
  defeat: () => { bell(98, 0.3, 3.2); setTimeout(() => bell(73, 0.26, 3.6), 500); },
  bossToll: () => bell(65, 0.34, 4),
  mapStep: () => noise({ dur: 0.09, vol: 0.08, freq: 900, type: 'lowpass' }),
  reward: () => { bell(784, 0.14, 1.2); setTimeout(() => bell(1175, 0.12, 1.4), 120); },
  curse: () => tone(185, { type: 'sawtooth', dur: 0.45, vol: 0.1, slideTo: 92 }),
};
