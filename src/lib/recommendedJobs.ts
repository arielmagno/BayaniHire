/**
 * Rank active job posts against a user's skills / hiring intent.
 * Falls back to latest active jobs for discovery carousels.
 */

import type { JobPosting, UserProfile } from '../types/matching';
import { calculateDistance } from './matchingAlgorithm';

function normalizeSkill(skill: string): string {
  return skill.trim().toLowerCase();
}

/** Loose match: exact or one contains the other (Plumbing ↔ Plumber). */
function skillsLooselyMatch(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 3 || b.length < 3) return false;
  return a.includes(b) || b.includes(a);
}

export function collectProfileSkillLabels(profile: UserProfile | null | undefined): string[] {
  if (!profile) return [];
  const fromRates = (profile.skillsWithRates ?? [])
    .map((row) => row.name)
    .filter((name): name is string => Boolean(name?.trim()));
  const fromSkills = profile.skills ?? [];
  const merged = [...fromSkills, ...fromRates].map(normalizeSkill).filter(Boolean);
  return [...new Set(merged)];
}

export function collectLookingForSkills(
  lookingForSkills: string[] | undefined,
  ownJobs: JobPosting[] | undefined,
): string[] {
  const fromIntent = (lookingForSkills ?? []).map(normalizeSkill).filter(Boolean);
  const fromJobs = (ownJobs ?? []).flatMap((job) =>
    (job.skillsRequired ?? []).map(normalizeSkill),
  );
  return [...new Set([...fromIntent, ...fromJobs].filter(Boolean))];
}

export interface RankedJob {
  job: JobPosting;
  matchCount: number;
  matchedSkills: string[];
  distanceKm: number | null;
  score: number;
}

function distanceForJob(
  job: JobPosting,
  viewerLat?: number | null,
  viewerLng?: number | null,
): number | null {
  if (
    viewerLat == null ||
    viewerLng == null ||
    job.location?.lat == null ||
    job.location?.lng == null
  ) {
    return null;
  }
  return calculateDistance(viewerLat, viewerLng, job.location.lat, job.location.lng);
}

export function rankJobsForUser(options: {
  jobs: JobPosting[];
  viewerId?: string | null;
  skillLabels: string[];
  viewerLat?: number | null;
  viewerLng?: number | null;
  limit?: number;
}): RankedJob[] {
  const { jobs, viewerId, skillLabels, viewerLat, viewerLng, limit = 5 } = options;

  if (skillLabels.length === 0) return [];

  const ranked: RankedJob[] = [];

  for (const job of jobs) {
    if (job.status !== 'active') continue;
    if (viewerId && job.hirerId === viewerId) continue;

    const required = (job.skillsRequired ?? []).map(normalizeSkill).filter(Boolean);
    if (required.length === 0) continue;

    const matchedSkills = required.filter((req) =>
      skillLabels.some((own) => skillsLooselyMatch(own, req)),
    );
    if (matchedSkills.length === 0) continue;

    const distanceKm = distanceForJob(job, viewerLat, viewerLng);
    const distanceScore =
      distanceKm == null ? 0 : Math.max(0, 40 - Math.min(distanceKm, 40));
    const skillScore = matchedSkills.length * 25;
    const recencyBonus = job.postedAt
      ? Math.max(0, 10 - (Date.now() - job.postedAt.getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    ranked.push({
      job,
      matchCount: matchedSkills.length,
      matchedSkills,
      distanceKm,
      score: skillScore + distanceScore + recencyBonus,
    });
  }

  return ranked.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Latest active jobs (no skill filter) for Home discovery carousel. */
export function latestJobsForFeed(options: {
  jobs: JobPosting[];
  viewerId?: string | null;
  viewerLat?: number | null;
  viewerLng?: number | null;
  limit?: number;
}): RankedJob[] {
  const { jobs, viewerId, viewerLat, viewerLng, limit = 8 } = options;

  const rows: RankedJob[] = [];
  for (const job of jobs) {
    if (job.status !== 'active') continue;
    if (viewerId && job.hirerId === viewerId) continue;

    const distanceKm = distanceForJob(job, viewerLat, viewerLng);
    const postedAt = job.postedAt?.getTime?.() ?? 0;

    rows.push({
      job,
      matchCount: 0,
      matchedSkills: [],
      distanceKm,
      score: postedAt,
    });
  }

  return rows.sort((a, b) => b.score - a.score).slice(0, limit);
}
