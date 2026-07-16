import { describe, expect, it } from 'vitest';
import { escapeHtml, formatBytes, formatDuration, formatThroughput, pct } from '../src/format';

describe('formatBytes', () => {
  it('formats byte ranges', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(1024 * 1024)).toBe('1.0 MB');
    expect(formatBytes(5 * 1024 * 1024 * 1024)).toBe('5.0 GB');
  });
  it('drops the decimal for large mantissas', () => {
    expect(formatBytes(512 * 1024)).toBe('512 KB');
  });
  it('handles invalid input', () => {
    expect(formatBytes(-1)).toBe('—');
  });
});

describe('formatThroughput', () => {
  it('adds /s', () => {
    expect(formatThroughput(1024 * 1024)).toBe('1.0 MB/s');
  });
  it('handles zero', () => {
    expect(formatThroughput(0)).toBe('—');
  });
});

describe('formatDuration', () => {
  it('formats sub-second, seconds and minutes', () => {
    expect(formatDuration(250)).toBe('250 ms');
    expect(formatDuration(2500)).toBe('2.50 s');
    expect(formatDuration(45000)).toBe('45.0 s');
    expect(formatDuration(90000)).toBe('1m 30s');
  });
});

describe('pct', () => {
  it('clamps to 0–100', () => {
    expect(pct(0, 100)).toBe(0);
    expect(pct(50, 100)).toBe(50);
    expect(pct(200, 100)).toBe(100);
    expect(pct(1, 0)).toBe(0);
  });
});

describe('escapeHtml', () => {
  it('escapes the dangerous set', () => {
    expect(escapeHtml('<a href="x">\'&\'</a>')).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    );
  });
});
