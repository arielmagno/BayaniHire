/**
 * ScreenSkeleton — soft, branded loading surfaces for tab/lazy loads.
 * Blocks never overlap: header and body are stacked with clear gaps.
 */

import { motion } from 'framer-motion';
import React from 'react';
import { EASE_OUT, fadeIn } from '../../lib/motion';
import { cn } from '../../lib/utils';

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

function HomeSkeleton() {
  return (
    <div data-presence="operational" className="flex min-h-screen flex-col bg-bg pb-28">
      <div className={cn('bg-d70 px-5 pb-6', SAFE_TOP)}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">
            <Bone className="h-3.5 w-28 rounded-full bg-wh/25" />
            <Bone className="h-7 w-44 rounded-xl bg-wh/30" />
            <Bone className="h-3.5 w-52 rounded-full bg-wh/20" />
          </div>
          <Bone className="h-11 w-11 rounded-full bg-wh/25" />
        </div>
        <Bone className="mt-5 h-12 w-full rounded-2xl bg-wh/25" />
      </div>

      <div className="flex flex-col gap-4 px-5 pt-5">
        <div className="grid grid-cols-2 gap-3">
          <Bone className="h-24 rounded-2xl bg-a50/20" />
          <Bone className="h-24 rounded-2xl" />
        </div>
        <Bone className="h-24 w-full rounded-2xl" />
        <Bone className="h-16 w-full rounded-2xl" />
        <div className="flex gap-3 overflow-hidden">
          {[0, 1, 2].map((i) => (
            <Bone key={i} className="h-36 w-32 shrink-0 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

function SwipeSkeleton() {
  return (
    <div data-presence="immersive" className="relative flex min-h-screen flex-col overflow-hidden bg-d90 pb-28">
      <div className={cn('flex items-center justify-between px-4 pb-3', SAFE_TOP)}>
        <Bone className="h-10 w-10 rounded-full bg-wh/15" />
        <div className="flex gap-2">
          <Bone className="h-9 w-24 rounded-full bg-wh/15" />
          <Bone className="h-9 w-24 rounded-full bg-wh/15" />
        </div>
      </div>
      <div className="mx-3 mb-4 flex-1">
        <Bone className="h-full min-h-[420px] w-full rounded-[28px] bg-wh/12" />
      </div>
      <div className="flex items-center justify-center gap-4 px-8 pb-6">
        <Bone className="h-14 w-14 rounded-full bg-wh/15" />
        <Bone className="h-16 w-16 rounded-full bg-wh/20" />
        <Bone className="h-14 w-14 rounded-full bg-wh/15" />
      </div>
    </div>
  );
}

function MessagesSkeleton() {
  return (
    <div data-presence="operational" className="flex min-h-screen flex-col bg-bg pb-28">
      <div className={cn('space-y-3 border-b border-line bg-wh px-4 pb-4', SAFE_TOP)}>
        <div className="flex items-center gap-3">
          <Bone className="h-8 w-28 rounded-xl" />
          <div className="flex-1" />
          <Bone className="h-10 w-10 rounded-full" />
        </div>
        <Bone className="h-11 w-full rounded-2xl" />
        <div className="flex gap-2">
          <Bone className="h-8 w-20 rounded-full" />
          <Bone className="h-8 w-24 rounded-full" />
        </div>
      </div>

      <div className="flex flex-col gap-1 px-2 pt-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded-2xl px-3 py-3.5"
          >
            <Bone className="h-12 w-12 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Bone className="h-3.5 w-32 rounded-full" />
              <Bone className="h-3 w-48 max-w-full rounded-full" />
            </div>
            <Bone className="h-3 w-10 shrink-0 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div data-presence="operational" className="flex min-h-screen flex-col bg-bg pb-28">
      <div className={cn('bg-d70 px-5 pb-6', SAFE_TOP)}>
        <div className="flex items-center gap-4">
          <Bone className="h-20 w-20 shrink-0 rounded-full bg-wh/25" />
          <div className="flex flex-1 flex-col gap-2.5">
            <Bone className="h-6 w-40 rounded-xl bg-wh/30" />
            <Bone className="h-3.5 w-28 rounded-full bg-wh/20" />
            <Bone className="h-3.5 w-36 rounded-full bg-wh/20" />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 px-4 pt-5">
        <div className="grid grid-cols-3 gap-2">
          <Bone className="h-16 rounded-2xl" />
          <Bone className="h-16 rounded-2xl" />
          <Bone className="h-16 rounded-2xl" />
        </div>
        <Bone className="h-12 w-full rounded-2xl" />
        <Bone className="h-40 w-full rounded-2xl" />
        <Bone className="h-28 w-full rounded-2xl" />
      </div>
    </div>
  );
}

function GenericSkeleton() {
  return (
    <div data-presence="operational" className={cn('flex min-h-screen flex-col gap-4 bg-bg px-5 pb-28', SAFE_TOP)}>
      <Bone className="h-8 w-40 rounded-xl" />
      <Bone className="h-4 w-56 rounded-full" />
      <Bone className="h-32 w-full rounded-2xl" />
      <Bone className="h-24 w-full rounded-2xl" />
      <Bone className="h-24 w-full rounded-2xl" />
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
      transition={{ duration: 0.28, ease: EASE_OUT }}
      aria-busy="true"
      aria-label="Loading"
    >
      <Body />
    </motion.div>
  );
};

export default ScreenSkeleton;
