import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type { PlaceSuggestion } from '../../lib/phLocationSearch';
import { reverseGeocodePhilippines, searchPhilippinePlaces } from '../../lib/phLocationSearch';
import { LocationMapPreview } from '../ui/LocationMapPreview';
import { LogoBadge } from '../ui/Logo';

interface OnboardingLocationProps {
  onFinish: (location: { latitude: number; longitude: number; address: string }) => void;
}

const DEFAULT_LAT = 10.3157;
const DEFAULT_LNG = 123.8854;

export const OnboardingLocation: React.FC<OnboardingLocationProps> = ({ onFinish }) => {
  const [lat, setLat] = useState(DEFAULT_LAT);
  const [lng, setLng] = useState(DEFAULT_LNG);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [reverseBusy, setReverseBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const blurTimer = useRef<number | null>(null);
  const reverseTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (blurTimer.current) window.clearTimeout(blurTimer.current);
      if (reverseTimer.current) window.clearTimeout(reverseTimer.current);
    };
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }

    const t = window.setTimeout(() => {
      void (async () => {
        setSearching(true);
        const rows = await searchPhilippinePlaces(q);
        setSuggestions(rows);
        setSearching(false);
        setOpen(rows.length > 0);
      })();
    }, 380);
    return () => clearTimeout(t);
  }, [query]);

  const applyMapCoordinates = (nextLat: number, nextLng: number) => {
    setLat(nextLat);
    setLng(nextLng);
    if (reverseTimer.current) window.clearTimeout(reverseTimer.current);
    setReverseBusy(true);
    reverseTimer.current = window.setTimeout(() => {
      void (async () => {
        try {
          const label = await reverseGeocodePhilippines(nextLat, nextLng);
          const resolved = label?.trim() || `${nextLat.toFixed(4)}, ${nextLng.toFixed(4)}`;
          setQuery(resolved);
        } finally {
          setReverseBusy(false);
        }
      })();
    }, 420);
  };

  const selectPlace = (place: PlaceSuggestion) => {
    if (reverseTimer.current) window.clearTimeout(reverseTimer.current);
    setReverseBusy(false);
    setLat(place.lat);
    setLng(place.lng);
    setQuery(place.label.trim());
    setOpen(false);
  };

  const handleContinue = () => {
    const address = query.trim() || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    onFinish({ latitude: lat, longitude: lng, address });
  };

  const canContinue = query.trim().length > 0;

  return (
    <div data-presence="immersive" className="min-h-screen bg-d90 flex flex-col p-5 pb-28 font-body">
      <LogoBadge size={36} variant="white" className="mx-auto mb-4" />
      <div className="mb-5">
        <div className="flex items-center justify-center gap-2">
          <div className="w-2 h-2 rounded-full bg-a40" />
          <div className="w-2 h-2 rounded-full bg-a40" />
          <div className="w-6 h-2 rounded-full bg-a40" />
        </div>
        <p className="text-center text-sm text-wh/65 font-body mt-2">Step 3 of 3</p>
      </div>

      <motion.div
        className="text-center mb-5"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="font-brand text-2xl font-extrabold tracking-[-0.02em] text-wh mb-1">
          Where is your job / where are you located?
        </h1>
        <p className="font-body text-sm text-wh/70">
          Choose on the map or type — the pin and text field should match.
        </p>
      </motion.div>

      <div className="max-w-md mx-auto w-full flex-1 flex flex-col gap-5">
        <div className="relative rounded-[28px] border border-wh/15 bg-[var(--presence-surface)] p-4">
          <label className="block font-body text-sm font-bold text-wh mb-2">
            Location * <span className="font-normal text-wh/55">(auto from map / GPS)</span>
          </label>
          <input
            type="text"
            value={query}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="words"
            enterKeyHint="search"
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              if (blurTimer.current) window.clearTimeout(blurTimer.current);
              if (suggestions.length > 0) setOpen(true);
            }}
            onBlur={() => {
              blurTimer.current = window.setTimeout(() => setOpen(false), 180);
            }}
            placeholder="e.g. Lahug, Cebu City — with auto-complete"
            className="w-full px-4 py-3.5 min-h-14 bg-wh border-2 border-line rounded-xl font-body text-base text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none focus-visible:ring-2 focus-visible:ring-d60"
          />
          {reverseBusy ? (
            <p className="text-xs text-d30 font-body font-semibold mt-1">
              Getting location from pin...
            </p>
          ) : searching ? (
            <p className="text-xs text-wh/55 font-body mt-1">Searching...</p>
          ) : (
            suggestions.length === 0 &&
            query.trim().length >= 2 && (
              <p className="text-xs text-wh/55 font-body mt-1">
                No matches found — try a different spelling.
              </p>
            )
          )}
          {open && suggestions.length > 0 ? (
            <ul className="absolute z-30 left-4 right-4 mt-2 max-h-56 overflow-y-auto bg-wh border-2 border-line rounded-[20px] shadow-toast">
              {suggestions.map((s, idx) => (
                <li key={`${s.label}-${idx}-${s.lat}-${s.lng}`}>
                  <button
                    type="button"
                    className="w-full min-h-11 text-left px-4 py-3 text-sm font-body text-i0 hover:bg-d5 border-b border-line last:border-b-0"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => selectPlace(s)}
                  >
                    {s.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="overflow-hidden rounded-[28px] border border-wh/15">
          <LocationMapPreview lat={lat} lng={lng} height={220} onPositionChange={applyMapCoordinates} />
        </div>

        <p className="font-body text-xs text-wh/65 leading-relaxed -mt-2">
          <MapPin className="w-3.5 h-3.5 text-d30 inline-block mr-1 align-text-bottom" />
          Dragging or tapping the map updates your position. Make sure your browser location permission is enabled for GPS auto-detection.
        </p>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-5 bg-d90/95 border-t border-wh/15 max-w-lg mx-auto w-full backdrop-blur-sm">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!canContinue}
          className="min-h-14 w-full rounded-2xl bg-a50 px-5 py-3 font-body text-base font-bold text-wh shadow-apoy transition-colors hover:bg-a60 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-wh/15 disabled:text-wh/40 disabled:shadow-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d30"
        >
          Continue
        </button>
      </div>
    </div>
  );
};
