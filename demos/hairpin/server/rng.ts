// Port of the parts of Go's math/rand/v2 that the game uses: the PCG-DXSM
// source, Float64, IntN and NormFloat64 (ziggurat). The same seed is meant to
// give the same stream as in Go; the README says how far that was checked.
// 64-bit values are kept as pairs of unsigned 32-bit halves for speed.

const TWO32 = 4294967296;
const MASK64 = (1n << 64n) - 1n;

/** High 32 bits of a 32 x 32 bit product. */
function mulHi32(a: number, b: number): number {
  const ah = a >>> 16, al = a & 0xffff, bh = b >>> 16, bl = b & 0xffff;
  const mid = ah * bl + ((al * bl) >>> 16);
  const mid2 = al * bh + (mid & 0xffff);
  return (ah * bh + (mid >>> 16) + (mid2 >>> 16)) >>> 0;
}

// Multiplier 0x2360ed051fc65da44385df649fccf645, increment 0x5851f42d4c957f2d14057b7ef767814f.
const M3 = 0x2360ed05, M2 = 0x1fc65da4, M1 = 0x4385df64, M0 = 0x9fccf645;
const I3 = 0x5851f42d, I2 = 0x4c957f2d, I1 = 0x14057b7e, I0 = 0xf767814f;
const CHEAP_HI = 0xda942042, CHEAP_LO = 0xe4dd58b5;

// Ziggurat tables for the normal distribution (Marsaglia and Tsang, 128 layers).
const RN = 3.442619855899;
const KN = new Uint32Array(128);
const WN = new Float32Array(128);
const FN = new Float32Array(128);
{
  const m = 2147483648;
  const v = 9.91256303526217e-3;
  let d = RN, t = RN;
  const q = v / Math.exp(-0.5 * d * d);
  KN[0] = Math.floor((d / q) * m);
  KN[1] = 0;
  WN[0] = q / m;
  WN[127] = d / m;
  FN[0] = 1;
  FN[127] = Math.exp(-0.5 * d * d);
  for (let i = 126; i >= 1; i--) {
    d = Math.sqrt(-2 * Math.log(v / d + Math.exp(-0.5 * d * d)));
    KN[i + 1] = Math.floor((d / t) * m);
    t = d;
    FN[i] = Math.exp(-0.5 * d * d);
    WN[i] = d / m;
  }
}
export const zigguratTables = { KN, WN, FN };

export class Rand {
  // state, least significant word first
  private s0: number;
  private s1: number;
  private s2: number;
  private s3: number;
  /** Halves of the last 64-bit output. */
  private hi = 0;
  private lo = 0;

  constructor(seed1: bigint, seed2: bigint) {
    this.s3 = Number((seed1 >> 32n) & 0xffffffffn);
    this.s2 = Number(seed1 & 0xffffffffn);
    this.s1 = Number((seed2 >> 32n) & 0xffffffffn);
    this.s0 = Number(seed2 & 0xffffffffn);
  }

  private next(): void {
    const { s0, s1, s2, s3 } = this;
    // state = state * multiplier + increment (mod 2^128)
    let c = (Math.imul(s0, M0) >>> 0) + I0;
    const r0 = c >>> 0;
    c = Math.floor(c / TWO32) + mulHi32(s0, M0) + (Math.imul(s0, M1) >>> 0) + (Math.imul(s1, M0) >>> 0) + I1;
    const r1 = c >>> 0;
    c = Math.floor(c / TWO32) + mulHi32(s0, M1) + mulHi32(s1, M0)
      + (Math.imul(s0, M2) >>> 0) + (Math.imul(s1, M1) >>> 0) + (Math.imul(s2, M0) >>> 0) + I2;
    const r2 = c >>> 0;
    c = Math.floor(c / TWO32) + mulHi32(s0, M2) + mulHi32(s1, M1) + mulHi32(s2, M0)
      + (Math.imul(s0, M3) >>> 0) + (Math.imul(s1, M2) >>> 0) + (Math.imul(s2, M1) >>> 0) + (Math.imul(s3, M0) >>> 0) + I3;
    const r3 = c >>> 0;
    this.s0 = r0;
    this.s1 = r1;
    this.s2 = r2;
    this.s3 = r3;

    // DXSM output: hi ^= hi>>32; hi *= cheapMul; hi ^= hi>>48; hi *= lo|1
    let h = r3, l = (r2 ^ r3) >>> 0;
    let nl = Math.imul(l, CHEAP_LO) >>> 0;
    let nh = (mulHi32(l, CHEAP_LO) + Math.imul(l, CHEAP_HI) + Math.imul(h, CHEAP_LO)) >>> 0;
    nl = (nl ^ (nh >>> 16)) >>> 0;
    h = nh;
    l = nl;
    const ol = (r0 | 1) >>> 0;
    nl = Math.imul(l, ol) >>> 0;
    nh = (mulHi32(l, ol) + Math.imul(l, r1) + Math.imul(h, ol)) >>> 0;
    this.hi = nh;
    this.lo = nl;
  }

  uint64(): bigint {
    this.next();
    return (BigInt(this.hi) << 32n) | BigInt(this.lo);
  }

  float64(): number {
    this.next();
    return ((this.hi & 0x1fffff) * TWO32 + this.lo) / 9007199254740992;
  }

  intN(n: number): number {
    if (n <= 0) throw new Error("invalid argument to IntN");
    if ((n & (n - 1)) === 0) {
      this.next();
      return (this.lo & (n - 1)) >>> 0;
    }
    const big = BigInt(n);
    let prod = this.uint64() * big;
    if ((prod & MASK64) < big) {
      const threshold = ((1n << 64n) - big) % big;
      while ((prod & MASK64) < threshold) prod = this.uint64() * big;
    }
    return Number(prod >> 64n);
  }

  normFloat64(): number {
    for (;;) {
      this.next();
      const j = this.lo | 0;
      const i = this.hi & 0x7f;
      let x = j * WN[i];
      if (Math.abs(j) < KN[i]) return x;
      if (i === 0) {
        for (;;) {
          x = -Math.log(this.float64()) * (1 / RN);
          const y = -Math.log(this.float64());
          if (y + y >= x * x) break;
        }
        return j > 0 ? RN + x : -RN - x;
      }
      const f = Math.fround(FN[i] + Math.fround(Math.fround(this.float64()) * Math.fround(FN[i - 1] - FN[i])));
      if (f < Math.fround(Math.exp(-0.5 * x * x))) return x;
    }
  }
}

export const newPCG = (seed1: bigint, seed2: bigint) => new Rand(seed1 & MASK64, seed2 & MASK64);

/** A seed from the browser's cryptographic generator, like crypto/rand in the server. */
export function randomUint64(): bigint {
  const b = crypto.getRandomValues(new Uint32Array(2));
  return (BigInt(b[0]) << 32n) | BigInt(b[1]);
}

export function randomID(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

/** Uniform pick with no fixed seed: ORDER BY RANDOM() LIMIT 1, and driver names. */
export const pickAny = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)];
