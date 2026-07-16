import { describe, expect, it } from 'vitest';
import { createMultiHasher, hashAll, hashBytes, hmacHex, HMAC_ALGOS } from '../src/hasher';
import type { AlgoId } from '../src/types';

const enc = (s: string) => new TextEncoder().encode(s);

/** Canonical test vectors — independently published for each algorithm. */
const VECTORS: Array<[AlgoId, string, string]> = [
  ['md5', '', 'd41d8cd98f00b204e9800998ecf8427e'],
  ['md5', 'abc', '900150983cd24fb0d6963f7d28e17f72'],
  ['crc32', 'abc', '352441c2'],
  ['sha1', 'abc', 'a9993e364706816aba3e25717850c26c9cd0d89d'],
  ['sha256', '', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'],
  ['sha256', 'abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
  [
    'sha512',
    'abc',
    'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a' +
      '2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
  ],
  ['sha3-256', 'abc', '3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532'],
  ['blake2b-256', 'abc', 'bddd813c634239723171ef3fee98579b94964e3bb1cb3e427262c8c068d52319'],
  ['blake3', 'abc', '6437b3ac38465133ffb63b75273a8db548c558465d79db03fd359c6cd5bd9d85'],
];

describe('hashBytes — known vectors', () => {
  for (const [algo, input, expected] of VECTORS) {
    it(`${algo}(${JSON.stringify(input)})`, async () => {
      expect(await hashBytes(algo, enc(input))).toBe(expected);
    });
  }
});

describe('hashAll', () => {
  it('computes several algorithms at once', async () => {
    const out = await hashAll(['sha256', 'md5'], enc('abc'));
    expect(out.sha256).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(out.md5).toBe('900150983cd24fb0d6963f7d28e17f72');
  });

  it('digest length matches each algorithm', async () => {
    const out = await hashAll(['sha256', 'sha512', 'crc32', 'xxh64'], enc('hello'));
    expect(out.sha256).toHaveLength(64);
    expect(out.sha512).toHaveLength(128);
    expect(out.crc32).toHaveLength(8);
    expect(out.xxh64).toHaveLength(16);
  });
});

describe('createMultiHasher — streaming equals one-shot', () => {
  it('splitting the input into chunks yields the same digest', async () => {
    const data = enc('the quick brown fox jumps over the lazy dog');
    const oneShot = await hashBytes('sha256', data);
    const m = await createMultiHasher(['sha256']);
    m.update(data.slice(0, 4));
    m.update(data.slice(4, 20));
    m.update(data.slice(20));
    expect(m.finalize().sha256).toBe(oneShot);
  });

  it('handles empty input', async () => {
    const m = await createMultiHasher(['sha256']);
    m.update(new Uint8Array(0));
    expect(m.finalize().sha256).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
  });

  it('handles a 1 MB buffer', async () => {
    const big = new Uint8Array(1024 * 1024).fill(0x61); // 'a' × 1MiB
    const oneShot = await hashBytes('sha256', big);
    const m = await createMultiHasher(['sha256']);
    for (let i = 0; i < big.length; i += 64 * 1024) m.update(big.subarray(i, i + 64 * 1024));
    expect(m.finalize().sha256).toBe(oneShot);
  });
});

describe('hmacHex', () => {
  it('RFC 4231 HMAC-SHA256 test case 1', async () => {
    const key = new Uint8Array(20).fill(0x0b);
    const digest = await hmacHex('sha256', key, enc('Hi There'));
    expect(digest).toBe('b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7');
  });

  it('RFC 2202 HMAC-SHA1 test case 1', async () => {
    const key = new Uint8Array(20).fill(0x0b);
    const digest = await hmacHex('sha1', key, enc('Hi There'));
    expect(digest).toBe('b617318655057264e28bc0b6fb378c8ef146be00');
  });

  it('rejects a non-HMAC algorithm', async () => {
    await expect(hmacHex('crc32', new Uint8Array([1]), enc('x'))).rejects.toThrow();
  });

  it('HMAC_ALGOS are all strong-or-legacy hash constructions, no checksums', () => {
    expect(HMAC_ALGOS).not.toContain('crc32');
    expect(HMAC_ALGOS).not.toContain('xxh64');
    expect(HMAC_ALGOS).toContain('sha256');
  });
});
