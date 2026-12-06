import {
  decryptTokenWithPepper,
  encryptTokenWithPepper,
  generateSecureToken,
  hashTokenWithPepper,
  sanitizeSlug,
} from './crypto.util';

describe('crypto.util', () => {
  const pepper = 'test-pepper-at-least-32-chars-long-1234';

  it('generates distinct high-entropy tokens', () => {
    const t1 = generateSecureToken();
    const t2 = generateSecureToken();
    expect(t1).not.toEqual(t2);
    expect(t1.length).toBeGreaterThanOrEqual(32);
  });

  it('hashes tokens deterministically with HMAC-SHA256', () => {
    const raw = 'demo-token-123';
    const h1 = hashTokenWithPepper(raw, pepper);
    const h2 = hashTokenWithPepper(raw, pepper);
    expect(h1).toEqual(h2);
    expect(h1).toHaveLength(64);
  });

  it('encrypts and decrypts tokens round-trip with AES-256-GCM', () => {
    const raw = generateSecureToken(24);
    const encrypted = encryptTokenWithPepper(raw, pepper);
    expect(encrypted).not.toContain(raw);
    expect(decryptTokenWithPepper(encrypted, pepper)).toEqual(raw);
    expect(decryptTokenWithPepper(encrypted, 'wrong-pepper')).toBeNull();
  });

  it('sanitizes event slugs cleanly', () => {
    const slug = sanitizeSlug('Rahul & Priya Wedding 2026!');
    expect(slug).toMatch(/^rahul-priya-wedding-2026-[a-f0-9]{6}$/);
  });
});
