/**
 * ScreenSkeleton — soft, branded loading surfaces for tab/lazy loads.
 * Layout mirrors the live Home / Swipe / Messages / Profile chrome.
 */

import { motion } from 'framer-motion';
import React from 'react';
import { UI_TRANSITION, fadeIn } from '../../lib/motion';
import { cn } from '../../lib/utils';
import { Logo } from './Logo';

export type ScreenSkeletonVariant = 'home' | 'swipe' | 'messages' | 'profile' | 'generic';

interface ScreenSkeletonProps {
  variant?: ScreenSkeletonVariant;
  className?: string;
}

/** Top inset that clears status bar on phone + Chrome device toolbar. */
const SAFE_TOP =
  'pt-[max(44px,env(safe-area-inset-top,0px),var(--app-safe-top,0px))]';

function Bone({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden rounded-2xl bg-line/80',
        'before:absolute before:inset-0 before:-translate-x-full',
        'before:animate-[shimmer_1.4s_ease-in-out_infinite]',
        'before:bg-wh/45 before:blur-md',
        className,
      )}
    />
  );
}

/** HomeDashboard: Dagat hero + Logo/actions + search → 2 CTAs → 4 shortcuts → cards/rail */
function HomeSkeleton() {
  return (
    <div data-presence="operational" className="flex min-h-screen flex-col bg-bg pb-28 font-body">
      <div className={cn('bg-d70 px-5 pb-6 text-wh', SAFE_TOP)}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <Logo size={18} showWordmark variant="white" />
          <div className="flex shrink-0 items-center gap-2">
            <Bone className="h-11 w-11 rounded-full bg-wh/30" />
            <Bone className="h-11 w-11 rounded-full bg-wh/30" />
          </div>
        </div>

        <div className="min-w-0 space-y-2">
          <Bone className="h-3.5 w-24 rounded-full bg-wh/25" />
          <Bone className="h-7 w-40 rounded-xl bg-wh/35" />
          <Bone className="h-3.5 w-52 max-w-full rounded-full bg-wh/20" />
        </div>

        <Bone className="mt-4 h-11 w-full rounded-xl bg-wh/90" />
      </div>

      <div className="space-y-5 px-5 pt-5">
        {/* Primary CTAs — Apoy + white */}
        <div className="grid grid-cols-2 gap-3">
          <Bone className="h-[88px] rounded-[28px] bg-a50/35" />
          <Bone className="h-[88px] rounded-[28px] border border-line bg-wh" />
        </div>

        {/* Quick links heading + 4-up */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <Bone className="h-4 w-28 rounded-full" />
            <Bone className="h-4 w-16 rounded-full" />
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-[20px] border border-line bg-wh px-1.5 py-2.5"
              >
                <Bone className="h-10 w-10 rounded-xl bg-d5" />
                <Bone className="h-2.5 w-10 rounded-full" />
              </div>
            ))}
          </div>
        </div>

        {/* Attention / active work cards */}
        <Bone className="h-14 w-full rounded-[28px] border border-a30/30 bg-a10" />
        <div>
          <Bone className="mb-2 h-4 w-32 rounded-full" />
          <Bone className="h-[72px] w-full rounded-[28px] border border-line bg-wh" />
        </div>

        {/* Nearby / recommended horizontal rail */}
        <div>
          <Bone className="mb-2 h-4 w-36 rounded-full" />
          <div className="-mx-5 flex gap-3 overflow-hidden px-5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-[136px] shrink-0 overflow-hidden rounded-[28px] border border-line bg-wh"
              >
                <Bone className="aspect-square w-full rounded-none bg-d70/25" />
                <div className="space-y-1.5 p-2.5">
                  <Bone className="h-3 w-20 rounded-full" />
                  <Bone className="h-2.5 w-14 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <Bone className="h-20 w-full rounded-[28px] border border-line bg-wh" />
      </div>
    </div>
  );
}

