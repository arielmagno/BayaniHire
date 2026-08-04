/**
 * Location chip — shows the signed-in user's current area and opens the picker
 * to change it. On change, AuthContext.updateMyLocation propagates the new
 * location app-wide (home rails, card stack, matching distance all re-read it).
 */
import { ChevronDown, MapPin } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/TranslationContext';
import { cn } from '../../lib/utils';
import { LocationPickerSheet, type PickedLocation } from './LocationPickerSheet';
import { useSuccessToast } from './Toast';

export const LocationChip: React.FC<{ className?: string; variant?: 'light' | 'dark' }> = ({
  className,
  variant = 'light',
}) => {
  const { t } = useTranslation();
  const { profile, updateMyLocation } = useAuth();
  const successToast = useSuccessToast();
  const [open, setOpen] = useState(false);

  const label =
    profile?.location?.city?.trim() ||
    profile?.location?.address?.trim() ||
    t('location.setLocation');

  const handleSelect = async (loc: PickedLocation) => {
    await updateMyLocation(loc);
    successToast(t('location.updated'), t('location.updatedDesc'));
  };

  const tone =
    variant === 'dark'
      ? 'border-wh/25 bg-wh/10 text-wh hover:bg-wh/15'
      : 'border-line bg-wh text-i1 hover:bg-d5';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('location.updateTitle')}
        className={cn(
          'inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-full border px-3 font-body text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60',
          tone,
          className,
        )}
      >
        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
        <span className="truncate">{label}</span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
      </button>
      <LocationPickerSheet
        open={open}
        onClose={() => setOpen(false)}
        onSelect={handleSelect}
        currentLabel={profile?.location?.address || profile?.location?.city}
      />
    </>
  );
};

export default LocationChip;
