import L from 'leaflet';
import { MapIcon, Star } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { formatPHP } from '../../lib/utils';
import { UserProfile } from '../../types/matching';

interface LeafletMapProps {
  profiles: UserProfile[];
  currentUser: UserProfile;
  onProfileClick: (profileId: string) => void;
}

const LeafletMapComponent: React.FC<LeafletMapProps> = ({
  profiles,
  currentUser,
  onProfileClick,
}) => {
  // Generate unique key for this component instance to avoid double-init
  const [instanceKey] = useState(
    () => `map-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
  );
  const [isReady, setIsReady] = useState(false);

  // Create custom marker icons
  const createCustomIcon = (profile: UserProfile) => {
    const isAvailable = profile.availability?.availableNow || false;

    return L.divIcon({
      className: 'custom-marker',
      html: `
        <div class="relative flex items-center justify-center">
          <div class="w-12 h-12 rounded-full border-3 shadow-lg overflow-hidden ${
            isAvailable ? 'border-d60 ring-2 ring-d60/30' : 'border-i3'
          }">
            ${
              profile.photoURL
                ? `<img src="${profile.photoURL}" class="w-full h-full object-cover" alt="${profile.name}" />`
                : `<div class="w-full h-full bg-d60 flex items-center justify-center text-wh font-brand font-bold text-lg">${profile.initials || profile.name[0]}</div>`
            }
          </div>
          ${
            isAvailable
              ? '<div class="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-pos-light rounded-full border-2 border-wh"></div>'
              : ''
          }
        </div>
      `,
      iconSize: [48, 48],
      iconAnchor: [24, 24],
    });
  };

  // Get center point (user's location or default to Cebu)
  const centerLat = currentUser?.location?.lat || 10.3157;
  const centerLng = currentUser?.location?.lng || 123.8854;

  // Memoize center position to prevent unnecessary re-renders
  const centerPosition: [number, number] = useMemo(
    () => [centerLat, centerLng],
    [centerLat, centerLng],
  );

  // Simple mount delay to avoid initial race conditions
  useEffect(() => {
    console.log('🗺️ LeafletMap instance:', instanceKey, 'profiles:', profiles.length);

    const timer = setTimeout(() => {
      setIsReady(true);
      console.log('🗺️ Map ready to render');
    }, 100);

    return () => {
      clearTimeout(timer);
      console.log('🗺️ LeafletMap instance cleanup:', instanceKey);
    };
  }, [instanceKey, profiles.length]);

  // Loading state
  if (!isReady) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-bg">
        <div className="text-center">
          <div className="text-i2 text-sm mb-2">Loading map...</div>
          <div className="text-xs text-i3">Profiles to load: {profiles.length}</div>
        </div>
      </div>
    );
  }

  // Empty state
  if (profiles.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-bg">
        <div className="text-center p-4">
          <div className="w-16 h-16 bg-d5 rounded-full flex items-center justify-center mx-auto mb-3">
            <MapIcon className="w-8 h-8 text-d40" />
          </div>
          <p className="text-i1 font-medium mb-2">No workers found</p>
          <p className="text-sm text-i2">Try adjusting your filters</p>
        </div>
      </div>
    );
  }

  // Render map with unique key to prevent double-initialization
  return (
    <div key={instanceKey} className="w-full h-full">
      <MapContainer
        center={centerPosition}
        zoom={13}
        className="w-full h-full z-0"
        zoomControl={true}
        scrollWheelZoom={true}
        whenReady={() => {
          console.log('🗺️ Map ready');
        }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Current user marker */}
        {currentUser?.location?.lat && currentUser?.location?.lng && (
          <Marker
            position={[currentUser.location.lat, currentUser.location.lng]}
            icon={L.divIcon({
              className: 'current-user-marker',
              html: `
                <div class="relative">
                  <div class="w-8 h-8 rounded-full bg-a50 border-3 border-wh shadow-lg animate-pulse"></div>
                  <div class="absolute inset-0 w-8 h-8 rounded-full bg-a50 opacity-30 animate-ping"></div>
                </div>
              `,
              iconSize: [32, 32],
              iconAnchor: [16, 16],
            })}
          >
            <Popup>
              <div className="text-center p-2">
                <p className="font-brand font-bold text-sm">Your Location</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Worker markers */}
        {profiles.map((profile, index) => {
          // Use actual profile location if available, otherwise calculate offset
          let lat: number;
          let lng: number;

          if (profile.location?.lat && profile.location?.lng) {
            lat = profile.location.lat;
            lng = profile.location.lng;
            console.log(`📍 Profile ${profile.name} has location:`, { lat, lng });
          } else {
            // Fallback: create positions in a circle around center
            const angle = (index / profiles.length) * Math.PI * 2;
            const distance = (profile.distance || 2) / 111; // Convert km to degrees
            lat = centerLat + Math.cos(angle) * distance;
            lng = centerLng + (Math.sin(angle) * distance) / Math.cos((centerLat * Math.PI) / 180);
            console.log(`📍 Profile ${profile.name} calculated location:`, { lat, lng });
          }

          const position: [number, number] = [lat, lng];

          return (
            <Marker
              key={profile.id}
              position={position}
              icon={createCustomIcon(profile)}
              eventHandlers={{
                click: () => {
                  console.log('Clicked profile:', profile.name);
                  onProfileClick(profile.id);
                },
              }}
            >
              <Popup>
                <div className="min-w-[180px] bg-wh p-2 font-body text-i0">
                  <div className="flex items-center gap-2 mb-2">
                    {profile.photoURL ? (
                      <img
                        src={profile.photoURL}
                        alt={profile.name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-d60 font-brand font-bold text-wh">
                        {profile.initials || profile.name[0]}
                      </div>
                    )}
                    <div>
                      <p className="font-brand font-bold text-sm">{profile.name}</p>
                      <p className="text-xs text-i2">
                        {profile.skill || profile.skills?.[0]}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-i2">Rating:</span>
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Star size={12} className="fill-g50 text-g50" aria-hidden />
                      {profile.rating?.toFixed(1) || 'N/A'}
                    </span>
                  </div>
                  {profile.hourlyRate && (
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="text-i2">Rate:</span>
                      <span className="font-brand font-bold text-d60">
                        {formatPHP(profile.hourlyRate)}/hr
                      </span>
                    </div>
                  )}
                  <button
                    onClick={() => onProfileClick(profile.id)}
                    className="min-h-11 w-full rounded-xl bg-a50 px-3 py-2 text-xs font-semibold text-wh transition-colors hover:bg-a60"
                  >
                    View Profile
                  </button>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

// Export without memo to avoid StrictMode issues
export const LeafletMap = LeafletMapComponent;
