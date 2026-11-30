import { describe, it, expect } from 'vitest';
import { validateFiles, MAX_FILE_SIZE, MAX_FILES_PER_TRANSFER } from '../fileLimits';

function fakeFile(name: string, size: number): File {
  // File constructor available in Node 20+ / vitest happy-dom or node
  const blob = new Blob([new Uint8Array(Math.min(size, 8))]);
  const f = new File([blob], name, { type: 'application/octet-stream' });
  Object.defineProperty(f, 'size', { value: size });
  return f;
}

describe('validateFiles', () => {
  it('rejects empty selection', () => {
    const r = validateFiles([]);
    expect(r.ok).toBe(false);
    expect(r.errors.length).toBeGreaterThan(0);
  });

  it('accepts a normal small file', () => {
    const r = validateFiles([fakeFile('a.txt', 1024)]);
    expect(r.ok).toBe(true);
    expect(r.accepted).toHaveLength(1);
  });

  it('rejects oversized single file', () => {
    const r = validateFiles([fakeFile('big.bin', MAX_FILE_SIZE + 1)]);
    expect(r.ok).toBe(false);
    expect(r.accepted).toHaveLength(0);
  });

  it('warns on large but allowed files', () => {
    const r = validateFiles([fakeFile('mid.bin', 120 * 1024 * 1024)]);
    expect(r.ok).toBe(true);
    expect(r.warnings.length).toBeGreaterThan(0);
  });

  it('limits number of files', () => {
    const files = Array.from({ length: MAX_FILES_PER_TRANSFER + 5 }, (_, i) =>
      fakeFile(`f${i}.txt`, 10)
    );
    const r = validateFiles(files);
    expect(r.errors.some((e) => e.includes('Máximo'))).toBe(true);
  });
});
