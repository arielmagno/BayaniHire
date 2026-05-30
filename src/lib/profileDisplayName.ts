/**
 * Privacy-safe display names for profiles that are not mutually matched.
 * Example: "Luzviminda Marie Suico" → "Luzviminda M S"
 */
export function formatPublicDisplayName(fullName: string | undefined | null): string {
  const raw = (fullName ?? '').trim();
  if (!raw) return 'User';
  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? 'User';
  const first = parts[0];
  const initials = parts
    .slice(1)
    .map((p) => (p[0] ? p[0].toUpperCase() : ''))
    .filter(Boolean);
  return [first, ...initials].join(' ');
}
