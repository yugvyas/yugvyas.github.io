import { describe, it, expect } from 'vitest';
import { SITE_URL } from '../../src/config';

describe('config', () => {
  it('SITE_URL is an https URL without trailing slash', () => {
    expect(SITE_URL.startsWith('https://')).toBe(true);
    expect(SITE_URL.endsWith('/')).toBe(false);
  });
});