/** CardStackView: dark BrandHeader + glass filters → tall card → circular action dock */
function SwipeSkeleton() {
  return (
    <div
      data-presence="immersive"
      className="relative flex min-h-screen flex-col overflow-hidden bg-d90 pb-28 font-body"
    >
      <div className={cn('w-full shrink-0 bg-d90', SAFE_TOP)}>
        <div className="flex items-center gap-3 px-4 pb-3.5">
          <Logo size={18} showWordmark variant="white" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Bone className="h-3 w-28 rounded-full bg-wh/20" />
          </div>
          <Bone className="h-11 w-11 rounded-full bg-wh/15" />
        </div>

        <div className="px-4 pb-3 pt-1">
          <div className="mb-2.5 flex items-center gap-2">
            <div className="flex flex-1 gap-1 rounded-2xl border border-wh/20 bg-wh/15 p-1">
              <Bone className="h-11 flex-1 rounded-xl bg-wh/90" />
              <Bone className="h-11 flex-1 rounded-xl bg-wh/10" />
              <Bone className="h-11 flex-1 rounded-xl bg-wh/10" />
            </div>
            <Bone className="h-11 w-11 rounded-2xl bg-wh/15" />
          </div>
          <div className="flex gap-2 overflow-hidden">
            <Bone className="h-8 w-20 rounded-full bg-wh/15" />
            <Bone className="h-8 w-24 rounded-full bg-wh/15" />
            <Bone className="h-8 w-16 rounded-full bg-wh/15" />
            <Bone className="h-8 w-14 rounded-full bg-wh/15" />
          </div>
        </div>
      </div>

      <div className="relative z-10 min-h-0 flex-1 px-3.5 pb-1 pt-2.5">
        <div className="relative h-full min-h-[360px] overflow-hidden rounded-[28px] bg-wh/12">
          <Bone className="absolute inset-0 rounded-[28px] bg-wh/10" />
          <div className="absolute inset-x-0 bottom-0 space-y-2 bg-gradient-to-t from-d90/90 to-transparent p-5 pt-16">
            <Bone className="h-6 w-44 rounded-xl bg-wh/30" />
            <div className="flex gap-2">
              <Bone className="h-7 w-20 rounded-full bg-wh/25" />
              <Bone className="h-7 w-24 rounded-full bg-wh/20" />
            </div>
            <Bone className="h-3.5 w-36 rounded-full bg-wh/15" />
          </div>
        </div>
      </div>

      <div
        className="flex shrink-0 items-center justify-center gap-5 px-8 pt-3"
        style={{ paddingBottom: 'calc(78px + env(safe-area-inset-bottom, 0px))' }}
      >
        <Bone className="h-[50px] w-[50px] rounded-full bg-wh/15" />
        <Bone className="h-[64px] w-[64px] rounded-full bg-neg/40" />
        <Bone className="h-[64px] w-[64px] rounded-full bg-a50/50" />
        <Bone className="h-[50px] w-[50px] rounded-full bg-wh/15" />
      </div>
    </div>
  );
}

