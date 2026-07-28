import { describe, expect, it } from 'vitest';
import { compareProfileNameToIdText, isNameLockedFields } from './idNameMatch';

describe('compareProfileNameToIdText', () => {
  it('matches when all name tokens appear in OCR text', () => {
    const result = compareProfileNameToIdText(
      'Juan Dela Cruz',
      'REPUBLIC OF THE PHILIPPINES\nLast Name DELA CRUZ\nGiven Name JUAN',
    );
    expect(result.level).toBe('strong');
    expect(result.missingTokens).toHaveLength(0);
  });

  it('returns partial when one token is missing', () => {
    const result = compareProfileNameToIdText(
      'Maria Santos Reyes',
      'Name: MARIA REYES Nationality Filipino',
    );
    expect(['partial', 'weak']).toContain(result.level);
    expect(result.matchedTokens.length).toBeGreaterThanOrEqual(2);
  });

  it('returns none for empty OCR', () => {
    const result = compareProfileNameToIdText('Pedro Garcia', '');
    expect(result.level).toBe('none');
    expect(result.score).toBe(0);
  });
});

describe('isNameLockedFields', () => {
  it('locks when edit count >= 1', () => {
    expect(isNameLockedFields({ nameEditCount: 1 })).toBe(true);
  });

  it('locks when lockedAt is set', () => {
    expect(isNameLockedFields({ nameLockedAt: new Date() })).toBe(true);
  });

  it('is unlocked by default', () => {
    expect(isNameLockedFields({})).toBe(false);
  });
});
