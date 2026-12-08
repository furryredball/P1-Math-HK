import { store } from "../state/store.js";

let audioCtx = null;

function ctx() {
  if (!store.stats.soundOn) return null;
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration = 0.11, type = "sine", gainPeak = 0.14, delay = 0) {
  const c = ctx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export const sfx = {
  pickup() {
    playTone(440, 0.06, "triangle", 0.1);
  },
  drop() {
    playTone(587.33, 0.09, "triangle", 0.13);
  },
  snap10() {
    playTone(523.25, 0.14, "sine", 0.14, 0);
    playTone(659.25, 0.16, "sine", 0.14, 0.07);
    playTone(783.99, 0.22, "sine", 0.15, 0.14);
  },
  unbundle() {
    [740, 622, 523, 440].forEach((f, i) => playTone(f, 0.07, "sine", 0.1, i * 0.035));
  },
  countTick(n = 1) {
    const idx = Math.max(0, (n - 1) % PENTATONIC.length);
    playTone(PENTATONIC[idx], 0.1, "sine", 0.13);
  },
  correct() {
    playTone(523.25, 0.12, "triangle", 0.15, 0);
    playTone(659.25, 0.12, "triangle", 0.15, 0.09);
    playTone(783.99, 0.14, "triangle", 0.15, 0.18);
    playTone(1046.5, 0.28, "sine", 0.16, 0.27);
  },
  nudge() {
    playTone(210, 0.14, "sine", 0.11, 0);
    playTone(185, 0.16, "sine", 0.09, 0.08);
  }
};
