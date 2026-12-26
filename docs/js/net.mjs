// 信頼できない通信路。番号・誤り検出（CRC）・受信確認（ACK）・再送を、別々に切って試せる
export function crc16(bytes) {
  let c = 0xffff;
  for (const b of bytes) { c ^= b << 8; for (let i = 0; i < 8; i++) c = c & 0x8000 ? (c << 1 ^ 0x1021) & 0xffff : c << 1 & 0xffff; }
  return c;
}
/** 種を決めた乱数。同じ種なら同じ嵐になる */
export function random(seed) { let a = seed | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class Link {
  /** data: Uint8Array の配列（1つが1包み） */
  constructor(data, o = {}) {
    Object.assign(this, { data, loss: .2, noise: .1, number: true, check: true, ack: true, seed: 1, window: 6, flight: 34, wait: 90 }, o);
    this.rnd = random(this.seed); this.t = 0; this.air = []; this.next = 0;
    this.acked = new Array(data.length).fill(false); this.sentAt = new Array(data.length).fill(-1);
    this.got = this.number ? new Array(data.length).fill(null) : [];
    this.count = { sent: 0, resent: 0, lost: 0, broken: 0, double: 0 }; this.done = false; this.log = [];
  }
  send(i) {
    if (this.sentAt[i] >= 0) this.count.resent++; else this.count.sent++;
    this.sentAt[i] = this.t; const body = this.data[i].slice(), sum = crc16([i, ...body]);
    const lost = this.rnd() < this.loss, hit = this.rnd() < this.noise;
    if (hit) body[this.rnd() * body.length | 0] ^= 1 << (this.rnd() * 8 | 0);
    this.air.push({ dir: 1, i, body, sum, hit, lost, t: 0, die: .3 + this.rnd() * .45, lane: this.rnd() });
  }
  receive(p) {
    if (this.check && crc16([p.i, ...p.body]) !== p.sum) { this.count.broken++; this.log.push('broken'); return; } // 壊れた包みは捨て、返事もしない
    if (this.number) { if (this.got[p.i]) { this.count.double++; this.log.push('double'); } else this.got[p.i] = p.body; }
    else this.got.push(p.body);                                             // 番号がないと、届いた順に並べるしかない
    if (this.ack) this.air.push({ dir: -1, i: p.i, t: 0, lost: this.rnd() < this.loss, die: .3 + this.rnd() * .45, lane: this.rnd() });
  }
  tick() {
    if (this.done) return; this.t++; this.log.length = 0;
    for (const p of this.air) {
      p.t++; const u = p.t / this.flight;
      if (p.lost && u >= p.die) { p.dead = true; this.count.lost++; this.log.push('lost'); }
      else if (u >= 1) { p.dead = true; if (p.dir > 0) this.receive(p); else this.acked[p.i] = true; }
    }
    this.air = this.air.filter(p => !p.dead);
    if (this.t % 4 === 0) {
      const late = this.ack ? this.sentAt.findIndex((a, i) => a >= 0 && !this.acked[i] && this.t - a > this.wait) : -1;
      const waiting = this.ack ? this.sentAt.filter((a, i) => a >= 0 && !this.acked[i]).length : 0;
      if (late >= 0) this.send(late);                                       // 返事が来ないので、同じ番号で送り直す
      else if (this.next < this.data.length && waiting < this.window) this.send(this.next++);
    }
    this.done = this.next >= this.data.length && !this.air.length && (!this.ack || this.acked.every(Boolean));
  }
}

/** 送金の受付。同じ取引番号なら、2回目からは前の返事を返すだけで残高を動かさない */
export class Teller {
  constructor(a, b, remember = true) { this.a = a; this.b = b; this.remember = remember; this.seen = new Map(); }
  handle(id, yen) {
    if (this.remember && this.seen.has(id)) return { ...this.seen.get(id), again: true };
    if (this.a < yen) return { ok: false };
    this.a -= yen; this.b += yen;
    const r = { ok: true, a: this.a, b: this.b }; this.seen.set(id, r); return r;
  }
}
