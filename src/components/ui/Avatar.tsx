/**
 * Avatar Component (V2 — Brand 2026)
 *
 * Displays user avatar with fallback to initials or icon.
 * Supports optional `name` prop for auto-generated initials,
 * plus `online` and `verified` status indicators.
 */

import type { FC } from 'react';
import { Award, CheckCircle2, User } from 'lucide-react';
import { cn } from '../../lib/utils';

interface AvatarProps {
  src?: string;
  /** Used as alt text and to auto-generate initials when `initials` is not provided. */
  name?: string;
  initials?: string;
  accentColor?: string;
  size?: number;
  className?: string;
  alt?: string;
  /** Shows a green online dot */
  online?: boolean;
  /** Shows a Dagat verified check badge (identity verification) */
  verified?: boolean;
  /** Shows 100% profile-complete badge (Araw accent) — distinct from identity verified */
  profileComplete?: boolean;
}

function getInitials(name?: string): string | undefined {
  if (!name) return undefined;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return undefined;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

/**
 * Avatar with image, initials fallback, or user icon.
 */
export const Avatar: FC<AvatarProps> = ({
  src,
  name,
  initials,
  accentColor = 'var(--color-d60)',
  size = 48,
  className,
  alt,
  online,
  verified,
  profileComplete,
}) => {
  const s = `${size}px`;
  const fs = `${Math.round(size * 0.34)}px`;
  const resolvedInitials = initials ?? getInitials(name);
  const badgeSize = Math.round(size * 0.32);
  const badgeBorder = Math.max(2, Math.round(size * 0.05));

  const inner = src ? (
    <img
      src={src}
      alt={alt || name || 'Avatar'}
      className={cn('rounded-full object-cover flex-shrink-0 w-full h-full', className)}
      loading="lazy"
      decoding="async"
    />
  ) : (
    <div
      className="w-full h-full rounded-full flex items-center justify-center"
      style={{
        background:
          accentColor === 'var(--color-d60)'
            ? 'linear-gradient(145deg, color-mix(in srgb, var(--color-d60) 60%, transparent), var(--color-d60))'
            : accentColor,
        fontSize: fs,
        fontFamily: 'var(--font-brand)',
        fontWeight: 700,
        color: 'var(--color-wh)',
        letterSpacing: '.5px',
      }}
    >
      {resolvedInitials ?? <User size={size * 0.45} strokeWidth={1.8} color="var(--color-wh)" />}
    </div>
  );

  if (!online && !verified && !profileComplete) {
    return (
      <div
        className={cn('rounded-full flex-shrink-0 overflow-hidden', className)}
        style={{ width: s, height: s }}
      >
        {inner}
      </div>
    );
  }

  return (
    <div className="relative flex-shrink-0" style={{ width: s, height: s }}>
      <div className="rounded-full overflow-hidden w-full h-full">{inner}</div>

      {online && !verified && !profileComplete && (
        <span
          className="absolute bottom-0 right-0 rounded-full bg-pos border-wh"
          style={{
            width: badgeSize,
            height: badgeSize,
            borderWidth: badgeBorder,
          }}
        />
      )}

      {/* Profile complete (100%) — Araw badge, bottom-right */}
      {profileComplete && (
        <span
          className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full border-wh bg-g50"
          style={{
            width: badgeSize + 2,
            height: badgeSize + 2,
            borderWidth: badgeBorder,
          }}
          title="100% profile"
        >
          <Award
            style={{ width: badgeSize * 0.65, height: badgeSize * 0.65 }}
            className="text-wh"
            strokeWidth={2.5}
          />
        </span>
      )}

      {/* Identity verified — Dagat badge, top-right */}
      {verified && (
        <span
          className="absolute -top-0.5 -right-0.5 rounded-full bg-d60 border-wh flex items-center justify-center"
          style={{
            width: badgeSize + 2,
            height: badgeSize + 2,
            borderWidth: badgeBorder,
          }}
        >
          <CheckCircle2
            style={{ width: badgeSize * 0.65, height: badgeSize * 0.65 }}
            className="text-wh"
            strokeWidth={3}
          />
        </span>
      )}
    </div>
  );
};

interface AvatarGroupProps {
  avatars: Array<{
    src?: string;
    initials?: string;
    accentColor?: string;
  }>;
  size?: number;
  max?: number;
  className?: string;
}

/**
 * Avatar Group - Multiple overlapping avatars
 * Used for showing matched users, team members, etc.
 */
export const AvatarGroup: FC<AvatarGroupProps> = ({ avatars, size = 32, max = 4, className }) => {
  const visible = avatars.slice(0, max);
  const remaining = Math.max(0, avatars.length - max);
  const overlap = -size * 0.25; // 25% overlap

  return (
    <div className={cn('flex items-center', className)}>
      {visible.map((avatar, index) => (
        <div
          key={index}
          style={{
            marginLeft: index > 0 ? `${overlap}px` : 0,
            zIndex: visible.length - index,
          }}
          className="relative"
        >
          <Avatar {...avatar} size={size} className="border-2 border-wh" />
        </div>
      ))}

      {remaining > 0 && (
        <div
          style={{
            marginLeft: `${overlap}px`,
            zIndex: 0,
            width: `${size}px`,
            height: `${size}px`,
          }}
          className="relative flex items-center justify-center rounded-full 
                     bg-i3 border-2 border-wh text-wh font-brand font-bold text-xs"
        >
          +{remaining}
        </div>
      )}
    </div>
  );
};
