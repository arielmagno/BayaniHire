import { motion } from 'framer-motion';
import { Check, Lock, Zap } from 'lucide-react';
import React, { useEffect, useMemo } from 'react';
import { useMatch } from '../../context/MatchContext';
import { formatPublicDisplayName } from '../../lib/profileDisplayName';
import { getInitials } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import { Button } from '../ui';
import { LogoBadge } from '../ui/Logo';

interface SeeWhoLikedYouProps {
  /** All loaded profiles, used to resolve liker id → profile. */
  profiles: UserProfile[];
  onViewProfile: (profileId: string) => void;
  onUpgrade: () => void;
}

export const SeeWhoLikedYou: React.FC<SeeWhoLikedYouProps> = ({
  profiles,
  onViewProfile,
  onUpgrade,
}) => {
  const { usersWhoLikedYou, loadUsersWhoLikedYou, capabilities } = useMatch();

  useEffect(() => {
    void loadUsersWhoLikedYou();
  }, [loadUsersWhoLikedYou]);

  const byId = useMemo(() => {
    const map: Record<string, UserProfile> = {};
    for (const p of profiles) map[p.id] = p;
    return map;
  }, [profiles]);

  const likers = useMemo(
    () => usersWhoLikedYou.map((id) => byId[id]).filter((p): p is UserProfile => Boolean(p)),
    [usersWhoLikedYou, byId],
  );

  const likeCount = usersWhoLikedYou.length;
  const unlocked = capabilities.seeWhoLikedYou;

  return (
    <div data-presence="value" className="min-h-screen bg-g10 p-6 font-body text-i0">
      <motion.div
        className="mx-auto max-w-md"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="mb-8 mt-12 text-center">
          <LogoBadge size={40} className="mx-auto mb-4" />
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-g50 shadow-premium">
            <Zap className="h-10 w-10 text-wh" />
          </div>
          <h1 className="mb-2 font-brand text-[34px] font-extrabold tracking-[-0.04em] text-i0">
            {likeCount} {likeCount === 1 ? 'Like' : 'Likes'}
          </h1>
          <p className="text-[17px] text-i2">See who's interested in working with you</p>
        </div>

        {likeCount === 0 ? (
          <div className="rounded-[28px] border border-line bg-wh p-8 text-center shadow-sm">
            <p className="font-body text-sm text-i2">
              No likes yet — keep swiping and check back soon.
            </p>
          </div>
        ) : unlocked ? (
          /* ── Premium: real likers, tap to view/connect ── */
          <div className="grid grid-cols-3 gap-3">
            {likers.map((p, index) => {
              const photo = p.photoURL;
              return (
                <motion.button
                  key={p.id}
                  type="button"
                  onClick={() => onViewProfile(p.id)}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.04 }}
                  className="relative aspect-[3/4] overflow-hidden rounded-[20px] border border-line bg-bg text-left shadow-sm transition-transform active:scale-95"
                >
                  {photo ? (
                    <img src={photo} alt={p.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-d5 font-brand text-2xl font-bold text-d60">
                      {getInitials(p.name)}
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-i0/80 to-transparent p-2">
                    <p className="truncate font-body text-[11px] font-bold text-wh">
                      {formatPublicDisplayName(p.name)}
                    </p>
                  </div>
                </motion.button>
              );
            })}
          </div>
        ) : (
          /* ── Free: blurred teaser + upgrade ── */
          <>
            <div className="mb-8 grid grid-cols-3 gap-3">
              {likers.slice(0, 9).map((p, index) => (
                <motion.div
                  key={p.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className="relative aspect-[3/4] overflow-hidden rounded-[28px] border border-line bg-bg shadow-sm"
                >
                  {p.photoURL ? (
                    <img
                      src={p.photoURL}
                      alt=""
                      aria-hidden
                      className="h-full w-full object-cover"
                      style={{ filter: 'blur(20px)' }}
                    />
                  ) : (
                    <div className="h-full w-full bg-d10" />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-i0/35">
                    <Lock className="h-8 w-8 text-wh" />
                  </div>
                </motion.div>
              ))}
            </div>
            {likeCount > 9 && (
              <p className="mb-6 text-center text-sm text-i2">+ {likeCount - 9} more</p>
            )}

            <div className="mb-6 rounded-[28px] border border-line bg-wh p-6 shadow-sm">
              <h3 className="mb-4 font-brand text-[17px] font-bold text-i0">With BayaniPro:</h3>
              <div className="space-y-3">
                {['See everyone who liked you', 'Match faster with priority placement', 'Unlimited likes and no daily limits'].map(
                  (line) => (
                    <div key={line} className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-pos-light">
                        <Check className="h-4 w-4 text-wh" strokeWidth={3} />
                      </div>
                      <p className="text-sm text-i1">{line}</p>
                    </div>
                  ),
                )}
              </div>
            </div>

            <Button
              size="lg"
              fullWidth
              onClick={onUpgrade}
              icon={<Zap className="h-5 w-5" />}
              className="min-h-11 rounded-2xl bg-a50 text-[17px] font-bold text-wh shadow-apoy hover:bg-a60"
            >
              Upgrade to unlock
            </Button>
            <p className="mt-4 text-center text-xs text-i2">Cancel anytime • No commitments</p>
          </>
        )}
      </motion.div>
    </div>
  );
};
