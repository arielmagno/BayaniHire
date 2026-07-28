/**
 * Client-side readiness checks before identity ID submission.
 * Automates self-checks so users fix profile issues before upload.
 */

export type VerificationCheckId =
  | 'namePresent'
  | 'nameFormat'
  | 'nameNotPlaceholder'
  | 'photo'
  | 'phone'
  | 'location';

export type VerificationCheckSeverity = 'blocking' | 'recommended';

export interface VerificationCheckResult {
  id: VerificationCheckId;
  ok: boolean;
  severity: VerificationCheckSeverity;
}

export interface VerificationProfileSnapshot {
  name?: string | null;
  photoURL?: string | null;
  phone?: string | null;
  location?: {
    address?: string | null;
    city?: string | null;
  } | null;
  verificationTier?: number | null;
  identityVerificationStatus?: string | null;
}

const PLACEHOLDER_NAMES =
  /^(client(\s+client)?|user|test(\s+user)?|guest|anonymous|n\/?a|walang pangalan)$/i;

/** Normalize for comparison / display. */
export function normalizeVerificationName(name: string): string {
  return name.replace(/\s+/g, ' ').trim();
}

export function isPlaceholderProfileName(name: string): boolean {
  const n = normalizeVerificationName(name);
  if (!n) return true;
  return PLACEHOLDER_NAMES.test(n);
}

/** Legal-style name: enough length, preferably 2+ parts, no digits-only. */
export function isValidVerificationNameFormat(name: string): boolean {
  const n = normalizeVerificationName(name);
  if (n.length < 3) return false;
  if (/^\d+$/.test(n)) return false;
  if (/^[^a-zA-ZÀ-ÿÑñ]+$/.test(n)) return false;
  const parts = n.split(' ').filter(Boolean);
  if (parts.length >= 2) {
    return parts.every((p) => p.length >= 1) && n.length >= 5;
  }
  // Single token allowed only if reasonably long (e.g. mononyms)
  return n.length >= 8;
}

export function runVerificationSelfChecks(
  profile: VerificationProfileSnapshot,
): VerificationCheckResult[] {
  const name = normalizeVerificationName(profile.name ?? '');
  const photoOk = Boolean(profile.photoURL?.trim());
  const phoneOk = Boolean(profile.phone?.trim() && profile.phone.trim().replace(/\D/g, '').length >= 10);
  const loc =
    Boolean(profile.location?.city?.trim()) || Boolean(profile.location?.address?.trim());

  return [
    {
      id: 'namePresent',
      ok: name.length > 0,
      severity: 'blocking',
    },
    {
      id: 'nameFormat',
      ok: name.length > 0 && isValidVerificationNameFormat(name),
      severity: 'blocking',
    },
    {
      id: 'nameNotPlaceholder',
      ok: name.length > 0 && !isPlaceholderProfileName(name),
      severity: 'blocking',
    },
    {
      id: 'photo',
      ok: photoOk,
      severity: 'recommended',
    },
    {
      id: 'phone',
      ok: phoneOk,
      severity: 'recommended',
    },
    {
      id: 'location',
      ok: loc,
      severity: 'recommended',
    },
  ];
}

export function verificationBlockingPassed(checks: VerificationCheckResult[]): boolean {
  return checks.filter((c) => c.severity === 'blocking').every((c) => c.ok);
}

export function verificationRecommendedScore(checks: VerificationCheckResult[]): {
  done: number;
  total: number;
} {
  const rec = checks.filter((c) => c.severity === 'recommended');
  return { done: rec.filter((c) => c.ok).length, total: rec.length };
}

export function isAlreadyVerified(profile: VerificationProfileSnapshot): boolean {
  return (profile.verificationTier ?? 0) >= 2 || profile.identityVerificationStatus === 'approved';
}

export function isVerificationPending(profile: VerificationProfileSnapshot): boolean {
  return profile.identityVerificationStatus === 'pending_review';
}

/** Max ID image size (client gate before upload). */
export const VERIFICATION_ID_MAX_BYTES = 8 * 1024 * 1024;

export function validateIdImageFile(file: File): 'ok' | 'type' | 'size' {
  const type = file.type.toLowerCase();
  if (!type.startsWith('image/')) return 'type';
  if (file.size > VERIFICATION_ID_MAX_BYTES) return 'size';
  return 'ok';
}
