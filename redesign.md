# BayaniHire UI Redesign — Complete Integration Guide

> Stack: **React 19 · TypeScript · Firebase · Tailwind CSS · Framer Motion**
> This guide walks through integrating the v2.0 redesign into your existing VS Code project.

---

## STEP 1 — Install Required Packages

```bash
# Core UI packages (most already installed)
npm install lucide-react
npm install @radix-ui/react-dialog @radix-ui/react-slider @radix-ui/react-toast
npm install class-variance-authority clsx tailwind-merge
npm install zustand          # lightweight state management
npm install react-qr-code    # QR code generation for check-in feature
npm install geofirestore     # geolocation queries (Pasabog radius broadcast)
npm install react-spring     # alternative physics for swipe if needed
```

---

## STEP 2 — Update `tailwind.config.ts`

```typescript
// tailwind.config.ts
import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // ── BRAND FONTS ──────────────────────────────
      fontFamily: {
        brand: ['"Bricolage Grotesque"', 'sans-serif'],
        body: ['"Figtree"', 'sans-serif'],
      },

      // ── COLOR SYSTEM ─────────────────────────────
      colors: {
        // Dagat (Sea) — Primary
        d5: '#EBF9F7',
        d10: '#C4EDE9',
        d30: '#6DD4C9',
        d50: '#22BFB0',
        d60: '#12A898',
        d70: '#0D8073',
        d80: '#08574D',
        d90: '#042E29',
        // Apoy (Fire) — Urgency/Accent
        a10: '#FFE8DC',
        a30: '#FFAA82',
        a50: '#FF5F1F',
        a60: '#E54D0D',
        // Araw (Sun) — Premium/Gold
        g10: '#FEF4E0',
        g50: '#F0A500',
        g60: '#C88600',
        // Status
        pos: '#16A057',
        'pos-bg': '#E3F6ED',
        neg: '#D93025',
        'neg-bg': '#FCECEA',
        // Neutral (warm-tinted)
        bg: '#F5F2EE',
        i0: '#1A1209',
        i1: '#36291A',
        i2: '#7A6E63',
        i3: '#B5AFA8',
        line: '#E2DDD8',
      },

      // ── SPACING ───────────────────────────────────
      spacing: {
        'safe-bottom': 'env(safe-area-inset-bottom)',
        nav: '68px', // bottom nav height
        card: '852px', // phone frame height
      },

      // ── BORDER RADIUS ─────────────────────────────
      borderRadius: {
        card: '28px',
        modal: '20px',
      },

      // ── BOX SHADOW ────────────────────────────────
      boxShadow: {
        card: '0 12px 40px rgba(8,87,77,.16), 0 2px 8px rgba(0,0,0,.08)',
        button: '0 6px 22px rgba(12,168,152,.40)',
        apoy: '0 6px 20px rgba(255,95,31,.40)',
      },

      // ── KEYFRAMES ─────────────────────────────────
      keyframes: {
        'slide-up': {
          from: { transform: 'translateY(100%)' },
          to: { transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-ring': {
          '0%,100%': { boxShadow: '0 0 0 0 rgba(18,168,152,.4)' },
          '50%': { boxShadow: '0 0 0 14px rgba(18,168,152,0)' },
        },
        'confetti-fall': {
          '0%': { transform: 'translateY(-10px) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translateY(110vh) rotate(600deg)', opacity: '0' },
        },
        'heart-beat': {
          '0%,100%': { transform: 'scale(1)' },
          '40%': { transform: 'scale(1.3)' },
        },
      },
      animation: {
        'slide-up': 'slide-up .32s cubic-bezier(.25,.46,.45,.94) both',
        'fade-in': 'fade-in .3s ease both',
        'pulse-ring': 'pulse-ring 1.4s ease-in-out infinite',
        'heart-beat': 'heart-beat 1.2s ease-in-out infinite',
        confetti: 'confetti-fall var(--dur) var(--delay) infinite linear',
      },
    },
  },
  plugins: [],
} satisfies Config;
```

---

## STEP 3 — Update `src/styles/globals.css`

