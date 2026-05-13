import {
  DollarSign,
  Filter,
  Grid3x3,
  Map as MapIcon,
  MapPin,
  Navigation,
  Star,
  User,
} from 'lucide-react';
import { Map, Marker, ZoomControl } from 'pigeon-maps';
import React, { useState } from 'react';
import { Badge } from '../ui';

type ViewMode = 'grid' | 'map';

interface Profile {
  id: string;
  name: string;
  photo: string;
  distance: number;
  rating: number;
  hourlyRate?: number;
  dailyRate?: number;
  skills: string[];
  available: boolean;
  yearsOfExperience?: number;
  lat: number;
  lng: number;
}

interface GridMapViewProps {
  profiles: Profile[];
  onProfileClick: (profileId: string) => void;
  onFilterClick: () => void;
  userLocation?: { lat: number; lng: number };
}

export const GridMapView: React.FC<GridMapViewProps> = ({
  profiles,
  onProfileClick,
  onFilterClick,
  userLocation = { lat: 10.3157, lng: 123.8854 }, // Default to Cebu City
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [center, setCenter] = useState<[number, number]>([userLocation.lat, userLocation.lng]);
  const [zoom, setZoom] = useState(14);

  const handleRecenter = () => {
    setCenter([userLocation.lat, userLocation.lng]);
    setZoom(14);
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      <div className="bg-white px-6 py-4 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-gray-900">Browse All</h1>
          <button onClick={onFilterClick} className="p-2 hover:bg-gray-100 rounded-full">
            <Filter className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
          <button
            onClick={() => setViewMode('grid')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              viewMode === 'grid' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
            }`}
          >
            <Grid3x3 className="w-4 h-4" />
            Grid
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              viewMode === 'map' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            Map
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {viewMode === 'grid' ? (
          <div className="h-full overflow-y-auto p-6">
            <div className="grid grid-cols-2 gap-4 max-w-2xl mx-auto">
              {profiles.map((profile) => (
                <button
                  key={profile.id}
                  onClick={() => onProfileClick(profile.id)}
                  className="rounded-2xl overflow-hidden shadow-md hover:shadow-lg transition-shadow bg-white"
                >
                  <div className="aspect-[3/4] bg-gray-200 relative">
                    <img
                      src={profile.photo}
                      alt={profile.name}
                      className="w-full h-full object-cover"
                    />

                    <div className="absolute top-2 right-2">
                      <Badge variant={profile.available ? 'success' : 'default'}>
                        {profile.available ? 'Available' : 'Busy'}
                      </Badge>
                    </div>

                    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/60" />

                    <div className="absolute bottom-2 left-2 flex items-center gap-1 text-white text-xs">
                      <MapPin className="w-3 h-3" />
                      <span>{profile.distance} km</span>
                    </div>
                  </div>

                  <div className="p-3">
                    <h3 className="font-semibold text-gray-900 truncate">{profile.name}</h3>
                    <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                      <Star className="w-3 h-3 text-yellow-500 fill-current" />
                      <span>{profile.rating}</span>
                      {profile.hourlyRate && (
                        <>
                          <span>•</span>
                          <span className="font-medium">₱{profile.hourlyRate}/hr</span>
                        </>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {profile.skills.slice(0, 2).map((skill) => (
                        <span
                          key={skill}
                          className="text-xs px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="relative h-full">
            {/* Map */}
            <div className="absolute inset-0">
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

                {/* User Location Marker */}
                <Marker width={48} anchor={[userLocation.lat, userLocation.lng]}>
                  <div className="relative">
                    <div className="w-12 h-12 bg-blue-600 rounded-full border-[3px] border-white shadow-xl flex items-center justify-center text-white relative z-10">
                      <User className="w-6 h-6" />
                    </div>
                    <div className="absolute -inset-2 bg-blue-400 rounded-full animate-ping opacity-25" />
                  </div>
                </Marker>

                {/* Worker Markers */}
                {profiles.map((profile) => (
                  <Marker
                    key={profile.id}
                    width={selectedProfile?.id === profile.id ? 48 : 40}
                    anchor={[profile.lat, profile.lng]}
                  >
                    <button
                      className={`rounded-full border-[3px] border-white shadow-lg hover:scale-110 transition-transform ${
                        selectedProfile?.id === profile.id ? 'ring-4 ring-[#16A696]' : ''
                      } ${profile.available ? 'bg-[#16A696]' : 'bg-gray-400'}`}
                      style={{
                        width: selectedProfile?.id === profile.id ? '48px' : '40px',
                        height: selectedProfile?.id === profile.id ? '48px' : '40px',
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProfile(profile);
                        setCenter([profile.lat, profile.lng]);
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      <img
                        src={profile.photo}
                        alt={profile.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    </button>
                  </Marker>
                ))}
              </Map>
            </div>

            {/* Recenter Button */}
            <div className="absolute top-4 right-4 z-10">
              <button
                onClick={handleRecenter}
                className="bg-white p-3 rounded-full shadow-lg hover:bg-gray-50 transition-colors"
                title="Go to my location"
              >
                <Navigation className="w-5 h-5 text-[#16A696]" />
              </button>
            </div>

            {/* Selected Profile Preview - Bottom Overlay */}
            {selectedProfile && (
              <div className="absolute bottom-0 left-0 right-0 p-4 pointer-events-none z-20">
                <div className="bg-white rounded-2xl p-4 shadow-2xl max-w-md mx-auto pointer-events-auto">
                  {/* Close button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProfile(null);
                    }}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-700 transition-colors"
                  >
                    ×
                  </button>

                  <div className="flex gap-3 mb-3">
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-200 flex-shrink-0">
                      <img
                        src={selectedProfile.photo}
                        alt={selectedProfile.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-900 text-base mb-1 truncate">
                        {selectedProfile.name}
                      </h3>

                      {/* Stats Row */}
                      <div className="flex items-center gap-2 text-xs text-gray-600 mb-2">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          <span className="font-medium">
                            {selectedProfile.distance.toFixed(1)} km
                          </span>
                        </div>
                        <span className="text-gray-400">•</span>
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 text-yellow-500 fill-current" />
                          <span className="font-medium">{selectedProfile.rating?.toFixed(1)}</span>
                        </div>
                        {selectedProfile.yearsOfExperience && (
                          <>
                            <span className="text-gray-400">•</span>
                            <span className="font-medium">
                              {selectedProfile.yearsOfExperience}+ yrs
                            </span>
                          </>
                        )}
                      </div>

                      {/* Rate */}
                      {selectedProfile.hourlyRate && (
                        <div className="flex items-center gap-1 text-[#16A696] font-bold text-sm">
                          <DollarSign className="w-4 h-4" />
                          <span>₱{selectedProfile.hourlyRate}/hr</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Skills Tags */}
                  {selectedProfile.skills && selectedProfile.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {selectedProfile.skills.slice(0, 3).map((skill) => (
                        <span
                          key={skill}
                          className="text-xs px-2.5 py-1 bg-gray-100 text-gray-700 rounded-full font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                      {selectedProfile.skills.length > 3 && (
                        <span className="text-xs px-2.5 py-1 text-gray-500 font-medium">
                          +{selectedProfile.skills.length - 3} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* View Full Profile Button */}
                  <button
                    onClick={() => onProfileClick(selectedProfile.id)}
                    className="w-full py-2.5 bg-[#16A696] hover:bg-[#0E7A6F] text-white rounded-xl font-semibold text-sm transition-colors shadow-sm"
                  >
                    View Full Profile
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
