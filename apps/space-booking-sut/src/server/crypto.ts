const PBKDF2_ITERATIONS = 10_000;
const HASH_BITS = 256;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function deriveKeyHex(password: string, saltBytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    HASH_BITS,
  );
  return toHex(new Uint8Array(derivedBits));
}

export async function hashPassword(password: string, fixedSaltHex?: string): Promise<string> {
  const saltBytes = fixedSaltHex
    ? fromHex(fixedSaltHex)
    : crypto.getRandomValues(new Uint8Array(16));
  const saltHex = toHex(saltBytes);
  const hashHex = await deriveKeyHex(password, saltBytes);
  return `pbkdf2$${saltHex}$${hashHex}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const saltHex = parts[1];
  const expectedHex = parts[2];
  if (!saltHex || !expectedHex) return false;
  const actualHex = await deriveKeyHex(password, fromHex(saltHex));
  return timingSafeEqual(actualHex, expectedHex);
}

let cachedSeedHash: string | null = null;

/**
 * Deterministic cached password hash for seed accounts ("Password123!").
 * Computed once per process so POST /testing/reset stays <10ms.
 */
export async function getSeedPasswordHash(seedPassword: string): Promise<string> {
  if (!cachedSeedHash) {
    cachedSeedHash = await hashPassword(seedPassword, '7477656c6162737365656473616c7431');
  }
  return cachedSeedHash;
}