```css
/* src/styles/globals.css */
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700&family=Figtree:wght@400;500;600;700&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --color-d60: #12a898;
    --color-a50: #ff5f1f;
    --color-g50: #f0a500;
    --color-pos: #16a057;
    --color-neg: #d93025;
  }

  * {
    box-sizing: border-box;
  }

  html,
  body {
    font-family: 'Figtree', sans-serif;
    background: #f5f2ee;
    overscroll-behavior: none; /* prevent pull-to-refresh on mobile */
    -webkit-tap-highlight-color: transparent;
  }

  /* Hide scrollbar everywhere */
  ::-webkit-scrollbar {
    width: 0;
    height: 0;
  }

  /* Prevent iOS text size adjustment */
  html {
    -webkit-text-size-adjust: 100%;
  }

  /* Minimum touch target */
  button,
  [role='button'] {
    min-height: 44px;
    cursor: pointer;
  }

  /* Input font size >= 16px prevents iOS zoom */
  input,
  textarea,
  select {
    font-size: 16px;
  }
}

@layer components {
  .font-brand {
    font-family: 'Bricolage Grotesque', sans-serif;
  }
  .font-body {
    font-family: 'Figtree', sans-serif;
  }

  /* Safe area padding for bottom nav */
  .pb-safe {
    padding-bottom: env(safe-area-inset-bottom);
  }

  /* Card grab cursor */
  .card-grab {
    cursor: grab;
  }
  .card-grab:active {
    cursor: grabbing;
  }

  /* Gradient overlays used on swipe cards */
  .card-gradient {
    background: linear-gradient(
      to top,
      rgba(26, 18, 9, 0.97) 0%,
      rgba(26, 18, 9, 0.72) 52%,
      transparent 100%
    );
  }

  /* Tinder-style LIKE/PASS stamps */
  .stamp-like {
    @apply absolute top-16 left-4 rotate-[-14deg] border-[3px] border-white
           bg-pos text-white font-brand font-bold text-xl px-4 py-2 rounded-xl;
  }
  .stamp-pass {
    @apply absolute top-16 right-4 rotate-[14deg] border-[3px] border-white
           bg-neg text-white font-brand font-bold text-xl px-4 py-2 rounded-xl;
  }
}
```

---

## STEP 4 — Design Token Utility

```typescript
// src/lib/utils.ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format a number as Philippine Peso */
export function formatPHP(amount: number, period?: 'hr' | 'day' | 'project'): string {
  const formatted = new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 0,
  }).format(amount);
  return period ? `${formatted}/${period}` : formatted;
}

/** Haversine distance between two lat/lng points in km */
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
```

---

## STEP 5 — Logo Component (Custom SVG)

```typescript
// src/components/ui/Logo.tsx
import type { FC } from 'react';
import { cn } from '@/lib/utils';

interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  variant?: 'color' | 'white' | 'dark';
  className?: string;
}

export const LogoBadge: FC<{ size?: number }> = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" fill="none"
    xmlns="http://www.w3.org/2000/svg" aria-label="BayaniHire logo">
    {/* Badge background */}
    <rect width="40" height="40" rx="12" fill="#12A898"/>
    {/* B — vertical bar */}
    <rect x="11" y="9" width="4" height="22" rx="2" fill="white"/>
    {/* B — top bump */}
    <path d="M15 9H22C24.2 9 26 10.8 26 13C26 15.2 24.2 17 22 17H15V9Z" fill="white"/>
    <path d="M15 11H21.5C22.9 11 24 12.1 24 13.5C24 14.1 23.7 14.6 23.3 15H15V11Z"
      fill="#12A898"/>
    {/* B — bottom bump */}
    <path d="M15 17H22.5C25 17 27 19 27 21.5C27 24 25 26 22.5 26H15V17Z" fill="white"/>
    <path d="M15 19.5H22C23.4 19.5 24.5 20.6 24.5 22C24.5 23.4 23.4 24.5 22 24.5H15V19.5Z"
      fill="#12A898"/>
    {/* Apoy accent — verification/trust dot */}
    <circle cx="31" cy="10" r="6" fill="#FF5F1F"/>
    <path d="M28.5 10L30.3 11.8L33.5 8" stroke="white"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

export const Logo: FC<LogoProps> = ({
  size = 22, showWordmark = true, variant = 'color', className,
}) => {
  const textColor = variant === 'white' ? 'text-white' : 'text-i0';
  const accentColor = variant === 'white' ? 'text-a30' : 'text-a50';

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <LogoBadge size={size * 1.6} />
      {showWordmark && (
        <span className={cn('font-brand font-bold tracking-[-0.04em] leading-none', textColor)}
          style={{ fontSize: size }}>
          Bayani<span className={accentColor}>Hire</span>
        </span>
      )}
    </div>
  );
};
```

