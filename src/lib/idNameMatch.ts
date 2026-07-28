/**
 * Soft-match profile legal name against OCR text from a government ID.
 * PH IDs vary; treat this as an assist — not a hard gate.
 */

export type IdNameMatchLevel = 'strong' | 'partial' | 'weak' | 'none';

export interface IdNameMatchResult {
  level: IdNameMatchLevel;
  /** 0–1 confidence from token overlap + string similarity */
  score: number;
  matchedTokens: string[];
  missingTokens: string[];
}

const FILLER =
  /\b(republic|philippines|pilipinas|name|pangalan|surname|given|middle|first|last|apelyido|sex|kasarian|date|birth|birthday|address|tirahan|nationality|citizen|id|no|number|valid|until|expires?|philippine|identification|card|license|driver|passport|philsys|sss|gsis|umid|national)\b/gi;

function stripDiacritics(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Lowercase, collapse whitespace, drop punctuation/noise tokens. */
export function normalizeNameForMatch(value: string): string {
  return stripDiacritics(value)
    .toLowerCase()
    .replace(FILLER, ' ')
    .replace(/[^a-zñ\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function nameTokens(value: string): string[] {
  return normalizeNameForMatch(value)
    .split(' ')
    .filter((t) => t.length >= 2);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = i - 1;
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cur = row[j]!;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + cost);
      prev = cur;
    }
  }
  return row[b.length]!;
}

function tokenInHaystack(token: string, haystackTokens: string[], haystackJoined: string): boolean {
  if (haystackJoined.includes(token)) return true;
  return haystackTokens.some((h) => {
    if (h === token) return true;
    if (token.length >= 4 && h.startsWith(token.slice(0, 4))) return true;
    const maxDist = token.length >= 6 ? 2 : 1;
    return levenshtein(token, h) <= maxDist;
  });
}

function levelFromScore(score: number, matched: number, total: number): IdNameMatchLevel {
  if (total === 0) return 'none';
  // All profile tokens found in ID text is a strong assist signal (order may differ on PH IDs).
  if (matched === total) return score >= 0.45 ? 'strong' : 'partial';
  if (matched >= Math.max(1, total - 1) && score >= 0.55) return 'partial';
  if (matched >= 1 && score >= 0.35) return 'weak';
  return 'none';
}

/**
 * Compare a profile full name to free-form OCR text from an ID image.
 */
export function compareProfileNameToIdText(
  profileName: string,
  idText: string,
): IdNameMatchResult {
  const profileTokens = nameTokens(profileName);
  const idNorm = normalizeNameForMatch(idText);
  const idTokens = nameTokens(idText);

  if (profileTokens.length === 0 || idNorm.length < 3) {
    return { level: 'none', score: 0, matchedTokens: [], missingTokens: profileTokens };
  }

  const matchedTokens: string[] = [];
  const missingTokens: string[] = [];
  for (const token of profileTokens) {
    if (tokenInHaystack(token, idTokens, idNorm)) matchedTokens.push(token);
    else missingTokens.push(token);
  }

  const overlap = matchedTokens.length / profileTokens.length;
  const profileJoined = profileTokens.join(' ');
  const maxLen = Math.max(profileJoined.length, idNorm.length, 1);
  const dist = levenshtein(profileJoined, idNorm.slice(0, profileJoined.length + 12));
  const similarity = 1 - Math.min(1, dist / maxLen);
  const score = Math.min(1, overlap * 0.7 + similarity * 0.3);

  return {
    level: levelFromScore(score, matchedTokens.length, profileTokens.length),
    score,
    matchedTokens,
    missingTokens,
  };
}

export function isNameLockedFields(fields: {
  nameEditCount?: number | null;
  nameLockedAt?: Date | string | null;
}): boolean {
  if (fields.nameLockedAt) return true;
  return typeof fields.nameEditCount === 'number' && fields.nameEditCount >= 1;
}
