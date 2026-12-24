import { randomBytes, scryptSync } from "node:crypto";

/** Slow on purpose, so that guessing passwords from a stolen file or database stays out of reach. */
export const derive = (password: string, salt: string) => scryptSync(password.normalize("NFKC"), salt, 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 2 ** 26 });

/** Written `scrypt:salt:key`, without any character a .env file could misread. */
export function hashPassword(password: string, salt = randomBytes(16).toString("hex")): string {
  return `scrypt:${salt}:${derive(password, salt).toString("hex")}`;
}
export function readHash(value: string): { salt: string; key: Buffer } | null {
  const m = /^scrypt:([0-9a-f]{32}):([0-9a-f]{64})$/.exec(value);
  return m && { salt: m[1]!, key: Buffer.from(m[2]!, "hex") };
}