---

## STEP 6 — Shared UI Components

### Avatar (replaces emoji initials)

```typescript
// src/components/ui/Avatar.tsx
import type { FC } from 'react';
import { User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AvatarProps {
  src?: string;
  initials?: string;
  accentColor?: string;
  size?: number;
  className?: string;
}

export const Avatar: FC<AvatarProps> = ({
  src, initials, accentColor = '#12A898', size = 48, className,
}) => {
  const s = `${size}px`;
  const fs = `${Math.round(size * 0.34)}px`;

  if (src) {
    return (
      <img src={src} alt={initials ?? 'Avatar'}
        className={cn('rounded-full object-cover flex-shrink-0', className)}
        style={{ width: s, height: s }}
        loading="lazy" decoding="async"/>
    );
  }

  return (
    <div className={cn('rounded-full flex-shrink-0 flex items-center justify-center', className)}
      style={{
        width: s, height: s,
        background: `linear-gradient(145deg, ${accentColor}99, ${accentColor})`,
        fontSize: fs, fontFamily: '"Bricolage Grotesque", sans-serif',
        fontWeight: 700, color: '#fff', letterSpacing: '.5px',
      }}>
      {initials ?? <User size={size * 0.45} strokeWidth={1.8} color="#fff"/>}
    </div>
  );
};
```

### Verification Badge

```typescript
// src/components/ui/VerificationBadge.tsx
import type { FC } from 'react';
import { Shield, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

const TIERS = {
  1: { label: 'Verified',       color: 'bg-d50' },
  2: { label: 'ID Verified',    color: 'bg-d60' },
  3: { label: 'Certified Pro',  color: 'bg-d70' },
  4: { label: 'Fully Verified', color: 'bg-d80' },
} as const;

interface VerificationBadgeProps {
  tier: 1 | 2 | 3 | 4;
  size?: 'sm' | 'md';
  className?: string;
}

export const VerificationBadge: FC<VerificationBadgeProps> = ({
  tier, size = 'sm', className,
}) => {
  const { label, color } = TIERS[tier];
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 text-white rounded-full font-body font-semibold',
      color,
      size === 'sm' ? 'text-[9.5px] px-2 py-0.5' : 'text-xs px-2.5 py-1',
      className
    )}>
      <ShieldCheck size={size === 'sm' ? 10 : 12} strokeWidth={2.5}/>
      {label}
    </span>
  );
};
```

### BottomNav with Lucide Icons

```typescript
// src/components/navigation/BottomNav.tsx
import type { FC } from 'react';
import { Zap, Map, MessageCircle, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/hooks/useI18n';

type Tab = 'for-you' | 'komunidad' | 'matches' | 'profile';

interface BottomNavProps {
  active: Tab;
  onNavigate: (tab: Tab) => void;
  matchCount?: number;
}

const TABS = [
  { id: 'for-you'   as Tab, Icon: Zap,           labelKey: 'nav.forYou'    },
  { id: 'komunidad' as Tab, Icon: Map,            labelKey: 'nav.community' },
  { id: 'matches'   as Tab, Icon: MessageCircle,  labelKey: 'nav.matches'   },
  { id: 'profile'   as Tab, Icon: User,           labelKey: 'nav.profile'   },
];

export const BottomNav: FC<BottomNavProps> = ({ active, onNavigate, matchCount = 0 }) => {
  const { t } = useI18n();

  return (
    <nav className="absolute bottom-0 left-0 right-0 h-[68px] bg-white border-t border-line
                    flex items-center pb-safe z-50">
      {TABS.map(({ id, Icon, labelKey }) => {
        const isActive = active === id;
        const label = labelKey.split('.').reduce((o: any, k) => o[k], t) as string;

        return (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            aria-label={label}
            aria-current={isActive ? 'page' : undefined}
            className="flex-1 flex flex-col items-center gap-0.5 py-2 relative
                       transition-transform active:scale-95"
          >
            {/* Active indicator bar */}
            {isActive && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2
                               w-7 h-[3px] bg-d60 rounded-b-full"/>
            )}

            <Icon
              size={20}
              strokeWidth={isActive ? 2 : 1.8}
              className={cn(
                'transition-all duration-200',
                isActive ? 'text-d60 scale-110' : 'text-i3'
              )}
            />
            <span className={cn(
              'font-body text-[9.5px] tracking-wide transition-colors duration-200',
              isActive ? 'font-bold text-d60' : 'font-medium text-i2'
            )}>
              {label}
            </span>

            {/* Unread badge */}
            {id === 'matches' && matchCount > 0 && (
              <span className="absolute top-1.5 right-[calc(50%-20px)]
                               min-w-[16px] h-4 rounded-full bg-neg border-2 border-white
                               text-white font-body font-bold text-[9px]
                               flex items-center justify-center px-1">
                {matchCount > 9 ? '9+' : matchCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
```

