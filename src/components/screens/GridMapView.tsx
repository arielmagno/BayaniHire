import React, { useState } from 'react';
import { Map as MapIcon, Grid3x3, Filter, MapPin, Star, DollarSign } from 'lucide-react';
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
  lat: number;
  lng: number;
}

interface GridMapViewProps {
  profiles: Profile[];
  onProfileClick: (profileId: string) => void;
  onFilterClick: () => void;
}

export const GridMapView: React.FC<GridMapViewProps> = ({
  profiles,
  onProfileClick,
  onFilterClick,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  
  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      <div className="bg-white px-6 py-4 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-gray-900">Browse All</h1>
          <button
            onClick={onFilterClick}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <Filter className="w-6 h-6 text-gray-600" />
          </button>
        </div>
        
        <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
          <button
            onClick={() => setViewMode('grid')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              viewMode === 'grid'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600'
            }`}
          >
            <Grid3x3 className="w-4 h-4" />
            Grid
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
              viewMode === 'map'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600'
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
            <div className="absolute inset-0 bg-gray-300">
              <div className="w-full h-full flex items-center justify-center text-gray-600">
                <div className="text-center">
                  <MapIcon className="w-16 h-16 mx-auto mb-2 text-gray-400" />
                  <p>Map view would render here</p>
                  <p className="text-sm mt-1">Using Pigeon Maps or similar</p>
                </div>
              </div>
            </div>
            
            {selectedProfile && (
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <div className="bg-white rounded-2xl p-4 shadow-2xl max-w-md mx-auto">
                  <div className="flex gap-3">
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-gray-200 flex-shrink-0">
                      <img
                        src={selectedProfile.photo}
                        alt={selectedProfile.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-gray-900 text-lg mb-1 truncate">
                        {selectedProfile.name}
                      </h3>
                      <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                        <MapPin className="w-3 h-3" />
                        <span>{selectedProfile.distance} km away</span>
                        <span>•</span>
                        <Star className="w-3 h-3 text-yellow-500 fill-current" />
                        <span>{selectedProfile.rating}</span>
                      </div>
                      {selectedProfile.hourlyRate && (
                        <div className="flex items-center gap-1 text-[#16A696] font-semibold">
                          <DollarSign className="w-4 h-4" />
                          <span>₱{selectedProfile.hourlyRate}/hr</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => onProfileClick(selectedProfile.id)}
                    className="w-full mt-3 py-2 bg-[#16A696] hover:bg-[#0E7A6F] text-white rounded-xl font-medium transition-colors"
                  >
                    View Profile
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
