import { describe, it, expect } from 'vitest';
import {
  formatBytes,
  generateRandomDeviceName,
  getRandomColor,
  detectDeviceType,
} from '../deviceUtils';

describe('formatBytes', () => {
  it('formats zero and invalid', () => {
    expect(formatBytes(0)).toBe('0 Bytes');
    expect(formatBytes(-1)).toBe('0 Bytes');
    expect(formatBytes(Number.NaN)).toBe('0 Bytes');
  });

  it('formats common sizes', () => {
    expect(formatBytes(500)).toBe('500 Bytes');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(1536, 1)).toBe('1.5 KB');
    expect(formatBytes(1024 * 1024)).toBe('1 MB');
    expect(formatBytes(1024 * 1024 * 1024)).toBe('1 GB');
  });
});

describe('generateRandomDeviceName', () => {
  it('returns Adj Noun NNN pattern', () => {
    const name = generateRandomDeviceName(() => 0);
    expect(name).toMatch(/^\w+ \w+ \d{3}$/);
  });

  it('is deterministic with fixed rng', () => {
    expect(generateRandomDeviceName(() => 0)).toBe(generateRandomDeviceName(() => 0));
  });
});

describe('getRandomColor', () => {
  it('returns a tailwind gradient class', () => {
    const c = getRandomColor(() => 0);
    expect(c).toMatch(/^from-/);
  });
});

describe('detectDeviceType', () => {
  it('detects mobile and tablet from UA', () => {
    expect(detectDeviceType('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe('mobile');
    expect(detectDeviceType('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)')).toBe('tablet');
    expect(detectDeviceType('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('desktop');
  });
});