---

## STEP 7 — Swipe Card with Framer Motion

```typescript
// src/components/cards/SwipeCard.tsx
import { type FC, useRef } from 'react';
import { motion, useMotionValue, useTransform, AnimatePresence } from 'framer-motion';
import { Heart, X, Star, MapPin, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/ui/Avatar';
import { VerificationBadge } from '@/components/ui/VerificationBadge';
import { formatPHP } from '@/lib/utils';
import type { Worker } from '@/types/worker';

interface SwipeCardProps {
  worker: Worker;
  stackIndex: number; // 0 = top card
  onSwipe: (workerId: string, direction: 'like' | 'pass') => void;
  onTap:   (worker: Worker) => void;
}

export const SwipeCard: FC<SwipeCardProps> = ({
  worker, stackIndex, onSwipe, onTap,
}) => {
  const isTop = stackIndex === 0;
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 0, 200], [-25, 0, 25]);
  const likeOpacity  = useTransform(x, [10, 100], [0, 1]);
  const passOpacity  = useTransform(x, [-100, -10], [1, 0]);
  const cardOpacity  = useTransform(x, [-300, 0, 300], [0, 1, 0]);

  const scale = [1, 0.956, 0.912][stackIndex] ?? 0.912;
  const yOffset = stackIndex * 12;

  function handleDragEnd(_: unknown, { offset, velocity }: { offset: { x: number }, velocity: { x: number }}) {
    const swipePower = Math.abs(offset.x) * velocity.x;
    if (swipePower > 10_000)       onSwipe(worker.id, 'like');
    else if (swipePower < -10_000) onSwipe(worker.id, 'pass');
  }

  return (
    <motion.div
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={handleDragEnd}
      onClick={isTop ? () => onTap(worker) : undefined}
      style={{
        x: isTop ? x : 0,
        rotate: isTop ? rotate : 0,
        opacity: isTop ? cardOpacity : 1,
        scale,
        y: -yOffset,
        zIndex: 10 - stackIndex,
      }}
      className={cn(
        'absolute inset-3.5 rounded-card bg-white overflow-hidden',
        'shadow-card select-none',
        isTop ? 'card-grab' : 'pointer-events-none',
      )}
    >
      {/* Hero area — worker photo or gradient avatar */}
      <div className="absolute inset-0"
        style={{ background: `radial-gradient(ellipse at 65% 28%, ${worker.accentColor}16, transparent 62%)` }}/>

      <div className="absolute top-[22%] left-0 right-0 flex justify-center">
        <Avatar
          src={worker.photoURL}
          initials={worker.initials}
          accentColor={worker.accentColor}
          size={130}
        />
      </div>

      {/* Skills chips — top left */}
      <div className="absolute top-4 left-3.5 flex flex-wrap gap-1.5">
        {worker.skills.slice(0, 2).map(skill => (
          <span key={skill}
            className="bg-white/90 text-d70 border border-d10 font-body font-semibold
                       text-[10.5px] px-2.5 py-0.5 rounded-full">
            {skill}
          </span>
        ))}
      </div>

      {/* Available badge — top right */}
      {worker.isAvailable && (
        <div className="absolute top-4 right-3.5 bg-pos text-white font-body font-bold
                        text-[10px] px-2.5 py-1 rounded-full flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-white"/>
          Available
        </div>
      )}

      {/* LIKE stamp */}
      {isTop && (
        <motion.div style={{ opacity: likeOpacity }}
          className="stamp-like pointer-events-none">
          <Heart size={18} strokeWidth={3} className="inline mr-1"/> LIKE
        </motion.div>
      )}

      {/* PASS stamp */}
      {isTop && (
        <motion.div style={{ opacity: passOpacity }}
          className="stamp-pass pointer-events-none">
          <X size={18} strokeWidth={3} className="inline mr-1"/> PASS
        </motion.div>
      )}

      {/* Info gradient overlay */}
      <div className="absolute bottom-0 left-0 right-0 card-gradient
                      pt-14 pb-5 px-4.5 rounded-b-card">
        {/* Name + Skill */}
        <div className="flex justify-between items-end mb-2">
          <div>
            <h2 className="font-brand font-bold text-[23px] text-white leading-tight">
              {worker.name.split(' ')[0]}, {worker.age}
            </h2>
            <p className="font-body font-medium text-[13px] text-d30 mt-0.5">
              {worker.skill}
            </p>
          </div>
          <VerificationBadge tier={worker.verificationTier as 1|2|3|4}/>
        </div>

        {/* Rating + Distance */}
        <div className="flex items-center gap-2.5 mb-2.5">
          <div className="flex items-center gap-1">
            <Star size={11} fill="#F0A500" color="#F0A500"/>
            <span className="font-body font-semibold text-[12px] text-white">{worker.rating}</span>
            <span className="font-body text-[11px] text-white/50">({worker.reviewCount})</span>
          </div>
          <span className="text-white/30 text-xs">·</span>
          <div className="flex items-center gap-1">
            <MapPin size={11} color="rgba(255,255,255,.65)" strokeWidth={2}/>
            <span className="font-body text-[12px] text-white/65">{worker.distance?.toFixed(1)} km</span>
          </div>
        </div>

        {/* Rate pill + Match score */}
        <div className="flex gap-2">
          <span className="font-body font-semibold text-[12px] text-g50
                           bg-g50/20 border border-g50/50 px-3 py-1 rounded-full">
            {formatPHP(worker.hourlyRate, 'hr')}
          </span>
          {worker.matchScore && (
            <span className="font-body text-[11px] text-white/70
                             bg-white/10 px-2.5 py-1 rounded-full">
              Match {worker.matchScore}%
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
};
```

