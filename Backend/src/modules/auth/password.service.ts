import { randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from 'node:crypto';

export interface PasswordService {
  hash(plain: string): Promise<string>;
  verify(plain: string, hash: string): Promise<boolean>;
}

const scrypt = (password: string, salt: Buffer, keylen: number, options: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) =>
    scryptCb(password, salt, keylen, options, (err, key) => (err ? reject(err) : resolve(key))),
  );

/**
 * Password hashing with Node's built-in scrypt (no dependencies, no native build).
 *
 * Defaults follow OWASP's scrypt guidance (N=2^15, r=8, p=3 → ~32 MB per hash), sized to be
 * safe on shared hosting. Stored format keeps the parameters, so they can be raised later
 * without breaking existing hashes:
 *   scrypt$<N>$<r>$<p>$<salt base64>$<hash base64>
 */
export class ScryptPasswordService implements PasswordService {
  private static readonly KEY_LENGTH = 64;
  private static readonly SALT_LENGTH = 16;

  constructor(
    private readonly cost = 2 ** 15, // N
    private readonly blockSize = 8, // r
    private readonly parallelization = 3, // p
  ) {}

  async hash(plain: string): Promise<string> {
    const salt = randomBytes(ScryptPasswordService.SALT_LENGTH);
    const { cost: N, blockSize: r, parallelization: p } = this;
    const key = await scrypt(plain, salt, ScryptPasswordService.KEY_LENGTH, this.options(N, r, p));
    return ['scrypt', N, r, p, salt.toString('base64'), key.toString('base64')].join('$');
  }

  async verify(plain: string, stored: string): Promise<boolean> {
    const [algorithm, n, r, p, saltB64, keyB64] = stored.split('$');
    if (algorithm !== 'scrypt' || !saltB64 || !keyB64) return false; // unknown/legacy format

    const N = Number(n), R = Number(r), P = Number(p);
    if (![N, R, P].every(Number.isInteger)) return false;

    const expected = Buffer.from(keyB64, 'base64');
    const actual = await scrypt(plain, Buffer.from(saltB64, 'base64'), expected.length, this.options(N, R, P));
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  private options(N: number, r: number, p: number): ScryptOptions {
    // scrypt needs ~128·N·r bytes; raise Node's default 32 MB cap to fit, with headroom.
    return { N, r, p, maxmem: 128 * N * r * 2 };
  }
}