/** MatchesList: BrandHeader → Active/Archived tabs → search → bordered 20px rows */
function MessagesSkeleton() {
  return (
    <div data-presence="operational" className="flex min-h-screen flex-col bg-bg font-body">
      <div className={cn('flex items-center gap-3 border-b border-line bg-wh px-4 pb-3.5', SAFE_TOP)}>
        <Logo size={18} showWordmark />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Bone className="h-3 w-40 max-w-full rounded-full" />
        </div>
        <Bone className="h-8 w-14 rounded-full border border-d10 bg-d5" />
        <Bone className="h-11 w-11 rounded-full" />
      </div>

      <div className="shrink-0 border-b border-line bg-wh px-5 py-3">
        <div className="flex gap-1 rounded-2xl bg-bg p-1">
          <Bone className="h-11 flex-1 rounded-xl bg-d60/80" />
          <Bone className="h-11 flex-1 rounded-xl bg-transparent" />
        </div>
      </div>

      <div className="shrink-0 border-b border-line bg-wh px-4 py-2.5">
        <Bone className="h-11 w-full rounded-2xl border border-line bg-bg" />
      </div>

      <div className="flex-1 space-y-1 overflow-hidden px-4 py-2 pb-28">
        <Bone className="mb-1 mt-1 h-3 w-24 rounded-full" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={cn(
              'flex items-center gap-3 rounded-[20px] border px-3.5 py-3 shadow-sm',
              i === 0 ? 'border-d30 bg-d5/50' : 'border-line bg-wh',
            )}
          >
            <Bone
              className={cn(
                'h-[46px] w-[46px] shrink-0 rounded-full',
                i === 0 ? 'bg-d60/25' : undefined,
              )}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Bone className="h-3.5 w-28 rounded-full" />
              <Bone className="h-3 w-44 max-w-full rounded-full" />
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <Bone className="h-2.5 w-8 rounded-full" />
              {i === 0 ? <Bone className="h-5 w-5 rounded-full bg-d60/70" /> : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** UnifiedProfile (own): soft role hero + Logo/icons + avatar → hub → pill tabs → dashboard */
function ProfileSkeleton() {
  return (
    <div data-presence="operational" className="flex min-h-screen flex-col bg-bg pb-28 font-body">
      <header className="border-b border-line bg-wh">
        <div className="relative bg-d30">
          <div
            className="relative z-10 flex items-center gap-2 px-4 pb-2"
            style={{ paddingTop: 'max(12px, env(safe-area-inset-top))' }}
          >
            <div className="min-w-0 flex-1">
              <Logo size={20} showWordmark showTagline={false} />
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Bone className="h-11 w-11 rounded-xl border border-d90/15 bg-wh/40" />
              <Bone className="h-11 w-11 rounded-xl border border-d90/15 bg-wh/40" />
              <Bone className="h-11 w-11 rounded-xl border border-d90/15 bg-wh/40" />
            </div>
          </div>

          <div className="flex items-end gap-4 px-5 pb-4 pt-2">
            <Bone className="h-[88px] w-[88px] shrink-0 rounded-full border-4 border-wh bg-wh/50" />
            <div className="min-w-0 flex-1 space-y-2 pb-1">
              <Bone className="h-7 w-40 rounded-xl bg-d90/20" />
              <Bone className="h-3.5 w-32 rounded-full bg-d90/15" />
              <div className="flex flex-wrap gap-2">
                <Bone className="h-7 w-20 rounded-full bg-d60/50" />
                <Bone className="h-7 w-16 rounded-full bg-wh" />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-2.5 px-5 pb-4 pt-3">
          <Bone className="h-3.5 w-44 rounded-full" />
          <Bone className="h-3.5 w-28 rounded-full" />
          <Bone className="h-11 w-full rounded-[20px] border border-line bg-bg" />
        </div>
      </header>

      <div className="mt-5 space-y-4 px-5">
        {/* ProfileCommandHub-style block */}
        <div className="space-y-3 rounded-[28px] border border-line bg-wh p-4 shadow-sm">
          <div className="grid grid-cols-2 gap-3">
            <Bone className="h-16 rounded-2xl bg-d60/25" />
            <Bone className="h-16 rounded-2xl bg-a50/25" />
          </div>
          <Bone className="h-14 w-full rounded-2xl" />
        </div>

        {/* Sticky pill tabs */}
        <div className="-mx-5 flex gap-2 overflow-hidden border-b border-line/40 bg-wh/95 px-5 py-3">
          <Bone className="h-9 w-20 rounded-full bg-d70/80" />
          <Bone className="h-9 w-20 rounded-full" />
          <Bone className="h-9 w-20 rounded-full" />
          <Bone className="h-9 w-16 rounded-full" />
        </div>

        {/* DashboardTab body */}
        <div className="grid grid-cols-2 gap-3">
          <Bone className="h-24 rounded-2xl bg-d60/30" />
          <Bone className="h-24 rounded-2xl bg-a50/30" />
        </div>
        <Bone className="h-28 w-full rounded-[28px] border border-line bg-wh" />
        <Bone className="h-36 w-full rounded-[28px] border border-line bg-wh" />
      </div>
    </div>
  );
}

function GenericSkeleton() {
  return (
    <div
      data-presence="operational"
      className={cn('flex min-h-screen flex-col gap-4 bg-bg px-5 pb-28 font-body', SAFE_TOP)}
    >
      <Logo size={18} showWordmark />
      <Bone className="h-8 w-40 rounded-xl" />
      <Bone className="h-4 w-56 rounded-full" />
      <Bone className="h-32 w-full rounded-[28px]" />
      <Bone className="h-24 w-full rounded-[28px]" />
      <Bone className="h-24 w-full rounded-[28px]" />
    </div>
  );
}

const VARIANT_MAP: Record<ScreenSkeletonVariant, React.FC> = {
  home: HomeSkeleton,
  swipe: SwipeSkeleton,
  messages: MessagesSkeleton,
  profile: ProfileSkeleton,
  generic: GenericSkeleton,
};

export const ScreenSkeleton: React.FC<ScreenSkeletonProps> = ({
  variant = 'generic',
  className,
}) => {
  const Body = VARIANT_MAP[variant] ?? GenericSkeleton;
  return (
    <motion.div
      className={cn('w-full', className)}
      variants={fadeIn}
      initial="hidden"
      animate="show"
      exit="hidden"
      transition={UI_TRANSITION}
      aria-busy="true"
      aria-label="Loading"
    >
      <Body />
    </motion.div>
  );
};

export default ScreenSkeleton;