---

## STEP 8 — Action Buttons (Tinder-style)

```typescript
// src/components/cards/SwipeActions.tsx
import type { FC } from 'react';
import { Heart, X, Star, RotateCcw } from 'lucide-react';
import { motion } from 'framer-motion';

interface SwipeActionsProps {
  onLike:   () => void;
  onPass:   () => void;
  onRewind?: () => void;
  onSuperLike?: () => void;
  disabled?: boolean;
}

export const SwipeActions: FC<SwipeActionsProps> = ({
  onLike, onPass, onRewind, onSuperLike, disabled,
}) => (
  <div className="flex items-center justify-center gap-5 pb-[82px] pt-3.5">
    {/* Pass */}
    <motion.button
      whileTap={{ scale: 0.88 }}
      onClick={onPass}
      disabled={disabled}
      aria-label="Pass"
      className="w-[58px] h-[58px] rounded-full bg-white border-[1.5px] border-neg
                 flex items-center justify-center shadow-[0_4px_18px_rgba(217,48,37,.26)]
                 disabled:opacity-40 transition-opacity"
    >
      <X size={24} color="#D93025" strokeWidth={2.5}/>
    </motion.button>

    {/* Rewind */}
    {onRewind && (
      <motion.button
        whileTap={{ scale: 0.88 }}
        onClick={onRewind}
        aria-label="Rewind"
        className="w-[46px] h-[46px] rounded-full bg-white border-[1.5px] border-i3
                   flex items-center justify-center"
      >
        <RotateCcw size={18} color="#B5AFA8" strokeWidth={2}/>
      </motion.button>
    )}

    {/* Super Like */}
    {onSuperLike && (
      <motion.button
        whileTap={{ scale: 0.88 }}
        onClick={onSuperLike}
        aria-label="Super Like"
        className="w-[46px] h-[46px] rounded-full bg-white border-[1.5px] border-g50
                   flex items-center justify-center shadow-[0_4px_14px_rgba(240,165,0,.28)]"
      >
        <Star size={20} color="#F0A500" strokeWidth={2}/>
      </motion.button>
    )}

    {/* Like */}
    <motion.button
      whileTap={{ scale: 0.88 }}
      onClick={onLike}
      disabled={disabled}
      aria-label="Like"
      className="w-[58px] h-[58px] rounded-full bg-gradient-to-br from-d50 to-d70
                 flex items-center justify-center shadow-button
                 disabled:opacity-40 transition-opacity"
    >
      <Heart size={24} color="white" strokeWidth={2.5}/>
    </motion.button>
  </div>
);
```

