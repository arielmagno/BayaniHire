import type { SkillRate, UserProfile } from '../types/matching';
import { resolveRoles } from './roles';

/**
 * Canonical worker skill labels for discovery UI (map, grid, cards, profile chips).
 * Prefer `skillsWithRates` (edit-profile source of truth) over a stale `skills[]` array.
 */
export function resolveWorkerSkills(
  profile: Pick<UserProfile, 'skill' | 'skills' | 'skillsWithRates'>,
): string[] {
  const fromRates =
    profile.skillsWithRates
      ?.map((row: SkillRate) => row.name?.trim())
      .filter((name): name is string => Boolean(name)) ?? [];

  const fromSkills =
    profile.skills?.map((s) => s.trim()).filter((s) => s.length > 0) ?? [];

  const featured = profile.skill?.trim();

  const source = fromRates.length > 0 ? fromRates : fromSkills;
  const ordered = [
    ...(featured && fromRates.length === 0 ? [featured] : []),
    ...source,
    ...fromSkills,
  ];

  const out: string[] = [];
  const seen = new Set<string>();
  for (const label of ordered) {
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(label);
  }

  if (featured && fromRates.length > 0) {
    const idx = out.findIndex((s) => s.toLowerCase() === featured.toLowerCase());
    if (idx > 0) {
      const [picked] = out.splice(idx, 1);
      out.unshift(picked);
    } else if (idx < 0) {
      out.unshift(featured);
    }
  }

  return out;
}

export function resolvePrimaryWorkerSkill(
  profile: Pick<UserProfile, 'skill' | 'skills' | 'skillsWithRates'>,
): string | undefined {
  return resolveWorkerSkills(profile)[0];
}

/** Normalize worker skill fields so all discovery surfaces share the same labels. */
export function withSyncedWorkerSkills(profile: UserProfile): UserProfile {
  const roles = resolveRoles(profile);
  if (!roles.worker) return profile;
  const skills = resolveWorkerSkills(profile);
  if (skills.length === 0) return profile;
  return {
    ...profile,
    skills,
    skill: skills[0],
  };
}
