// 音。すべて波形から作る。群れが増えるほど、重なる音が増えていく
let ac, out, on = localStorage.getItem('kiranaide-sound') !== '0', next = 0, beat = 0, noiseBuf;
export const enabled = () => on;
export const setSound = v => { on = v; localStorage.setItem('kiranaide-sound', v ? '1' : '0'); if (out) out.gain.value = v ? .5 : 0; };
export function unlock() {
  if (!ac) { ac = new AudioContext(); out = ac.createGain(); out.gain.value = on ? .5 : 0; out.connect(ac.destination); noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ac.state === 'suspended') ac.resume();
}
function tone(f, t, d, type = 'square', v = .06, to = f) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d); }
function hiss(t, d, v, f = 1200, type = 'lowpass') { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .3); s.stop(t + d); }
const N = n => 440 * 2 ** ((n - 69) / 12);
const SONG = [
  { root: [48, 53, 55, 48], mel: [16, , 19, 21, , 24, , 21, 19, , 16, , 14, 16, , ,], step: .112 },
  { root: [45, 41, 43, 48], mel: [24, , 23, 19, , 21, 19, , 16, , 19, , 21, , 23, ,], step: .106 },
  { root: [38, 34, 41, 36], mel: [24, , , 19, , , 15, , 17, , , 19, , , , ,], step: .132 },
];
const ARP = [0, 7, 12, 16, 12, 7, 16, 19];
/** crowd: 群れの大きさ 0〜1。大きいほど和音と打楽器が加わる */
export function music(theme, crowd, quiet) {
  if (!ac || !on) return; if (quiet) { next = ac.currentTime + .05; return; } if (next < ac.currentTime) next = ac.currentTime + .03; const S = SONG[theme];
  while (next < ac.currentTime + .1) {
    const b = beat % 16, r = S.root[beat >> 4 & 3]; if (b % 4 === 0) tone(N(r - 12), next, .22, 'triangle', .17); tone(N(r + 12 + ARP[beat % 8] - (theme === 2 && ARP[beat % 8] === 16 ? 1 : 0)), next, .1, 'square', .017);
    const m = S.mel[b]; if (m !== undefined && (beat >> 6 & 1 || crowd > .3)) { tone(N(r % 12 + 48 + m), next, .2, 'triangle', .085); if (crowd > .5) tone(N(r % 12 + 60 + m), next, .16, 'square', .018); if (crowd > .75) tone(N(r % 12 + 55 + m), next, .16, 'square', .014); }
    if (crowd > .15 && b % 4 === 2) hiss(next, .04, .05, 7000, 'highpass'); if (crowd > .4 && b % 8 === 4) hiss(next, .12, .13, 2400); if (crowd > .6 && b % 4 === 0) tone(140, next, .1, 'sine', .2, 42); beat++; next += S.step;
  }
}
const seq = (a, d, v, type = 'square', len = 3) => a.forEach((n, i) => tone(N(n), ac.currentTime + i * d, d * len, type, v));
export const sfx = {
  jump() { tone(280, ac.currentTime, .13, 'square', .04, 640); }, land() { tone(120, ac.currentTime, .06, 'triangle', .1, 60); }, enter() { seq([72, 76], .06, .05); },
  write(k) { tone(500 + (k % 16) * 50, ac.currentTime, .03, 'square', .022); }, erase(k) { tone(900 - (k % 16) * 40, ac.currentTime, .03, 'square', .02); }, log() { hiss(ac.currentTime, .02, .05, 4000, 'highpass'); }, gap() { tone(1320, ac.currentTime, .3, 'square', .04); }, ready() { seq([84, 91], .07, .05); },
  off() { tone(700, ac.currentTime, .3, 'sawtooth', .1, 28); hiss(ac.currentTime, .08, .3, 3000); }, twin() { seq([88, 93], .06, .06); }, boot() { seq([76, 83, 88], .1, .07, 'square', 5); }, leave() { seq([72, 79, 84], .05, .05); },
  open() { seq([67, 71, 74, 79], .07, .06); }, climb() { seq([60, 62, 64, 65, 67, 69, 71, 72], .1, .045, 'triangle'); }, bite() { tone(400, ac.currentTime, .25, 'sawtooth', .09, 50); }, stomp() { tone(200, ac.currentTime, .16, 'square', .07, 900); },
  seal() { tone(90, ac.currentTime, .25, 'sine', .5, 40); hiss(ac.currentTime, .06, .3, 900); seq([79, 84], .08, .05); }, stamp() { seq([72, 76, 79, 84, 88], .07, .06); }, warn() { hiss(ac.currentTime, 1, .12, 180); }, strike() { hiss(ac.currentTime, .1, .5, 8000); hiss(ac.currentTime + .05, 1.5, .5, 260); },
  post() { tone(600, ac.currentTime, .12, 'triangle', .1, 1200); }, burn() { hiss(ac.currentTime, .15, .16, 1500); }, moved() { seq([72, 76, 79, 84], .05, .07); }, again() { tone(196, ac.currentTime, .1, 'square', .05); }, ack() { seq([84, 88, 91], .07, .06); }, pull() { tone(60, ac.currentTime, 2.4, 'sawtooth', .1, 240); }, clear() { seq([60, 64, 67, 72, 76, 79, 84], .1, .08); },
};
export const play = (n, k) => ac && on && sfx[n]?.(k);