---

## STEP 9 — QR Check-in Component

```typescript
// src/components/features/QRCheckin/QRCheckin.tsx
import { type FC, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, MapPin, CheckCircle2, ArrowLeft, Shield } from 'lucide-react';
import QRCode from 'react-qr-code'; // npm install react-qr-code
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/ui/Avatar';
import { VerificationBadge } from '@/components/ui/VerificationBadge';
import type { Worker } from '@/types/worker';

interface QRCheckinProps {
  worker: Worker;
  jobId: string;
  type: 'start' | 'complete';
  onSuccess: () => void;
  onBack: () => void;
}

// The QR value encodes: jobId + workerId + type + timestamp
function buildQRPayload(jobId: string, workerId: string, type: string): string {
  return JSON.stringify({ jobId, workerId, type, ts: Date.now() });
}

export const QRCheckin: FC<QRCheckinProps> = ({
  worker, jobId, type, onSuccess, onBack,
}) => {
  const [phase, setPhase] = useState<'idle' | 'scanning' | 'done'>('idle');
  const qrValue = buildQRPayload(jobId, worker.id, type);

  const handleScan = useCallback(() => {
    setPhase('scanning');
    // In production: use a QR scanner library or camera API
    // For now, simulate scan + GPS validation
    setTimeout(() => {
      setPhase('done');
      setTimeout(onSuccess, 1800);
    }, 2200);
  }, [onSuccess]);

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 350, damping: 35 }}
      className="absolute inset-0 flex flex-col items-center overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #042E29 0%, #08574D 60%, #0D8073 100%)' }}
    >
      {/* Header */}
      <div className="w-full flex items-center gap-3 px-4 pt-14 pb-4">
        <button onClick={onBack}
          className="w-9 h-9 rounded-full bg-white/15 border border-white/25
                     flex items-center justify-center"
          aria-label="Back">
          <ArrowLeft size={18} color="white" strokeWidth={2}/>
        </button>
        <div className="flex-1">
          <h1 className="font-brand font-bold text-white text-[18px] leading-tight">
            {type === 'start' ? 'Scan to Begin Job' : 'Scan to Complete Job'}
          </h1>
          <p className="font-body text-white/60 text-xs mt-0.5">
            Both parties must be physically present
          </p>
        </div>
        <VerificationBadge tier={worker.verificationTier as 1|2|3|4}/>
      </div>

      {/* Worker strip */}
      <div className="mx-4 mb-6 w-[calc(100%-32px)]
                      bg-white/10 border border-white/15 rounded-2xl px-4 py-3
                      flex items-center gap-3">
        <Avatar src={worker.photoURL} initials={worker.initials}
          accentColor={worker.accentColor} size={44}/>
        <div className="flex-1">
          <p className="font-brand font-bold text-white text-[15px]">{worker.name}</p>
          <p className="font-body text-d30 text-[12px] mt-0.5">{worker.skill}</p>
        </div>
        {worker.isAvailable && (
          <div className="bg-pos text-white font-body font-bold text-[10px]
                          px-2.5 py-1 rounded-full flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-white"/>
            Available
          </div>
        )}
      </div>

      {/* QR Code Display */}
      <div className="relative mb-7">
        {/* Glow ring */}
        <AnimatePresence>
          {phase === 'scanning' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute -inset-4 rounded-3xl border-2 border-d50 animate-pulse-ring"/>
          )}
        </AnimatePresence>

        <div className="bg-white/95 rounded-[20px] p-4 shadow-[0_20px_60px_rgba(0,0,0,.4)]
                        relative overflow-hidden">
          <QRCode
            value={qrValue}
            size={176}
            fgColor="#042E29"
            bgColor="transparent"
            level="M"
          />

          {/* Scan line */}
          {phase === 'scanning' && (
            <motion.div
              animate={{ y: [0, 168, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
              className="absolute left-4 right-4 top-4 h-0.5
                         bg-gradient-to-r from-transparent via-d50 to-transparent
                         shadow-[0_0_8px_theme(colors.d50)]"
            />
          )}

          {/* Done overlay */}
          <AnimatePresence>
            {phase === 'done' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 rounded-[20px] bg-pos/95
                           flex flex-col items-center justify-center gap-2">
                <CheckCircle2 size={56} color="white" strokeWidth={1.8}/>
                <p className="font-brand font-bold text-white text-xl">
                  {type === 'start' ? 'Job Started!' : 'Job Complete!'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* GPS badge */}
      <div className="flex items-center gap-2 mb-7
                      bg-white/10 border border-white/15 rounded-full px-4 py-2">
        <MapPin size={14} color="rgba(255,255,255,.8)" strokeWidth={2}/>
        <span className="font-body font-medium text-[12px] text-white/80">
          {worker.location.city} · GPS confirmed
        </span>
        <Shield size={12} color="#22C98B" strokeWidth={2.5}/>
      </div>

      {/* CTA */}
      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={phase === 'idle' ? handleScan : undefined}
        disabled={phase !== 'idle'}
        className={cn(
          'w-[calc(100%-72px)] py-[18px] rounded-[18px]',
          'font-brand font-bold text-white text-[17px]',
          'transition-all duration-300',
          phase === 'idle'
            ? 'bg-gradient-to-r from-a50 to-a60 shadow-apoy active:scale-[.98]'
            : phase === 'scanning'
            ? 'bg-white/10'
            : 'bg-pos',
        )}>
        {phase === 'idle' && (
          <span className="flex items-center justify-center gap-2">
            <QrCode size={20} strokeWidth={2}/>
            {type === 'start' ? 'Scan to Start Job' : 'Scan to Complete Job'}
          </span>
        )}
        {phase === 'scanning' && '⏳ Scanning…'}
        {phase === 'done' && (
          <span className="flex items-center justify-center gap-2">
            <CheckCircle2 size={20} strokeWidth={2}/>
            {type === 'start' ? 'Job Started!' : 'Job Complete!'}
          </span>
        )}
      </motion.button>

      <p className="font-body text-[11px] text-white/45 mt-3.5 text-center px-10 leading-relaxed">
        Both parties scan to officially {type === 'start' ? 'begin' : 'complete'}.
        Job photo is captured automatically.
      </p>
    </motion.div>
  );
};
```

