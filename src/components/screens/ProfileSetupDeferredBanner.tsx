import { AlertCircle, ChevronRight } from 'lucide-react';
import type { FC } from 'react';
import { useTranslation } from '../../context/TranslationContext';

interface ProfileSetupDeferredBannerProps {
  onPress: () => void;
  className?: string;
}

/** Sticky reminder for browse-only users (profileSetupDeferred). */
export const ProfileSetupDeferredBanner: FC<ProfileSetupDeferredBannerProps> = ({
  onPress,
  className = '',
}) => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onPress}
      className={`min-h-11 w-full text-left px-4 py-3 bg-wh border-b border-line flex items-center gap-2 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-inset ${className}`}
    >
      <AlertCircle className="h-5 w-5 shrink-0 text-a50" />
      <span className="font-body font-bold text-xs text-i0 flex-1 leading-snug">
        {t('completion.deferredBanner')}
      </span>
      <ChevronRight className="w-5 h-5 text-d60 shrink-0" />
    </button>
  );
};
