import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Filter, MapPin, Star, CheckCircle } from 'lucide-react';
import { Badge } from '../ui';

interface Match {
  id: string;
  name: string;
  photo: string;
  lastMessage?: string;
  unread: boolean;
  matchedAt: string;
  skills: string[];
  rating?: number;
  distance: number;
  location: { lat: number; lng: number; address?: string };
  availability?: { availableNow: boolean };
}

interface MatchesListProps {
  matches: Match[];
  onMatchClick: (matchId: string) => void;
  currentTab?: 'workers' | 'rentals';
  onTabChange?: (tab: 'workers' | 'rentals') => void;
}

export const MatchesList: React.FC<MatchesListProps> = ({
  matches,
  onMatchClick,
  currentTab = 'workers',
  onTabChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  
  const filteredMatches = matches.filter(match =>
    match.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      <div className="bg-white px-6 pt-6 pb-4 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-3xl font-bold text-gray-900">Matches</h1>
          <button className="p-2 hover:bg-gray-100 rounded-full">
            <Filter className="w-6 h-6 text-gray-600" />
          </button>
        </div>
        
        {onTabChange && (
          <div className="flex gap-4 mb-4">
            <button
              onClick={() => onTabChange('workers')}
              className={`pb-2 font-medium text-sm transition-colors relative ${
                currentTab === 'workers'
                  ? 'text-[#16A696]'
                  : 'text-gray-600'
              }`}
            >
              Workers
              {currentTab === 'workers' && (
                <motion.div
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#16A696]"
                  layoutId="tab-indicator"
                />
              )}
            </button>
            <button
              onClick={() => onTabChange('rentals')}
              className={`pb-2 font-medium text-sm transition-colors relative ${
                currentTab === 'rentals'
                  ? 'text-[#16A696]'
                  : 'text-gray-600'
              }`}
            >
              Rentals
              {currentTab === 'rentals' && (
                <motion.div
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#16A696]"
                  layoutId="tab-indicator"
                />
              )}
            </button>
          </div>
        )}
        
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search matches..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-12 pl-12 pr-4 bg-gray-100 rounded-xl text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-[#16A696]"
          />
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto p-6">
        {filteredMatches.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 max-w-2xl mx-auto">
            {filteredMatches.map((match, index) => (
              <motion.button
                key={match.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => onMatchClick(match.id)}
                className="relative rounded-2xl overflow-hidden shadow-md hover:shadow-lg transition-shadow"
              >
                <div className="aspect-[3/4] bg-gray-200 relative">
                  <img
                    src={match.photo}
                    alt={match.name}
                    className="w-full h-full object-cover"
                  />
                  
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/70" />
                  
                  {/* Availability Badge */}
                  {match.availability?.availableNow && (
                    <div className="absolute top-2 right-2">
                      <Badge variant="success" className="text-xs font-semibold">
                        Available
                      </Badge>
                    </div>
                  )}
                  
                  {/* Unread Indicator */}
                  {match.unread && (
                    <div className="absolute top-2 left-2 w-3 h-3 bg-red-500 rounded-full border-2 border-white" />
                  )}
                  
                  {/* Profile Info Overlay */}
                  <div className="absolute bottom-0 left-0 right-0 p-3">
                    {/* Name with enhanced visibility */}
                    <div className="bg-black/50 backdrop-blur-md inline-block px-3 py-1.5 rounded-lg mb-2">
                      <h3 className="font-bold text-white text-lg" style={{ textShadow: '0 2px 4px rgba(0,0,0,0.8)' }}>
                        {match.name}
                      </h3>
                    </div>
                    
                    {/* Distance and Rating */}
                    <div className="flex items-center gap-3 text-white text-xs mb-2">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span>{match.distance.toFixed(1)} km</span>
                      </div>
                      {match.rating && (
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                          <span>{match.rating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                    
                    {/* Top 2 Skills */}
                    <div className="flex flex-wrap gap-1">
                      {match.skills.slice(0, 2).map((skill, idx) => {
                        const bgColors = ['bg-[#FDB913]', 'bg-[#16A696]'];
                        const textColors = ['text-gray-900', 'text-white'];
                        return (
                          <span
                            key={skill}
                            className={`px-2 py-0.5 ${bgColors[idx % 2]} ${textColors[idx % 2]} backdrop-blur-sm rounded-md text-xs font-semibold shadow-md`}
                          >
                            {skill}
                          </span>
                        );
                      })}
                      {match.skills.length > 2 && (
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-900 backdrop-blur-sm rounded-md text-xs font-semibold shadow-md">
                          +{match.skills.length - 2}
                        </span>
                      )}
                    </div>
                    
                    {/* Match Time */}
                    <p className="text-xs text-white/70 mt-2">Matched {match.matchedAt}</p>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-2xl font-semibold text-gray-900 mb-2">
              {searchQuery ? 'No matches found' : 'No matches yet'}
            </p>
            <p className="text-gray-600">
              {searchQuery ? 'Try a different search' : 'Keep swiping to find matches!'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