---

## STEP 10 — State Management (Zustand)

```typescript
// src/store/authStore.ts
import { create } from 'zustand';
import type { User } from 'firebase/auth';

interface AuthState {
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
}));

// src/store/settingsStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Language = 'en' | 'tl' | 'ceb';

interface SettingsState {
  language: Language;
  setLanguage: (lang: Language) => void;
  reduceMotion: boolean;
  highContrast: boolean;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'en',
      setLanguage: (language) => set({ language }),
      reduceMotion: false,
      highContrast: false,
    }),
    { name: 'bayanihire-settings' },
  ),
);
```

---

## STEP 11 — VS Code Workspace Settings

Save as `.vscode/settings.json`:

```json
{
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit",
    "source.organizeImports": "explicit"
  },
  "typescript.preferences.importModuleSpecifier": "non-relative",
  "typescript.tsdk": "node_modules/typescript/lib",
  "tailwindCSS.experimental.classRegex": [
    ["cn\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"],
    ["className\\s*=\\s*{[^}]*}\\s*", "\"([^\"]*)\""]
  ],
  "tailwindCSS.includeLanguages": {
    "typescript": "javascript",
    "typescriptreact": "javascript"
  },
  "github.copilot.chat.codeGeneration.instructions": [
    {
      "text": "Always use Lucide React icons (never emoji for UI). Use Bricolage Grotesque for headings and Figtree for body. Use Tailwind CSS with the BayaniHire design token colors (d60, a50, g50, etc). Use Framer Motion for animations. TypeScript strict mode — no any types."
    }
  ],
  "github.copilot.chat.reviewSelection.instructions": [
    {
      "text": "Check: Lucide icons used (no emoji for UI chrome), Tailwind design tokens (no hardcoded hex), TypeScript types explicit, Firebase listeners cleaned up in useEffect, touch targets 44px minimum, font-brand for headings and font-body for body text."
    }
  ],
  "files.associations": {
    "*.css": "tailwindcss"
  }
}
```

