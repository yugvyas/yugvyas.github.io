import { describe, it, expect } from 'vitest';
import { formatIST, formatISTDate } from '../../src/lib/ist';

describe('formatIST', () => {
  it('converts UTC to India Standard Time (UTC+5:30) as 24-hour HH:MM', () => {
    expect(formatIST(new Date('2026-12-18T08:30:00Z'))).toBe('14:00');
  });

  it('pads single-digit hours and minutes', () => {
    expect(formatIST(new Date('2026-12-18T20:35:00Z'))).toBe('02:05');
  });

  it('shows midnight as 00, not 24', () => {
    expect(formatIST(new Date('2026-12-18T18:30:00Z'))).toBe('00:00');
  });

  it('drops seconds rather than rounding them up', () => {
    expect(formatIST(new Date('2026-12-18T08:30:59Z'))).toBe('14:00');
  });
});

describe('formatISTDate', () => {
  it('formats the India date as "D Mon YYYY"', () => {
    expect(formatISTDate(new Date('2026-12-18T08:30:00Z'))).toBe('18 Dec 2026');
  });

  it('uses the India date, which runs ahead of UTC after 18:30 UTC', () => {
    expect(formatISTDate(new Date('2026-12-18T18:30:00Z'))).toBe('19 Dec 2026');
  });

  it('does not pad single-digit days', () => {
    expect(formatISTDate(new Date('2027-01-04T06:00:00Z'))).toBe('4 Jan 2027');
  });
});
