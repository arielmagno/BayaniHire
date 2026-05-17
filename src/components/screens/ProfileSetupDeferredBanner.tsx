import { ChevronRight } from 'lucide-react';
import type { FC } from 'react';

interface ProfileSetupDeferredBannerProps {
  onPress: () => void;
  className?: string;
}

/** Sticky reminder for browse-only users (profileSetupDeferred). */
export const ProfileSetupDeferredBanner: FC<ProfileSetupDeferredBannerProps> = ({
  onPress,
  className = '',
}) => {
  return (
    <button
      type="button"
      onClick={onPress}
      className={`w-full text-left px-4 py-3 bg-gradient-to-r from-a10 to-g10 border-b border-a30/40 flex items-center gap-2 active:opacity-90 ${className}`}
    >
      <span className="font-body font-bold text-xs text-i0 flex-1 leading-snug">
        Incomplete profile — tapusin ang setup para sa message, booking, at post.
      </span>
      <ChevronRight className="w-5 h-5 text-a60 shrink-0" />
    </button>
  );
};