---

## STEP 12 — Lucide Icon Replacement Reference

| Old Emoji | Lucide Icon                    | Import         |
| --------- | ------------------------------ | -------------- |
| 🔧        | `Wrench`                       | `lucide-react` |
| ⚡        | `Zap`                          | `lucide-react` |
| 🗺        | `Map`                          | `lucide-react` |
| 💬        | `MessageCircle`                | `lucide-react` |
| 👤        | `User`                         | `lucide-react` |
| ♥ / ❤️    | `Heart`                        | `lucide-react` |
| ✕ / ✗     | `X`                            | `lucide-react` |
| ⭐        | `Star`                         | `lucide-react` |
| ↺         | `RotateCcw`                    | `lucide-react` |
| 📍        | `MapPin`                       | `lucide-react` |
| 📱        | `Smartphone`                   | `lucide-react` |
| 🔍        | `Search`                       | `lucide-react` |
| ✓ / ✔     | `Check`                        | `lucide-react` |
| ✅        | `CheckCircle2`                 | `lucide-react` |
| 🔒        | `Lock`                         | `lucide-react` |
| 🔐        | `Shield`                       | `lucide-react` |
| 📎        | `Paperclip`                    | `lucide-react` |
| 👑        | `Crown`                        | `lucide-react` |
| 🔔        | `Bell`                         | `lucide-react` |
| ⚙️        | `Settings`                     | `lucide-react` |
| 🌐        | `Globe`                        | `lucide-react` |
| 🏆        | `Trophy`                       | `lucide-react` |
| ⏱         | `Timer`                        | `lucide-react` |
| 🚗        | `Car`                          | `lucide-react` |
| ❄️        | `Snowflake`                    | `lucide-react` |
| 🪚        | `Scissors`                     | `lucide-react` |
| 🖌️        | `Paintbrush`                   | `lucide-react` |
| 📷        | `Camera`                       | `lucide-react` |
| 📤        | `Upload`                       | `lucide-react` |
| 📊        | `BarChart2`                    | `lucide-react` |
| ←         | `ArrowLeft` or `ChevronLeft`   | `lucide-react` |
| →         | `ArrowRight` or `ChevronRight` | `lucide-react` |
| 📲        | `QrCode`                       | `lucide-react` |
| ❓        | `HelpCircle`                   | `lucide-react` |
| ℹ️        | `Info`                         | `lucide-react` |
| ⚠️        | `AlertTriangle`                | `lucide-react` |
| 🔗        | `ExternalLink`                 | `lucide-react` |
| ✏️        | `Pencil`                       | `lucide-react` |

---

## Migration Order (Recommended)

1. ✅ Install packages + update tailwind.config.ts
2. ✅ Update globals.css (fonts, CSS variables)
3. ✅ Add `src/lib/utils.ts` (cn, formatPHP, distanceKm)
4. ✅ Create `src/components/ui/` primitives (Logo, Avatar, Badge, Button)
5. ✅ Create `src/components/navigation/BottomNav.tsx`
6. ✅ Refactor `SwipeCard` with Framer Motion drag + Lucide icons
7. ✅ Refactor `ProfileModal` with slide-up animation
8. ✅ Add `QRCheckin` feature component
9. ✅ Add `TrabahoTracker` feature component
10. ✅ Add `PasabogBroadcast` feature component
11. ✅ Add `SalamatTip` feature component
12. ✅ Setup Zustand stores (auth, settings, match)
13. ✅ Setup i18n (en, tl, ceb translation files)
14. ✅ Update all pages (ForYou, Komunidad, Matches, Chat, Profile, Pricing)
15. ✅ Add `.github/copilot-instructions.md`
16. ✅ Update `.vscode/settings.json`
