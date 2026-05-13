import { motion } from 'framer-motion';
import { DollarSign, Grid3x3, MapIcon, MapPin, Navigation, Star, User } from 'lucide-react';
import { Map, Marker, ZoomControl } from 'pigeon-maps';
import React, { useState } from 'react';
import { formatPHP } from '../../lib/utils';
import { Avatar, VerificationBadge } from '../ui';
import { GrabTopBar } from '../ui/GrabUI';

type ViewMode = 'grid' | 'map';

interface Profile {
  id: string;
  name: string;
  photo?: string;
  photoURL?: string;
  initials?: string;
  accentColor?: string;
  distance: number;
  rating: number;
  hourlyRate?: number;
  dailyRate?: number;
  skills: string[];
  available?: boolean;
  availability?: string;
  verificationTier?: string;
  yearsOfExperience?: number;
  lat?: number;
  lng?: number;
}

interface GridMapViewV2Props {
  profiles: Profile[];
  onProfileClick: (profileId: string) => void;
  onBack?: () => void;
  userLocation?: { lat: number; lng: number };
}

export const GridMapViewV2: React.FC<GridMapViewV2Props> = ({
  profiles,
  onProfileClick,
  onBack,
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
    <div className="h-screen flex flex-col bg-bg">
      {/* Header */}
      <GrabTopBar title="Browse All" sub={`${profiles.length} workers available`} onBack={onBack} />

      {/* View Mode Toggle */}
      <div className="px-5 py-3 bg-wh border-b border-line">
        <div className="flex gap-2 p-1 bg-bg rounded-xl">
          <button
            onClick={() => setViewMode('grid')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              viewMode === 'grid' ? 'bg-wh text-i0 shadow-sm' : 'text-i2 hover:bg-d5'
            }`}
          >
            <Grid3x3 className="w-4 h-4" />
            Grid
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              viewMode === 'map' ? 'bg-wh text-i0 shadow-sm' : 'text-i2 hover:bg-d5'
            }`}
          >
            <MapIcon className="w-4 h-4" />
            Mapss
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {viewMode === 'grid' ? (
          <div className="h-full overflow-y-auto p-5">
            <div className="grid grid-cols-2 gap-3">
              {profiles.map((profile) => {
                const photoUrl = profile.photo || profile.photoURL;
                const isAvailable = profile.available || profile.availability === 'available';

                return (
                  <motion.button
                    key={profile.id}
                    onClick={() => onProfileClick(profile.id)}
                    className="card-grab overflow-hidden text-left"
                    whileTap={{ scale: 0.97 }}
                  >
                    <div className="aspect-[3/4] bg-d5 relative">
                      {photoUrl ? (
                        <img
                          src={photoUrl}
                          alt={profile.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-4xl text-d40">
                          {profile.initials || profile.name[0]}
                        </div>
                      )}

                      {/* Availability Badge */}
                      {isAvailable && (
                        <div className="absolute top-2 right-2 px-2 py-1 bg-pos text-wh text-xs font-semibold rounded-full flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-wh" />
                          Available
                        </div>
                      )}

                      {/* Gradient Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-i0/60" />

                      {/* Distance */}
                      <div className="absolute bottom-2 left-2 flex items-center gap-1 text-wh text-xs font-medium">
                        <MapPin className="w-3 h-3" />
                        {profile.distance.toFixed(1)} km
                      </div>
                    </div>

                    <div className="p-3">
                      <div className="flex items-center gap-1 mb-1">
                        <h3 className="font-brand font-semibold text-i0 text-sm truncate flex-1">
                          {profile.name}
                        </h3>
                        {profile.verificationTier === 'verified' && (
                          <VerificationBadge tier={2} size="sm" />
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs text-i2 mb-2">
                        <div className="flex items-center gap-0.5">
                          <Star className="w-3 h-3 fill-g50 text-g50" />
                          <span className="font-medium">{profile.rating?.toFixed(1) || 'N/A'}</span>
                        </div>
                        {profile.hourlyRate && (
                          <>
                            <span>•</span>
                            <span className="font-semibold text-d60">
                              {formatPHP(profile.hourlyRate)}/hr
                            </span>
                          </>
                        )}
                        {!profile.hourlyRate && profile.dailyRate && (
                          <>
                            <span>•</span>
                            <span className="font-semibold text-d60">
                              {formatPHP(profile.dailyRate)}/day
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {profile.skills.slice(0, 2).map((skill) => (
                          <span
                            key={skill}
                            className="text-xs px-2 py-0.5 bg-d5 text-d70 rounded-full"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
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
                {profiles.map((profile) => {
                  const photoUrl = profile.photo || profile.photoURL;
                  const isAvailable = profile.available || profile.availability === 'available';

                  return (
                    <Marker
                      key={profile.id}
                      width={selectedProfile?.id === profile.id ? 48 : 40}
                      anchor={[profile.lat, profile.lng]}
                    >
                      <button
                        className={`rounded-full border-[3px] border-white shadow-lg hover:scale-110 transition-transform ${
                          selectedProfile?.id === profile.id ? 'ring-4 ring-d60' : ''
                        } ${isAvailable ? 'bg-d60' : 'bg-i2'}`}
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
                        {photoUrl ? (
                          <img
                            src={photoUrl}
                            alt={profile.name}
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full rounded-full flex items-center justify-center text-wh font-bold">
                            {profile.initials || profile.name[0]}
                          </div>
                        )}
                      </button>
                    </Marker>
                  );
                })}
              </Map>
            </div>

            {/* Recenter Button */}
            <div className="absolute top-4 right-4 z-10">
              <button
                onClick={handleRecenter}
                className="bg-wh p-3 rounded-full shadow-lg hover:bg-d5 transition-colors"
                title="Go to my location"
              >
                <Navigation className="w-5 h-5 text-d60" />
              </button>
            </div>

            {/* Selected Profile Card - Bottom Overlay */}
            {selectedProfile && (
              <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 100, opacity: 0 }}
                className="absolute bottom-0 left-0 right-0 p-4 pointer-events-none z-20"
              >
                <div className="card-grab p-4 max-w-md mx-auto pointer-events-auto shadow-2xl">
                  {/* Close button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProfile(null);
                    }}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-d5 hover:bg-d10 flex items-center justify-center text-i1 transition-colors"
                  >
                    ×
                  </button>

                  <div className="flex gap-3 mb-3">
                    <Avatar
                      src={selectedProfile.photo || selectedProfile.photoURL}
                      alt={selectedProfile.name}
                      size={64}
                      className="flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-brand font-bold text-i0 text-base truncate">
                          {selectedProfile.name}
                        </h3>
                        {selectedProfile.verificationTier === 'verified' && (
                          <VerificationBadge tier={2} size="sm" />
                        )}
                      </div>

                      {/* Stats Row */}
                      <div className="flex items-center gap-3 text-xs text-i2 mb-2">
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          <span className="font-medium">
                            {selectedProfile.distance.toFixed(1)} km
                          </span>
                        </div>
                        <span className="text-i3">•</span>
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 fill-g50 text-g50" />
                          <span className="font-medium">{selectedProfile.rating?.toFixed(1)}</span>
                        </div>
                        {selectedProfile.yearsOfExperience && (
                          <>
                            <span className="text-i3">•</span>
                            <span className="font-medium">
                              {selectedProfile.yearsOfExperience}+ yrs
                            </span>
                          </>
                        )}
                      </div>

                      {/* Rate */}
                      {selectedProfile.hourlyRate && (
                        <div className="flex items-center gap-1 text-d60 font-bold text-sm">
                          <DollarSign className="w-4 h-4" />
                          <span>{formatPHP(selectedProfile.hourlyRate)}/hr</span>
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
                          className="text-xs px-2.5 py-1 bg-d5 text-d70 rounded-full font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                      {selectedProfile.skills.length > 3 && (
                        <span className="text-xs px-2.5 py-1 text-i2 font-medium">
                          +{selectedProfile.skills.length - 3} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* View Full Profile Button */}
                  <button
                    onClick={() => onProfileClick(selectedProfile.id)}
                    className="w-full py-2.5 bg-d60 hover:bg-d70 text-wh rounded-xl font-semibold text-sm transition-colors shadow-sm"
                  >
                    View Full Profile
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default GridMapViewV2;
