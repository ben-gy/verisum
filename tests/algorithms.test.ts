import { describe, expect, it } from 'vitest';
import {
  ALGORITHMS,
  ALGO_IDS,
  algosByHexLength,
  DEFAULT_SELECTED,
  DEFAULT_VISIBLE,
  preferredAlgoForLength,
} from '../src/algorithms';

describe('algorithm registry', () => {
  it('has unique ids', () => {
    expect(new Set(ALGO_IDS).size).toBe(ALGO_IDS.length);
  });

  it('every algorithm has a positive even hex length and a note', () => {
    for (const a of ALGORITHMS) {
      expect(a.hexLength).toBeGreaterThan(0);
      expect(a.hexLength % 2).toBe(0);
      expect(a.note.length).toBeGreaterThan(0);
    }
  });

  it('groups the common 64-char digests together', () => {
    const byLen = algosByHexLength(64);
    expect(byLen).toEqual(expect.arrayContaining(['sha256', 'sha3-256', 'blake2b-256', 'blake3']));
  });

  it('picks the most likely algorithm for each standard length', () => {
    expect(preferredAlgoForLength(64)).toBe('sha256');
    expect(preferredAlgoForLength(128)).toBe('sha512');
    expect(preferredAlgoForLength(40)).toBe('sha1');
    expect(preferredAlgoForLength(32)).toBe('md5');
    expect(preferredAlgoForLength(16)).toBe('xxh64');
    expect(preferredAlgoForLength(8)).toBe('crc32');
  });

  it('returns null for an unknown digest length', () => {
    expect(preferredAlgoForLength(17)).toBeNull();
    expect(preferredAlgoForLength(100)).toBeNull();
  });

  it('default selections and visible chips are all real algorithm ids', () => {
    for (const id of [...DEFAULT_SELECTED, ...DEFAULT_VISIBLE]) {
      expect(ALGO_IDS).toContain(id);
    }
  });
});
