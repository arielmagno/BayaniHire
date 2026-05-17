import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type { PlaceSuggestion } from '../../lib/phLocationSearch';
import { reverseGeocodePhilippines, searchPhilippinePlaces } from '../../lib/phLocationSearch';
import { Button } from '../ui';
import { LocationMapPreview } from '../ui/LocationMapPreview';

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
    <div className="min-h-screen bg-bg flex flex-col p-5 pb-28">
      <div className="mb-5">
        <div className="flex items-center justify-center gap-2">
          <div className="w-2 h-2 rounded-full bg-d60" />
          <div className="w-2 h-2 rounded-full bg-d60" />
          <div className="w-2 h-2 rounded-full bg-d60" />
        </div>
        <p className="text-center text-sm text-i3 font-body mt-2">Step 3 of 3</p>
      </div>

      <motion.div
        className="text-center mb-5"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="font-brand text-2xl font-extrabold text-i0 mb-1">
          Saan ang trabaho / saang lugar ka?
        </h1>
        <p className="font-body text-sm text-i2">
          Piliin sa mapa o i-type — dapat tumugma ang pin at text field.
        </p>
      </motion.div>

      <div className="max-w-md mx-auto w-full flex-1 flex flex-col gap-5">
        <div className="relative">
          <label className="block font-body text-sm font-bold text-i0 mb-2">
            Lokasyon * <span className="font-normal text-i3">(auto mula sa mapa / GPS)</span>
          </label>
          <input
            type="text"
            value={query}
            autoComplete="off"
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              if (blurTimer.current) window.clearTimeout(blurTimer.current);
              if (suggestions.length > 0) setOpen(true);
            }}
            onBlur={() => {
              blurTimer.current = window.setTimeout(() => setOpen(false), 180);
            }}
            placeholder="Hal. Lahug, Cebu City — may auto-complete"
            className="w-full px-4 py-3.5 bg-wh border-2 border-line rounded-2xl font-body text-base text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none shadow-sm"
          />
          {reverseBusy ? (
            <p className="text-xs text-d60 font-body font-semibold mt-1">
              Kinukuha ang lugar mula sa pin...
            </p>
          ) : searching ? (
            <p className="text-xs text-i3 font-body mt-1">Naghahanap...</p>
          ) : (
            suggestions.length === 0 &&
            query.trim().length >= 2 && (
              <p className="text-xs text-i3 font-body mt-1">
                Walang tugma — subukan ang ibang spelling.
              </p>
            )
          )}
          {open && suggestions.length > 0 ? (
            <ul className="absolute z-30 left-0 right-0 mt-2 max-h-56 overflow-y-auto bg-wh border-2 border-line rounded-xl shadow-xl">
              {suggestions.map((s, idx) => (
                <li key={`${s.label}-${idx}-${s.lat}-${s.lng}`}>
                  <button
                    type="button"
                    className="w-full text-left px-4 py-3 text-sm font-body text-i0 hover:bg-d5 border-b border-line last:border-b-0"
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

        <LocationMapPreview lat={lat} lng={lng} height={220} onPositionChange={applyMapCoordinates} />

        <p className="font-body text-xs text-i2 leading-relaxed -mt-2">
          <MapPin className="w-3.5 h-3.5 text-d60 inline-block mr-1 align-text-bottom" />
          Pindutin ang <strong className="text-i1">Gumitin ang lokasyon ko</strong> sa mapa kung papayag
          ang browser — maaaring humingi ng pahintulot sa location.
        </p>
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-5 bg-bg/95 backdrop-blur border-t border-line max-w-lg mx-auto w-full">
        <Button size="lg" fullWidth onClick={handleContinue} disabled={!canContinue}>
          Magpatuloy
        </Button>
      </div>
    </div>
  );
};
