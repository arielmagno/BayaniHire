import { MapPin, Star, User, X } from 'lucide-react';
import { Map, Marker, ZoomControl } from 'pigeon-maps';

import type { ChangeEvent } from 'react';
import * as React from 'react';
import { useMemo, useState } from 'react';

import { useTranslation } from '../context/TranslationContext';
import type { Listing } from './ListingCard';

interface MapViewProps {
  listings: Listing[];
  userLocation: { lat: number; lng: number };
  onSelectListing: (listing: Listing) => void;
}

function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function ListingMap({ listings, userLocation, onSelectListing }: MapViewProps) {
  const { t } = useTranslation();
  const [center, setCenter] = useState<[number, number]>([userLocation.lat, userLocation.lng]);
  const [zoom, setZoom] = useState(15);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [typeFilter, setTypeFilter] = useState<'all' | 'hire' | 'rent'>('all');
  const [sortBy, setSortBy] = useState<'distance' | 'rating' | 'price'>('distance');

  const handleRecenter = () => {
    setCenter([userLocation.lat, userLocation.lng]);
    setZoom(15);
  };

  const filtered = useMemo(() => {
    let out = listings.slice();
    if (typeFilter !== 'all') {
      out = out.filter((l) => (typeFilter === 'hire' ? l.type === 'hire' : l.type !== 'hire'));
    }
    if (sortBy === 'distance') {
      out.sort((a, b) => {
        const da = getDistance(userLocation.lat, userLocation.lng, a.location.lat, a.location.lng);
        const db = getDistance(userLocation.lat, userLocation.lng, b.location.lat, b.location.lng);
        return da - db;
      });
    } else if (sortBy === 'rating') {
      out.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    } else if (sortBy === 'price') {
      out.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    }
    return out;
  }, [listings, typeFilter, sortBy, userLocation]);

  return (
    <div className="relative w-full h-150 md:h-175 rounded-3xl overflow-hidden shadow-2xl border border-gray-100 bg-gray-50">
      <div className="flex flex-col md:flex-row w-full h-full">
        <div className="w-full md:w-95 bg-white/90 border-r border-gray-100 h-1/2 md:h-full overflow-y-auto shrink-0 flex flex-col">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-100 bg-white sticky top-0 z-10">
            <div className="flex gap-1">
              <button
                onClick={() => setTypeFilter('all')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${typeFilter === 'all' ? 'bg-bayanihan-teal text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
              >
                All
              </button>
              <button
                onClick={() => setTypeFilter('hire')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${typeFilter === 'hire' ? 'bg-bayanihan-teal text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
              >
                Providers
              </button>
              <button
                onClick={() => setTypeFilter('rent')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${typeFilter === 'rent' ? 'bg-bayanihan-teal text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
              >
                Seekers
              </button>
            </div>
            <select
              value={sortBy}
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                setSortBy(e.target.value as 'distance' | 'rating' | 'price')
              }
              className="text-xs rounded-lg border border-gray-200 px-2 py-1 bg-white font-bold text-gray-700"
            >
              <option value="distance">Distance</option>
              <option value="rating">Rating</option>
              <option value="price">Price</option>
            </select>
          </div>
          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                <MapPin className="w-10 h-10 mb-2" />
                <span className="font-bold text-lg">No listings nearby</span>
                <span className="text-xs mt-1">Try adjusting your filters or zooming out.</span>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {filtered.map((listing) => {
                  const dist = getDistance(
                    userLocation.lat,
                    userLocation.lng,
                    listing.location.lat,
                    listing.location.lng,
                  );
                  return (
                    <li
                      key={listing.id}
                      className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-all ${selectedListing?.id === listing.id ? 'bg-bayanihan-teal/10 border-l-4 border-bayanihan-teal' : 'hover:bg-gray-50'}`}
                      onClick={() => {
                        setSelectedListing(listing);
                        setCenter([listing.location.lat, listing.location.lng]);
                      }}
                    >
                      <img
                        src={listing.image}
                        alt={listing.title}
                        className="w-12 h-12 rounded-xl object-cover border border-gray-200"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-900 text-sm truncate">
                            {listing.title}
                          </span>
                          {listing.isVerified && (
                            <Star className="w-3 h-3 text-mango-yellow fill-mango-yellow" />
                          )}
                        </div>
                        <div className="text-xs text-gray-500 truncate">{listing.category}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-gray-400">
                            {listing.type === 'hire' ? 'Provider' : 'Seeker'}
                          </span>
                          <span className="text-xs text-gray-400">
                            {dist < 1 ? `${Math.round(dist * 1000)}m` : `${dist.toFixed(1)}km`} away
                          </span>
                        </div>
                      </div>
                      <button
                        className="ml-2 px-2 py-1 rounded-lg bg-bayanihan-teal text-white text-xs font-bold hover:bg-bayanihan-teal-light transition"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectListing(listing);
                        }}
                      >
                        View
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
        <div className="flex-1 h-75 md:h-full relative">
          <Map
            center={center}
            zoom={zoom}
            onBoundsChanged={({ center, zoom }) => {
              setCenter(center);
              setZoom(zoom);
            }}
            mouseEvents
            touchEvents
          >
            <ZoomControl />
            <Marker width={40} anchor={[userLocation.lat, userLocation.lng]}>
              <div
                className="w-10 h-10 bg-blue-600 rounded-full border-[3px] border-white shadow-xl relative cursor-pointer flex items-center justify-center text-white"
                title={t('map.currentLocation')}
              >
                <User className="w-5 h-5 relative z-10" />
                <div className="absolute -inset-2 bg-blue-400 rounded-full animate-ping opacity-25" />
              </div>
            </Marker>
            {filtered.map((listing) => (
              <Marker
                key={listing.id}
                width={selectedListing?.id === listing.id ? 48 : 38}
                anchor={[listing.location.lat, listing.location.lng]}
              >
                <div
                  className={`marker-pin ${listing.type === 'hire' ? 'bg-bayanihan-teal' : 'bg-mango-yellow'} cursor-pointer hover:scale-110 ${selectedListing?.id === listing.id ? 'ring-4 ring-bayanihan-teal' : ''}`}
                  style={{
                    width: selectedListing?.id === listing.id ? '48px' : '38px',
                    height: selectedListing?.id === listing.id ? '48px' : '38px',
                    borderRadius: '50%',
                    border: '3px solid white',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s ease',
                  }}
                  onClick={(e: React.MouseEvent<HTMLDivElement>) => {
                    e.stopPropagation();
                    setCenter([listing.location.lat, listing.location.lng]);
                    setSelectedListing(listing);
                  }}
                  onPointerDown={(e: React.PointerEvent<HTMLDivElement>) => e.stopPropagation()}
                >
                  {listing.type === 'hire' ? (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="white"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                  ) : (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="white"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path>
                    </svg>
                  )}
                </div>
              </Marker>
            ))}
          </Map>
          {selectedListing && (
            <div className="absolute bottom-0 left-0 right-0 z-50 p-4 pointer-events-none">
              <div
                className="bg-white rounded-3xl shadow-2xl w-full max-w-[320px] mx-auto overflow-hidden border border-gray-100 pointer-events-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => setSelectedListing(null)}
                  className="absolute top-3 left-3 z-10 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center text-gray-800 shadow-md hover:bg-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className="relative h-40">
                  <img
                    src={selectedListing.image}
                    className="w-full h-full object-cover"
                    alt={selectedListing.title}
                  />
                  <div className="absolute top-3 right-3 bg-white/95 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-md">
                    <Star className="w-3.5 h-3.5 text-mango-yellow fill-mango-yellow" />
                    <span className="text-xs font-bold text-gray-900">
                      {selectedListing.rating}
                    </span>
                  </div>
                </div>
                <div className="p-4">
                  <div className="font-bold text-lg text-gray-900 mb-1">
                    {selectedListing.title}
                  </div>
                  <div className="text-xs text-gray-500 mb-2">{selectedListing.category}</div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs text-gray-400">
                      {selectedListing.type === 'hire' ? 'Provider' : 'Seeker'}
                    </span>
                    <span className="text-xs text-gray-400">
                      {getDistance(
                        userLocation.lat,
                        userLocation.lng,
                        selectedListing.location.lat,
                        selectedListing.location.lng,
                      ) < 1
                        ? `${Math.round(getDistance(userLocation.lat, userLocation.lng, selectedListing.location.lat, selectedListing.location.lng) * 1000)}m`
                        : `${getDistance(userLocation.lat, userLocation.lng, selectedListing.location.lat, selectedListing.location.lng).toFixed(1)}km`}{' '}
                      away
                    </span>
                  </div>
                  <button
                    className="w-full py-2 rounded-xl bg-bayanihan-teal text-white font-bold text-sm shadow"
                    onClick={() => onSelectListing(selectedListing)}
                  >
                    View Details
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="absolute bottom-6 right-6 z-50 flex flex-col gap-3">
        <button
          onClick={handleRecenter}
          className="bg-white p-3.5 rounded-2xl shadow-xl border border-gray-100 text-gray-700 hover:text-bayanihan-teal"
        >
          <MapPin className="w-5 h-5" />
        </button>
      </div>
      <div className="absolute bottom-6 left-6 z-50 hidden md:block pointer-events-none">
        <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl shadow-xl border border-gray-100 space-y-2 pointer-events-auto">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">
            {t('map.nearby')} ({listings.length})
          </p>
          <div className="flex items-center gap-3 px-1 mt-2">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-bayanihan-teal shadow-sm" />
              <span className="text-xs font-semibold text-gray-700">{t('map.services')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-mango-yellow shadow-sm" />
              <span className="text-xs font-semibold text-gray-700">{t('map.equipment')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
