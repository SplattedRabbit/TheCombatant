/**
 * @module    uuid
 * @summary   Standard UUID v4 generation and validation for database entities.
 */

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUUID(id: string | null | undefined): boolean {
  return typeof id === 'string' && UUID_REGEX.test(id);
}

export function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// 32-character unambiguous alphabet (omits 0/O, 1/I/L) -> 256 % 32 === 0 (zero modulo bias)
const INVITE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INVITE_CODE_SUFFIX_LENGTH = 6;

export function generateInviteCode(campaignName: string = ''): string {
  const cleanName = campaignName.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const prefix = cleanName.length >= 3 ? cleanName.slice(0, 5) : 'QUEST';

  const bytes = new Uint8Array(INVITE_CODE_SUFFIX_LENGTH);
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    throw new Error('Cryptographically secure random generator (crypto.getRandomValues) is unavailable.');
  }

  let suffix = '';
  for (let i = 0; i < INVITE_CODE_SUFFIX_LENGTH; i++) {
    suffix += INVITE_CODE_ALPHABET[bytes[i] % INVITE_CODE_ALPHABET.length];
  }
  return `${prefix}-${suffix}`;
}
