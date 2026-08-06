/**
 * Reusable location picker bottom-sheet.
 *
 * Search PH places or use device GPS, then hand back { lat, lng, address }.
 * Callers (Home, Profile) pass this to AuthContext.updateMyLocation so the new
 * location propagates app-wide (home rails, card stack, matching distance).
 */
import { AnimatePresence, motion } from 'framer-motion';
import { LocateFixed, Loader2, MapPin, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import type { PlaceSuggestion } from '../../lib/phLocationSearch';
import { reverseGeocodePhilippines, searchPhilippinePlaces } from '../../lib/phLocationSearch';
import { SHEET_TRANSITION } from '../../lib/motion';

export interface PickedLocation {
  lat: number;
  lng: number;
  address: string;
}

interface LocationPickerSheetProps {
  open: boolean;
  onClose: () => void;
  onSelect: (location: PickedLocation) => void | Promise<void>;
  /** Current location label to show as context. */
  currentLabel?: string;
}

export const LocationPickerSheet: React.FC<LocationPickerSheetProps> = ({
  open,
  onClose,
  onSelect,
  currentLabel,
}) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [committingKey, setCommittingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const GPS_KEY = '__gps__';

  // Reset transient state whenever the sheet closes.
  useEffect(() => {
    if (!open) {
      setQuery('');
      setSuggestions([]);
      setError(null);
    }
  }, [open]);

  // Debounced place search.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const tid = window.setTimeout(async () => {
      try {
        const rows = await searchPhilippinePlaces(q);
        if (!cancelled) setSuggestions(rows);
      } catch {
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(tid);
    };
  }, [query]);

  const commit = async (loc: PickedLocation, key: string) => {
    setCommittingKey(key);
    setSaving(true);
    try {
      await onSelect(loc);
      onClose();
    } finally {
      setSaving(false);
      setCommittingKey(null);
    }
  };

  const useCurrentLocation = () => {
    if (!('geolocation' in navigator)) {
      setError(t('location.gpsErrorDesc'));
      return;
    }
    setError(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        let address = '';
        try {
          address = (await reverseGeocodePhilippines(lat, lng)) ?? '';
        } catch {
          /* keep empty */
        }
        setLocating(false);
        void commit({ lat, lng, address }, GPS_KEY);
      },
      () => {
        setLocating(false);
        setError(t('location.gpsErrorDesc'));
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const busy = saving || locating;

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            if (!saving) onClose();
          }}
          className="fixed inset-0 z-[1100] flex items-end justify-center bg-i0/60"
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SHEET_TRANSITION}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-wh shadow-toast"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4">
              <div className="min-w-0">
                <h2 className="font-brand text-lg font-extrabold text-i0">
                  {t('location.updateTitle')}
                </h2>
                {currentLabel ? (
                  <p className="mt-0.5 truncate font-body text-xs text-i2">{currentLabel}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                aria-label={t('settings.close')}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-i2 hover:bg-d5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 disabled:opacity-40"
              >
                <X size={18} aria-hidden />
              </button>
            </div>

            <div className="shrink-0 space-y-3 px-5 pt-4">
              <div className="flex h-14 items-center gap-2 rounded-xl border-2 border-line bg-bg px-4 focus-within:border-d60 focus-within:ring-2 focus-within:ring-d10">
                <Search className="h-5 w-5 shrink-0 text-i3" aria-hidden />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="words"
                  enterKeyHint="search"
                  placeholder={t('location.searchPlaceholder')}
                  className="flex-1 bg-transparent font-body text-[16px] text-i0 outline-none placeholder:text-i3"
                />
                {searching ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-i3" aria-hidden />
                ) : null}
              </div>

              <button
                type="button"
                onClick={useCurrentLocation}
                disabled={busy}
                className="flex min-h-12 w-full items-center gap-2.5 rounded-xl border-2 border-d60 bg-d5/50 px-4 font-body text-sm font-bold text-d60 active:scale-[0.99] transition-transform disabled:opacity-50"
              >
                {locating || committingKey === GPS_KEY ? (
                  <Loader2 className="h-5 w-5 shrink-0 animate-spin" aria-hidden />
                ) : (
                  <LocateFixed className="h-5 w-5 shrink-0" aria-hidden />
                )}
                {committingKey === GPS_KEY
                  ? t('location.updating')
                  : locating
                    ? t('location.locating')
                    : t('location.useCurrent')}
              </button>

              {error ? (
                <p className="font-body text-xs font-semibold text-neg">{error}</p>
              ) : null}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
              {searching && suggestions.length === 0 && !saving ? (
                <div className="flex items-center justify-center gap-2 py-6 text-i3">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  <span className="font-body text-sm">{t('location.searching')}</span>
                </div>
              ) : null}
              {suggestions.map((s) => {
                const rowKey = `${s.lat.toFixed(4)},${s.lng.toFixed(4)},${s.label}`;
                const committing = committingKey === rowKey;
                return (
                  <button
                    key={rowKey}
                    type="button"
                    disabled={busy}
                    onClick={() => void commit({ lat: s.lat, lng: s.lng, address: s.label }, rowKey)}
                    className="flex min-h-12 w-full items-center gap-3 border-b border-line/70 px-1 py-2.5 text-left last:border-0 disabled:opacity-50"
                  >
                    {committing ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-d60" aria-hidden />
                    ) : (
                      <MapPin className="h-4 w-4 shrink-0 text-i3" aria-hidden />
                    )}
                    <span className="flex-1 font-body text-sm text-i0">{s.label}</span>
                    {committing ? (
                      <span className="font-body text-xs font-semibold text-d60">
                        {t('location.updating')}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};

export default LocationPickerSheet;
