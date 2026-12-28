// Six small sounds for Beat Maker's pads, made in the browser when a visitor taps one. Nothing is loaded and nothing plays by itself.
let ctx = null, out = null;
/** Gets sound ready. A browser allows it only from a touch, a click or a key. */
export function wake() {
  const A = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!A) return null;
  if (!ctx) { ctx = new A(); const soft = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = 0.5; out.connect(soft); soft.connect(ctx.destination); } if (ctx.state !== "running") ctx.resume?.().catch?.(() => {}); return ctx;
}
/** One voice: a tone that slides from one pitch to another and fades. */
const tone = (at, from, to, long, { type = "sine", loud = 0.5, slide = long } = {}) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + slide); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + long); o.connect(g); g.connect(out); o.start(at); o.stop(at + long + 0.03); };
/** A breath of noise through a filter. */
const hiss = (at, pitch, long, { loud = 0.4, type = "bandpass", tight = 1 } = {}) => { const n = Math.ceil(ctx.sampleRate * long), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = type; f.frequency.value = pitch; f.Q.value = tight; g.gain.value = loud; s.connect(f); f.connect(g); g.connect(out); s.start(at); };
const SOUNDS = [
  (t) => { for (let i = 0; i < 3; i++) tone(t + i * 0.055, 320 + i * 130, 760 + i * 210, 0.09, { loud: 0.35 }); }, // bubbles
  (t) => { tone(t, 170, 48, 0.32, { loud: 0.95, slide: 0.12 }); hiss(t, 900, 0.03, { loud: 0.3 }); }, // clay: a low drum
  (t) => { hiss(t, 1800, 0.16, { loud: 0.8, tight: 0.7 }); tone(t, 240, 170, 0.1, { type: "triangle", loud: 0.35 }); }, // confetti: a snap
  (t) => { for (const [i, f] of [1318, 1760, 2637].entries()) tone(t + i * 0.03, f, f, 0.5, { loud: 0.16 }); }, // glimmer: a small bell
  (t) => { tone(t, 196, 185, 0.7, { type: "triangle", loud: 0.4 }); tone(t, 294, 277, 0.6, { loud: 0.22 }); }, // moon
  (t) => { for (let i = 0; i < 4; i++) tone(t + i * 0.07, i % 2 ? 620 : 980, i % 2 ? 980 : 620, 0.08, { type: "square", loud: 0.1 }); }, // UFO
];
export function play(i) { if (wake()) SOUNDS[i]?.(ctx.currentTime + 0.002); }
/** Nobody listens: the sound rests, and costs nothing until the next touch. */
export function sleep() { if (ctx?.state === "running") ctx.suspend?.().catch?.(() => {}); }
