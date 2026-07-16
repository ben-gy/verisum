import { describe, expect, it } from 'vitest';
import { hexEqual, isHexDigest, normalizeExpected, verifyExpected } from '../src/verify';
import type { HashSet } from '../src/types';

const SHA256_ABC = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const BLAKE3_ABC = '6437b3ac38465133ffb63b75273a8db548c558465d79db03fd359c6cd5bd9d85';
const MD5_ABC = '900150983cd24fb0d6963f7d28e17f72';

describe('normalizeExpected', () => {
  it('lowercases and trims', () => {
    expect(normalizeExpected(`  ${SHA256_ABC.toUpperCase()}  `)).toBe(SHA256_ABC);
  });

  it('strips an "algo:" prefix', () => {
    expect(normalizeExpected(`sha256:${SHA256_ABC}`)).toBe(SHA256_ABC);
  });

  it('takes the hash from a GNU coreutils SHA256SUMS line', () => {
    expect(normalizeExpected(`${SHA256_ABC}  ubuntu-24.04.iso`)).toBe(SHA256_ABC);
  });

  it('takes the hash from a "*binary-mode" line', () => {
    expect(normalizeExpected(`${SHA256_ABC} *ubuntu.iso`)).toBe(SHA256_ABC);
  });

  it('parses the BSD-style "SHA256 (file) = hash" form', () => {
    expect(normalizeExpected(`SHA256 (ubuntu.iso) = ${SHA256_ABC}`)).toBe(SHA256_ABC);
  });

  it('returns empty for blank input', () => {
    expect(normalizeExpected('   ')).toBe('');
  });
});

describe('isHexDigest', () => {
  it('accepts even-length hex', () => {
    expect(isHexDigest(SHA256_ABC)).toBe(true);
  });
  it('rejects odd-length', () => {
    expect(isHexDigest('abc')).toBe(false);
  });
  it('rejects non-hex', () => {
    expect(isHexDigest('zzzz')).toBe(false);
  });
});

describe('hexEqual', () => {
  it('true for identical', () => {
    expect(hexEqual(SHA256_ABC, SHA256_ABC)).toBe(true);
  });
  it('false for different same-length', () => {
    expect(hexEqual(SHA256_ABC, MD5_ABC.repeat(2))).toBe(false);
  });
  it('false for different length', () => {
    expect(hexEqual('aa', 'aaaa')).toBe(false);
  });
});

describe('verifyExpected', () => {
  it('idle for empty input', () => {
    expect(verifyExpected('', { sha256: SHA256_ABC }).status).toBe('idle');
  });

  it('matches when the computed digest equals the expected value', () => {
    const r = verifyExpected(SHA256_ABC, { sha256: SHA256_ABC });
    expect(r.status).toBe('match');
    expect(r.matchedAlgo).toBe('sha256');
  });

  it('matches case-insensitively and against a full SHA256SUMS line', () => {
    const r = verifyExpected(`${SHA256_ABC.toUpperCase()}  file.iso`, { sha256: SHA256_ABC });
    expect(r.status).toBe('match');
  });

  it('reports mismatch when a candidate digest is present but differs', () => {
    const computed: HashSet = { sha256: SHA256_ABC };
    const wrong = 'f'.repeat(64);
    expect(verifyExpected(wrong, computed).status).toBe('mismatch');
  });

  it('disambiguates equal-length algorithms (matches BLAKE3, not SHA-256)', () => {
    const computed: HashSet = { sha256: SHA256_ABC, blake3: BLAKE3_ABC };
    const r = verifyExpected(BLAKE3_ABC, computed);
    expect(r.status).toBe('match');
    expect(r.matchedAlgo).toBe('blake3');
  });

  it('is pending when no digest for the candidate length has been computed yet', () => {
    const r = verifyExpected(SHA256_ABC, { md5: MD5_ABC });
    expect(r.status).toBe('pending');
    expect(r.candidates).toContain('sha256');
  });

  it('flags an unrecognised digest length', () => {
    const r = verifyExpected('abcd', {});
    expect(r.status).toBe('unknown-length');
  });

  it('flags non-hex input as unknown-length', () => {
    const r = verifyExpected('not-a-hash-really', {});
    expect(r.status).toBe('unknown-length');
  });
});
