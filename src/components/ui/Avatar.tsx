/**
 * Avatar Component (V2)
 *
 * Displays user avatar with fallback to initials or icon
 */

import type { FC } from 'react';
import { User } from 'lucide-react';
import { cn } from '../../lib/utils';

interface AvatarProps {
  src?: string;
  initials?: string;
  accentColor?: string;
  size?: number;
  className?: string;
  alt?: string;
}

/**
 * Avatar with image, initials fallback, or user icon
 */
export const Avatar: FC<AvatarProps> = ({
  src,
  initials,
  accentColor = '#12A898',
  size = 48,
  className,
  alt,
}) => {
  const s = `${size}px`;
  const fs = `${Math.round(size * 0.34)}px`;

  // If image URL provided, show image
  if (src) {
    return (
      <img
        src={src}
        alt={alt || initials || 'Avatar'}
        className={cn('rounded-full object-cover flex-shrink-0', className)}
        style={{ width: s, height: s }}
        loading="lazy"
        decoding="async"
      />
    );
  }

  // Otherwise show gradient circle with initials or user icon
  return (
    <div
      className={cn('rounded-full flex-shrink-0 flex items-center justify-center', className)}
      style={{
        width: s,
        height: s,
        background: `linear-gradient(145deg, ${accentColor}99, ${accentColor})`,
        fontSize: fs,
        fontFamily: '"Bricolage Grotesque", sans-serif',
        fontWeight: 700,
        color: '#fff',
        letterSpacing: '.5px',
      }}
    >
      {initials ?? <User size={size * 0.45} strokeWidth={1.8} color="#fff" />}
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
          <Avatar {...avatar} size={size} className="border-2 border-white" />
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
                     bg-i3 border-2 border-white text-white font-brand font-bold text-xs"
        >
          +{remaining}
        </div>
      )}
    </div>
  );
};
