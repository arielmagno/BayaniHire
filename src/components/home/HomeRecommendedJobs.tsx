/**
 * Home jobs rail — skill-matched when possible, else latest active jobs carousel.
 */

import { motion } from 'framer-motion';
import { ArrowRight, Briefcase, MapPin, Sparkles } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { getAllActiveJobs, getMyJobPostings } from '../../lib/jobAPI';
import { fadeUp } from '../../lib/motion';
import {
  collectLookingForSkills,
  collectProfileSkillLabels,
  latestJobsForFeed,
  rankJobsForUser,
  type RankedJob,
} from '../../lib/recommendedJobs';
import { cn, formatJobBudget } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import { SaveButton } from '../ui/SaveButton';

export interface HomeRecommendedJobsProps {
  currentUser: UserProfile | null;
  isHirer: boolean;
  isGuest?: boolean;
  onViewJob: (jobId: string) => void;
  onViewAll: () => void;
  /**
   * Headerless mode: render only the jobs rail (no section title / "View all"),
   * so it can sit inside the shared "Near you" segmented section on Home.
   */
  embedded?: boolean;
}

export const HomeRecommendedJobs: React.FC<HomeRecommendedJobsProps> = ({
  currentUser,
  isHirer,
  isGuest = false,
  onViewJob,
  onViewAll,
  embedded = false,
}) => {
  const { t } = useTranslation();
  const [rows, setRows] = useState<RankedJob[]>([]);
  const [mode, setMode] = useState<'matched' | 'latest'>('latest');
  const [loading, setLoading] = useState(true);

  const viewerId =
    currentUser?.id && currentUser.id !== 'guest' ? currentUser.id : null;
  const viewerLat = currentUser?.location?.lat;
  const viewerLng = currentUser?.location?.lng;
  const skills = currentUser?.skills;
  const skillsWithRates = currentUser?.skillsWithRates;
  const profileSkillsKey = useMemo(
    () => collectProfileSkillLabels(currentUser).join('\0'),
    // Intentionally key off skill payloads, not the whole profile object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewerId, skills, skillsWithRates],
  );

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      setLoading(true);
      try {
        const [activeJobs, ownJobs] = await Promise.all([
          getAllActiveJobs(),
          isHirer && viewerId
            ? getMyJobPostings(viewerId, 'active').catch(() => [])
            : Promise.resolve([]),
        ]);

        const skillLabels = isHirer
          ? collectLookingForSkills(undefined, ownJobs)
          : profileSkillsKey
            ? profileSkillsKey.split('\0')
            : [];

        const matched =
          !isGuest && skillLabels.length > 0
            ? rankJobsForUser({
                jobs: activeJobs,
                viewerId,
                skillLabels,
                viewerLat,
                viewerLng,
                limit: 6,
              })
            : [];

        const next =
          matched.length > 0
            ? matched
            : latestJobsForFeed({
                jobs: activeJobs,
                viewerId,
                viewerLat,
                viewerLng,
                limit: 8,
              });

        if (!cancelled) {
          setRows(next);
          setMode(matched.length > 0 ? 'matched' : 'latest');
        }
      } catch (err) {
        console.error('Home recommended jobs failed:', err);
        if (!cancelled) {
          setRows([]);
          setMode('latest');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [viewerId, viewerLat, viewerLng, isGuest, isHirer, profileSkillsKey]);

  if (loading) return null;
  if (rows.length === 0) {
    return embedded ? (
      <div className="rounded-[24px] border border-dashed border-line bg-wh px-4 py-6 text-center">
        <p className="font-body text-sm text-i2">{t('home.nearbyJobsEmpty')}</p>
      </div>
    ) : null;
  }

  const title =
    mode === 'matched'
      ? isHirer
        ? t('home.recommendedJobsTitleClient')
        : t('home.recommendedJobsTitle')
      : t('home.latestJobsTitle');
  const subtitle =
    mode === 'matched' && isHirer ? t('home.recommendedJobsSubtitleClient') : null;

  const accentText = isHirer ? 'text-a60' : 'text-d60';
  const accentIcon = isHirer ? 'text-a50' : 'text-d60';
  const cardSoft = isHirer ? 'bg-a10' : 'bg-d5/80';
  const iconChip = isHirer ? 'bg-wh text-a50' : 'bg-wh text-d60';
  const skillChip = isHirer ? 'bg-a10 text-a60' : 'bg-d5 text-d70';

  return (
    <motion.section variants={fadeUp} aria-label={title}>
      {!embedded ? (
        <div className="mb-2.5 flex items-start justify-between gap-2 px-0.5">
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 font-brand text-base font-bold text-i0">
              {mode === 'matched' ? (
                <Sparkles className={cn('h-4 w-4', accentIcon)} aria-hidden />
              ) : (
                <Briefcase className={cn('h-4 w-4', accentIcon)} aria-hidden />
              )}
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-0.5 font-body text-[11px] leading-snug text-i2">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onViewAll}
            className={cn(
              'flex min-h-11 shrink-0 items-center gap-0.5 font-body text-xs font-bold focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
              accentText,
            )}
          >
            {t('home.viewAll')}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      ) : null}

      <div className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {rows.map(({ job, matchedSkills, distanceKm }, index) => {
          const area =
            job.location?.city?.trim() ||
            job.location?.address?.trim() ||
            t('home.recommendedJobsAreaFallback');
          const chip = matchedSkills[0] || job.skillsRequired?.[0] || '';

          return (
            <motion.div
              key={job.id}
              role="button"
              tabIndex={0}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onViewJob(job.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onViewJob(job.id);
                }
              }}
              className="flex w-[220px] shrink-0 cursor-pointer snap-start flex-col overflow-hidden rounded-[28px] border border-line bg-wh text-left shadow-sm focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            >
              <div className={cn('flex items-center justify-between gap-2 px-3.5 py-2.5', cardSoft)}>
                <span
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-xl',
                    iconChip,
                  )}
                >
                  <Briefcase className="h-4 w-4" aria-hidden />
                </span>
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate font-brand text-xs font-extrabold text-g60">
                    {formatJobBudget(job.budget)}
                  </span>
                  <SaveButton target={{ kind: 'job', job }} variant="overlay" size="sm" />
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2 px-3.5 py-3">
                <p className="line-clamp-2 min-h-[2.5rem] font-brand text-[15px] font-bold leading-snug text-i0">
                  {job.title}
                </p>
                <p className="flex items-start gap-1 font-body text-[11px] text-i2">
                  <MapPin className={cn('mt-0.5 h-3 w-3 shrink-0', accentIcon)} aria-hidden />
                  <span className="line-clamp-1">
                    {area}
                    {distanceKm != null
                      ? ` · ${distanceKm < 10 ? distanceKm.toFixed(1) : Math.round(distanceKm)} km`
                      : ''}
                  </span>
                </p>
                {chip ? (
                  <span
                    className={cn(
                      'mt-auto inline-flex w-fit max-w-full truncate rounded-full px-2.5 py-1 font-body text-[10px] font-bold uppercase tracking-wide',
                      skillChip,
                    )}
                  >
                    {chip}
                  </span>
                ) : null}
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.section>
  );
};

export default HomeRecommendedJobs;
