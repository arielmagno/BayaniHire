import React, { useState } from 'react';
import { Map, Marker, ZoomControl } from 'pigeon-maps';
import { Listing } from './ListingCard';
import { Star, MapPin, User, X } from 'lucide-react';
import { useTranslation } from '../context/TranslationContext';

interface MapViewProps {
  listings: Listing[];
  userLocation: { lat: number; lng: number };
  onSelectListing: (listing: Listing) => void;
}

export function ListingMap({ listings, userLocation, onSelectListing }: MapViewProps) {
  const { t } = useTranslation();
  const [center, setCenter] = useState<[number, number]>([userLocation.lat, userLocation.lng]);
  const [zoom, setZoom] = useState(16);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);

  const handleRecenter = () => {
    setCenter([userLocation.lat, userLocation.lng]);
    setZoom(15);
  };

  return (
    <div className="h-[500px] md:h-[650px] w-full rounded-3xl overflow-hidden shadow-2xl border border-gray-100 z-0 bg-gray-50 relative group">
      <Map 
        center={center} 
        zoom={zoom} 
        onBoundsChanged={({ center, zoom }) => { 
          setCenter(center); 
          setZoom(zoom); 
        }}
        mouseEvents={true}
        touchEvents={true}
      >
        <ZoomControl />
        {/* User Location Marker */}
        <Marker 
          width={40}
          anchor={[userLocation.lat, userLocation.lng]}
        >
          <div className="w-10 h-10 bg-blue-600 rounded-full border-[3px] border-white shadow-xl relative cursor-pointer flex items-center justify-center text-white" title={t('map.currentLocation')}>
            <User className="w-5 h-5 relative z-10" />
            <div className="absolute -inset-2 bg-blue-400 rounded-full animate-ping opacity-25"></div>
          </div>
        </Marker>

        {/* Listings Markers */}
        {listings.map(listing => (
          <Marker 
            key={listing.id} 
            width={38} 
            anchor={[listing.location.lat, listing.location.lng]}
          >
            <div 
              className={`marker-pin ${listing.type === 'hire' ? 'bg-[#008080]' : 'bg-[#FFB100]'} cursor-pointer hover:scale-110`} 
              style={{ width: '38px', height: '38px', borderRadius: '50%', border: '3px solid white', boxShadow: '0 4px 10px rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s ease', pointerEvents: 'auto'}}
              onClick={(e: { stopPropagation: () => void; }) => {
                e.stopPropagation();
                setCenter([listing.location.lat, listing.location.lng]);
                setSelectedListing(listing);
              }}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {listing.type === 'hire' ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path></svg>
              )}
            </div>
          </Marker>
        ))}
      </Map>

      {/* Selected Listing Popup Modal Overlay */}
      {selectedListing && (
        <div 
          className="absolute inset-0 z-[2000] flex items-end sm:items-center justify-center p-4 sm:p-6 bg-gray-900/20 backdrop-blur-[2px] transition-all"
          onClick={() => setSelectedListing(null)}
        >
          <div 
            className="bg-white rounded-3xl shadow-2xl w-full max-w-[320px] overflow-hidden border border-gray-100 relative animate-in fade-in slide-in-from-bottom-8 sm:slide-in-from-bottom-0 sm:zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setSelectedListing(null)}
              className="absolute top-3 left-3 z-10 w-8 h-8 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center text-gray-800 hover:bg-white shadow-md transition-transform active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
            
            <div className="relative h-40">
              <img 
                src={selectedListing.image} 
                className="w-full h-full object-cover" 
                alt={selectedListing.title}
              />
              <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-full flex items-center gap-1 shadow-md">
                <Star className="w-3.5 h-3.5 text-mango-yellow fill-mango-yellow" />
                <span className="text-xs font-bold text-gray-900">{selectedListing.rating}</span>
              </div>
            </div>
            
            <div className="p-5">
              <div className="mb-2">
                <div className="flex items-center gap-1.5 mb-1.5">
                  <span className={`w-2 h-2 rounded-full ${selectedListing.type === 'hire' ? 'bg-[#008080]' : 'bg-[#FFB100]'}`}></span>
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{selectedListing.category}</span>
                </div>
                <h4 className="font-bold text-lg text-gray-900 leading-tight">{selectedListing.title}</h4>
              </div>
              
              <div className="flex items-center gap-1 text-sm text-gray-500 mb-4">
                <MapPin className="w-4 h-4" />
                {selectedListing.distance} {t('map.away')}
              </div>
              
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                <div className="flex flex-col">
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wide">{t('map.rate')}</span>
                  <div className="flex items-baseline gap-1">
                    <span className="font-bold text-gray-900 text-lg">₱{selectedListing.price}</span>
                    <span className="text-gray-500 text-xs">/{selectedListing.priceUnit}</span>
                  </div>
                </div>
                <button 
                  onClick={() => onSelectListing(selectedListing)}
                  className={`text-sm font-bold px-5 py-2.5 rounded-xl text-white shadow-sm transition-all hover:shadow-md active:scale-95 ${selectedListing.type === 'hire' ? 'bg-[#008080] hover:bg-[#006666]' : 'bg-[#FFB100] hover:bg-[#E69F00]'}`}
                >
                  {t('map.viewDetails')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Map Controls & Legend Overlay */}
      <div className="absolute bottom-6 right-6 z-[1000] flex flex-col gap-3">
        <button 
          onClick={handleRecenter}
          className="bg-white p-3.5 rounded-2xl shadow-xl border border-gray-100 text-gray-700 hover:text-[#008080] transition-all active:scale-95"
          title="Recenter to my location"
        >
          <MapPin className="w-5 h-5" />
        </button>
      </div>

      <div className="absolute bottom-6 left-6 z-[1000] hidden md:block pointer-events-none">
        <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl shadow-xl border border-gray-100 space-y-2 pointer-events-auto">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-1">{t('map.nearby')} ({listings.length})</p>
          <div className="flex items-center gap-3 px-1 mt-2">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-[#008080] shadow-sm"></div>
              <span className="text-xs font-semibold text-gray-700">{t('map.services')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-[#FFB100] shadow-sm"></div>
              <span className="text-xs font-semibold text-gray-700">{t('map.equipment')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
