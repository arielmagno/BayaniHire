import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import L from 'leaflet';
import { UserProfile } from '../../types/matching';
import { FEATURE_FLAGS } from '../../lib/featureFlags';

interface LeafletMapProps {
  profiles: UserProfile[];
  dailyLimit: number;
  onMarkerClick: (profileId: string) => void;
  onUpgrade: () => void;
}

const LeafletMapComponent: React.FC<LeafletMapProps> = ({
  profiles,
  dailyLimit,
  onMarkerClick,
  onUpgrade,
}) => {
  const [mounted, setMounted] = useState(false);
  const [containerId] = useState(() => `leaflet-map-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);
  const containerRef = useRef<HTMLDivElement>(null);
  const isCleaningUp = useRef(false);

  // Create custom marker icons
  const createCustomIcon = (profile: UserProfile, isLocked: boolean) => {
    return L.divIcon({
      className: 'custom-marker',
      html: `
        <div class="relative flex items-center justify-center ${isLocked ? 'opacity-50' : ''}">
          <div class="w-10 h-10 rounded-full border-3 shadow-xl overflow-hidden ${
            profile.availability?.availableNow 
              ? 'border-[#16A696]' 
              : 'border-gray-500'
          }">
            <img src="${profile.photoURL || 'https://via.placeholder.com/100'}" 
                 class="w-full h-full object-cover ${isLocked ? 'blur-sm' : ''}" 
                 alt="${profile.name}" />
          </div>
          ${profile.availability?.availableNow && !isLocked ? 
            '<div class="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>' 
            : ''}
          ${isLocked ? 
            '<div class="absolute inset-0 flex items-center justify-center"><svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clip-rule="evenodd"></path></svg></div>' 
            : ''}
        </div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    });
  };

  // Delay mount to avoid StrictMode double-mount issues and HMR conflicts
  useEffect(() => {
    if (isCleaningUp.current) return;
    
    console.log('🗺️ LeafletMap mounting, profiles count:', profiles.length);
    
    const timer = setTimeout(() => {
      if (!isCleaningUp.current) {
        console.log('🗺️ LeafletMap mounted successfully');
        setMounted(true);
      }
    }, 100);
    
    return () => {
      isCleaningUp.current = true;
      clearTimeout(timer);
      setMounted(false);
      
      // Clear the container completely to prevent reinitialization errors
      if (containerRef.current) {
        const container = containerRef.current;
        // Remove all children
        while (container.firstChild) {
          container.removeChild(container.firstChild);
        }
        // Remove Leaflet-specific attributes and classes
        container.removeAttribute('data-leaflet-id');
        container.className = 'w-full h-full';
      }
      
      // Small delay before allowing remount
      setTimeout(() => {
        isCleaningUp.current = false;
      }, 200);
    };
  }, []);

  if (!mounted) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-100">
        <div className="text-gray-500 text-sm">Loading map...</div>
      </div>
    );
  }

  return (
    <div key={containerId} className="w-full h-full" ref={containerRef}>
      <MapContainer
        center={[10.3157, 123.8854]}
        zoom={13}
        className="w-full h-full z-0"
        zoomControl={true}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {profiles.map((profile, index) => {
          const isLocked = FEATURE_FLAGS.SHOW_PRICING_PAGE && index >= dailyLimit;
          
          // Calculate offset from center based on distance and angle
          const angle = (index / profiles.length) * Math.PI * 2;
          const latOffset = (Math.cos(angle) * profile.distance) / 111;
          const lngOffset = (Math.sin(angle) * profile.distance) / (111 * Math.cos(10.3157 * Math.PI / 180));
          const position: [number, number] = [
            10.3157 + latOffset,
            123.8854 + lngOffset
          ];

          return (
            <Marker
              key={profile.id}
              position={position}
              icon={createCustomIcon(profile, isLocked)}
              eventHandlers={{
                click: () => {
                  if (!isLocked) {
                    onMarkerClick(profile.id);
                  } else {
                    onUpgrade();
                  }
                },
              }}
            />
          );
        })}
      </MapContainer>
    </div>
  );
};

// Wrap with React.memo to prevent unnecessary re-renders during HMR
// Export without memo to avoid StrictMode issues
export const LeafletMap = LeafletMapComponent;
