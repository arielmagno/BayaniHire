/**
 * LocationPreviewModal
 * Map preview for location sharing (Grindr-style)
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Lock, MapPin, Send, X } from 'lucide-react';
import { Map, Marker } from 'pigeon-maps';
import React, { useEffect, useState } from 'react';

interface LocationPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShareLocation: (latitude: number, longitude: number, address: string) => void;
  recipientName: string;
}

export const LocationPreviewModal: React.FC<LocationPreviewModalProps> = ({
  isOpen,
  onClose,
  onShareLocation,
  recipientName,
}) => {
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [address, setAddress] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      // Get user's current location
      setLoading(true);
      setError('');

      if (!navigator.geolocation) {
        setError('Geolocation is not supported by your browser');
        setLoading(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setLocation({ lat: latitude, lng: longitude });

          // Reverse geocode to get address
          try {
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
            );
            const data = await response.json();
            const formattedAddress =
              data.display_name || `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
            setAddress(formattedAddress);
          } catch (err) {
            console.error('Error reverse geocoding:', err);
            setAddress(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
          }

          setLoading(false);
        },
        (err) => {
          console.error('Geolocation error:', err);
          setError(
            err.code === 1 ? 'Location permission denied' : 'Unable to retrieve your location',
          );
          setLoading(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        },
      );
    }
  }, [isOpen]);

  const handleShare = () => {
    if (location) {
      onShareLocation(location.lat, location.lng, address);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center font-body">
        {/* Backdrop — dark scrim */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-d90/80"
        />

        {/* Modal */}
        <motion.div
          data-presence="focused"
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 100 }}
          className="relative w-full max-w-md bg-wh rounded-t-[28px] sm:rounded-[20px] shadow-toast overflow-hidden z-10 max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-line bg-wh sticky top-0 z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-d10 rounded-full flex items-center justify-center">
                  <MapPin className="w-5 h-5 text-d60" />
                </div>
                <div>
                  <h2 className="font-brand font-bold text-lg text-i0">Share Location</h2>
                  <p className="font-body text-sm text-i2">with {recipientName}</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="min-w-11 min-h-11 flex items-center justify-center rounded-full hover:bg-d5 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
                aria-label="Close location preview"
              >
                <X className="w-5 h-5 text-i1" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {loading && (
              <div className="flex items-center justify-center h-80 bg-bg">
                <div className="text-center">
                  <Loader2 className="w-12 h-12 text-d60 animate-spin mx-auto mb-3" />
                  <p className="font-body text-sm text-i2">Getting your location...</p>
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-center justify-center h-80 bg-bg">
                <div className="text-center px-6">
                  <div className="w-16 h-16 bg-neg/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <MapPin className="w-8 h-8 text-neg" />
                  </div>
                  <p className="font-brand font-bold text-base text-i0 mb-2">Location Error</p>
                  <p className="font-body text-sm text-i2 mb-4">{error}</p>
                  <button
                    onClick={onClose}
                    className="min-h-11 bg-d60 hover:bg-d70 text-wh rounded-xl px-6 py-3 font-body font-bold text-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}

            {location && !loading && !error && (
              <>
                {/* Map */}
                <div className="relative h-80 w-full overflow-hidden">
                  <Map height={320} center={[location.lat, location.lng]} zoom={15} dprs={[1, 2]}>
                    <Marker width={50} anchor={[location.lat, location.lng]} color="var(--color-d60)" />
                  </Map>

                  {/* Current location badge */}
                  <div className="absolute top-4 left-4 bg-wh rounded-xl px-3 py-2 shadow-premium border border-line">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-pos rounded-full animate-pulse" />
                      <span className="font-body font-bold text-xs text-i0">Your Location</span>
                    </div>
                  </div>
                </div>

                {/* Address */}
                <div className="px-5 py-4 bg-bg border-t border-line">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-d60 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-brand font-bold text-sm text-i0 mb-1">Your Address</p>
                      <p className="font-body text-sm text-i1 leading-relaxed">{address}</p>
                    </div>
                  </div>
                </div>

                {/* Privacy Notice */}
                <div className="px-5 py-4 bg-a50/5 border-t border-a50/20">
                  <p className="flex items-start justify-center gap-2 font-body text-xs text-i2 leading-relaxed text-center">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-a50" />
                    <span>Your exact location will be shared with {recipientName}. Only share with
                    trusted contacts.</span>
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Footer Actions */}
          {location && !loading && !error && (
            <div className="px-5 py-4 bg-wh border-t border-line sticky bottom-0">
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 min-h-11 bg-bg hover:bg-d5 text-i0 border border-line rounded-xl py-3 font-body font-bold text-sm transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleShare}
                  className="flex-1 min-h-11 bg-a50 hover:bg-a60 text-wh rounded-xl py-3 font-body font-bold text-sm shadow-apoy transition-colors duration-150 flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
                >
                  <Send className="w-4 h-4" />
                  Share Location
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
