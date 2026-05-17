import { Draggable, Map } from 'pigeon-maps';
import React, { useEffect, useState } from 'react';
import { MapPin, Navigation } from 'lucide-react';
import { cn } from '../../lib/utils';

const PIN_W = 29;
const PIN_H = 34;

export interface LocationMapPreviewProps {
  lat: number;
  lng: number;
  onPositionChange: (lat: number, lng: number) => void;
  height?: number;
  className?: string;
}

/**
 * Small interactive map: tap to drop pin, or use device GPS. Brand-framed for profile / onboarding.
 */
export const LocationMapPreview: React.FC<LocationMapPreviewProps> = ({
  lat,
  lng,
  onPositionChange,
  height = 200,
  className,
}) => {
  const [center, setCenter] = useState<[number, number]>([lat, lng]);
  const [zoom, setZoom] = useState(14);

  useEffect(() => {
    setCenter([lat, lng]);
  }, [lat, lng]);

  const anchor: [number, number] = [lat, lng];

  /** Pin tip aligns with geographic anchor (matches default pigeon Marker math). */
  const pinWrapStyle: React.CSSProperties = {
    transform: `translate(${-PIN_W / 2}px, ${-(PIN_H - 1)}px)`,
    filter: 'drop-shadow(0 2px 4px rgb(0 0 0 / 0.2))',
  };

  const handleUseDeviceLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const la = pos.coords.latitude;
        const ln = pos.coords.longitude;
        setCenter([la, ln]);
        onPositionChange(la, ln);
      },
      () => {
        // silent — user may deny; optional toast could be added by parent
      },
      { enableHighAccuracy: true, timeout: 12_000 },
    );
  };

  return (
    <div className={cn('rounded-2xl overflow-hidden border-2 border-line bg-d5 relative', className)}>
      <div style={{ height }} className="relative">
        <Map
          center={center}
          zoom={zoom}
          onBoundsChanged={({ center: c, zoom: z }) => {
            setCenter(c);
            setZoom(z);
          }}
          onClick={({ latLng }) => {
            onPositionChange(latLng[0], latLng[1]);
            setCenter([latLng[0], latLng[1]]);
          }}
        >
          <Draggable
            anchor={anchor}
            onDragEnd={(next) => {
              onPositionChange(next[0], next[1]);
              setCenter([next[0], next[1]]);
            }}
          >
            <div className="text-d60" style={pinWrapStyle}>
              <svg
                width={PIN_W}
                height={PIN_H}
                viewBox="0 0 61 71"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="text-d60"
                aria-hidden
              >
                <g style={{ pointerEvents: 'auto' }}>
                  <path
                    d="M52 31.5C52 36.8395 49.18 42.314 45.0107 47.6094C40.8672 52.872 35.619 57.678 31.1763 61.6922C30.7916 62.0398 30.2084 62.0398 29.8237 61.6922C25.381 57.678 20.1328 52.872 15.9893 47.6094C11.82 42.314 9 36.8395 9 31.5C9 18.5709 18.6801 9 30.5 9C42.3199 9 52 18.5709 52 31.5Z"
                    fill="currentColor"
                    stroke="white"
                    strokeWidth="4"
                  />
                  <circle cx="30.5" cy="30.5" r="8.5" fill="white" opacity={0.75} />
                </g>
              </svg>
            </div>
          </Draggable>
        </Map>
      </div>
      <button
        type="button"
        onClick={handleUseDeviceLocation}
        className="absolute bottom-3 left-3 right-3 sm:left-auto sm:right-3 sm:w-auto flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-2xl bg-d60 hover:bg-d70 text-white shadow-xl border-2 border-d70 font-body text-sm font-extrabold tracking-tight transition-colors"
      >
        <Navigation className="w-5 h-5 shrink-0 text-white" strokeWidth={2.6} />
        <span className="flex items-center gap-1.5">
          <MapPin className="w-4 h-4 shrink-0 opacity-90" />
          Gamitin ang lokasyon ko
        </span>
      </button>
      <p className="flex items-center gap-1 px-3 py-2 bg-white text-xs text-i2 font-body border-t border-line">
        <MapPin className="w-3.5 h-3.5 text-d60 shrink-0" />
        I-drag o i-tap ang mapa para ilipat ang pin. Hindi namin kinokolekta ang buong address.
      </p>
    </div>
  );
};
