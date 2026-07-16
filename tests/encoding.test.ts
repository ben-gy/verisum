import { describe, expect, it } from 'vitest';
import { base64ToBytes, bytesToHex, decodeInput, hexToBytes } from '../src/encoding';

describe('hexToBytes', () => {
  it('decodes lowercase hex', () => {
    expect(Array.from(hexToBytes('deadbeef'))).toEqual([0xde, 0xad, 0xbe, 0xef]);
  });
  it('ignores whitespace and colons', () => {
    expect(Array.from(hexToBytes('de ad:be ef'))).toEqual([0xde, 0xad, 0xbe, 0xef]);
  });
  it('strips a 0x prefix', () => {
    expect(Array.from(hexToBytes('0xDEAD'))).toEqual([0xde, 0xad]);
  });
  it('returns empty for empty input', () => {
    expect(hexToBytes('   ')).toHaveLength(0);
  });
  it('throws on odd length', () => {
    expect(() => hexToBytes('abc')).toThrow();
  });
  it('throws on non-hex characters', () => {
    expect(() => hexToBytes('zz')).toThrow();
  });
});

describe('base64ToBytes', () => {
  it('decodes standard base64', () => {
    expect(new TextDecoder().decode(base64ToBytes('YWJj'))).toBe('abc');
  });
  it('decodes URL-safe base64', () => {
    // 0xfb 0xff 0xbf encodes to "-_-_" in URL-safe alphabet.
    expect(Array.from(base64ToBytes('-_-_'))).toEqual(Array.from(base64ToBytes('+/+/')));
  });
  it('returns empty for empty input', () => {
    expect(base64ToBytes('')).toHaveLength(0);
  });
  it('throws on invalid base64', () => {
    expect(() => base64ToBytes('!!!!')).toThrow();
  });
});

describe('decodeInput', () => {
  it('encodes UTF-8 text', () => {
    expect(Array.from(decodeInput('A', 'utf8'))).toEqual([0x41]);
  });
  it('encodes multibyte UTF-8', () => {
    expect(decodeInput('€', 'utf8')).toHaveLength(3);
  });
  it('routes hex and base64', () => {
    expect(Array.from(decodeInput('ff', 'hex'))).toEqual([0xff]);
    expect(new TextDecoder().decode(decodeInput('YWJj', 'base64'))).toBe('abc');
  });
});

describe('bytesToHex', () => {
  it('round-trips with hexToBytes', () => {
    const bytes = new Uint8Array([0x00, 0x0f, 0xa0, 0xff]);
    expect(bytesToHex(bytes)).toBe('000fa0ff');
    expect(Array.from(hexToBytes(bytesToHex(bytes)))).toEqual(Array.from(bytes));
  });
});
