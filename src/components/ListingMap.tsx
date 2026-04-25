import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Listing } from './ListingCard';
import { Star, MapPin, Search, Navigation } from 'lucide-react';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Leaflet with React
if (typeof window !== 'undefined') {
  // @ts-ignore
  delete L.Icon.Default.prototype._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
  });
}

interface MapViewProps {
  listings: Listing[];
  userLocation: { lat: number; lng: number };
  onSelectListing: (listing: Listing) => void;
}

// Controller to handle center updates without remounting the map
function MapController({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

const customIcon = (type: 'hire' | 'rent') => L.divIcon({
  html: `<div class="marker-pin ${type === 'hire' ? 'bg-[#008080]' : 'bg-[#FFB100]'}" style="width: 38px; height: 38px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; transition: all 0.2s ease;">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${type === 'hire' ? '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle>' : '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>'}</svg>
        </div>`,
  className: 'custom-marker-wrapper',
  iconSize: [38, 38],
  iconAnchor: [19, 38],
  popupAnchor: [0, -38],
});

export function ListingMap({ listings, userLocation, onSelectListing }: MapViewProps) {
  const [isMounted, setIsMounted] = useState(false);
  const mapRef = React.useRef<L.Map | null>(null);
  
  // Use a unique ID for this instance to prevent collisions
  const [mapId] = useState(() => `map-container-${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    // Aggressive DOM cleanup before mounting
    const cleanupMapContainer = () => {
      const container = document.getElementById(mapId);
      if (container) {
        // @ts-ignore - delete internal leaflet property that causes the error
        if (container._leaflet_id) {
          // @ts-ignore
          delete container._leaflet_id;
        }
        container.innerHTML = '';
      }
    };

    cleanupMapContainer();

    const mountTimer = setTimeout(() => {
      setIsMounted(true);
    }, 100);

    return () => {
      clearTimeout(mountTimer);
      setIsMounted(false);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      cleanupMapContainer();
    };
  }, [mapId]);

  const handleRecenter = () => {
    if (mapRef.current) {
      mapRef.current.setView([userLocation.lat, userLocation.lng], 15, { animate: true });
    }
  };

  if (!isMounted) {
    return (
      <div className="h-[500px] md:h-[650px] w-full rounded-3xl bg-gray-50 flex items-center justify-center border border-gray-100 shadow-sm">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-bayanihan-teal border-t-transparent rounded-full animate-spin opacity-40"></div>
          <div className="text-gray-400 font-medium tracking-tight animate-pulse">Syncing Map...</div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="h-[500px] md:h-[650px] w-full rounded-3xl overflow-hidden shadow-2xl border border-gray-100 z-0 bg-gray-50 relative group"
    >
      <MapContainer 
        id={mapId}
        key={mapId}
        center={[userLocation.lat, userLocation.lng]} 
        zoom={14} 
        ref={mapRef}
        style={{ height: '100%', width: '100%', borderRadius: '1.5rem' }}
        scrollWheelZoom={false}
      >
        <MapController center={[userLocation.lat, userLocation.lng]} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* User Marker */}
        <Marker 
          position={[userLocation.lat, userLocation.lng]}
          icon={L.divIcon({
            html: `<div class="w-6 h-6 bg-blue-600 rounded-full border-4 border-white shadow-xl relative">
                    <div class="absolute -inset-2 bg-blue-400 rounded-full animate-ping opacity-25"></div>
                   </div>`,
            className: 'user-marker',
            iconSize: [24, 24],
            iconAnchor: [12, 12]
          })}
        >
          <Popup>You are here</Popup>
        </Marker>

        {listings.map(listing => (
          <Marker 
            key={`${listing.id}-${listing.type}`} 
            position={[listing.location.lat, listing.location.lng]}
            icon={customIcon(listing.type)}
          >
            <Popup className="listing-popup" minWidth={260}>
              <div className="p-0 overflow-hidden rounded-xl">
                <div className="relative h-28">
                  <img 
                    src={listing.image} 
                    className="w-full h-full object-cover" 
                    alt={listing.title}
                  />
                  <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                    <Star className="w-3 h-3 text-gray-900 fill-gray-900" />
                    <span className="text-[10px] font-bold text-gray-900">{listing.rating}</span>
                  </div>
                </div>
                
                <div className="p-3">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-bold text-sm text-gray-900 leading-tight">{listing.title}</h4>
                  </div>
                  <p className="text-[10px] text-gray-500 mb-3 flex items-center gap-1">
                    <span className={`w-1.5 h-1.5 rounded-full ${listing.type === 'hire' ? 'bg-[#008080]' : 'bg-[#FFB100]'}`}></span>
                    {listing.category} • {listing.distance} away
                  </p>
                  
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-50">
                    <div className="flex flex-col">
                      <span className="text-[8px] text-gray-400 font-bold uppercase">Rate</span>
                      <span className="font-bold text-gray-900 text-sm">₱{listing.price}/{listing.priceUnit}</span>
                    </div>
                    <button 
                      onClick={() => onSelectListing(listing)}
                      className={`text-[11px] font-bold px-4 py-2 rounded-xl text-white shadow-sm transition-all hover:shadow-md active:scale-95 ${listing.type === 'hire' ? 'bg-[#008080]' : 'bg-[#FFB100]'}`}
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Map Controls & Legend Overlay */}
      <div className="absolute bottom-6 right-6 z-[1000] flex flex-col gap-3">
        <button 
          onClick={handleRecenter}
          className="bg-white p-3 rounded-2xl shadow-xl border border-gray-100 text-gray-700 hover:text-bayanihan-teal transition-all active:scale-95"
          title="Recenter to my location"
        >
          <MapPin className="w-5 h-5" />
        </button>
      </div>

      <div className="absolute bottom-6 left-6 z-[1000] hidden md:block">
        <div className="bg-white/90 backdrop-blur-md p-3 rounded-2xl shadow-lg border border-gray-100 space-y-2">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">Nearby Neighborhood ({listings.length} items)</p>
          <div className="flex items-center gap-3 px-1">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-[#008080]"></div>
              <span className="text-[11px] font-medium text-gray-700">Services</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-[#FFB100]"></div>
              <span className="text-[11px] font-medium text-gray-700">Equipment</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
