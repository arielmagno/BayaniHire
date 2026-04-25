import React, { useState, FC } from 'react';
import { KB_TrustBadge, KB_HustleButton } from './Atoms';
import { MapPin, Star, Heart, ShieldCheck, AlertCircle } from 'lucide-react';

export interface Listing {
  id: string;
  title: string;
  type: 'hire' | 'rent';
  category: string;
  price: number;
  priceUnit: 'hr' | 'day' | 'service';
  image: string;
  distance: string;
  location: { lat: number, lng: number };
  rating: number;
  isVerified: boolean;
  isUnlocked: boolean;
  ownerName?: string;
  address?: string;
  contactNumber?: string;
  skills?: string[];
  portfolio?: string[];
  experience?: number;
  description?: string;
  reviews?: {
    userName: string;
    comment: string;
    rating: number;
    date: string;
  }[];
}

interface ListingCardProps {
  listing: Listing;
  onUnlock: (id: string) => void;
}

export const KB_ListingCard: FC<ListingCardProps> = ({ listing, onUnlock }) => {
  const isLabor = listing.type === 'hire';
  const [isLiked, setIsLiked] = useState(false);
  
  return (
    <div 
      onClick={() => onUnlock(listing.id)}
      className="group cursor-pointer flex flex-col h-full bg-white rounded-xl overflow-hidden kb-card-hover border border-gray-100 relative"
    >
      {/* Visual Header */}
      <div className="relative aspect-[16/10] w-full bg-gray-100">
        <img 
          src={listing.image} 
          alt={listing.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
        
        {/* Verification Tag */}
        <div className={`absolute top-3 left-3 px-2.5 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-lg flex items-center gap-1.5 z-10 backdrop-blur-sm transition-all ${
          listing.isVerified 
            ? 'bg-bayanihan-teal text-white ring-2 ring-white/50' 
            : 'bg-red-500 text-white ring-2 ring-white/50'
        }`}>
          {listing.isVerified ? (
            <ShieldCheck className="w-3.5 h-3.5" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5" />
          )}
          {listing.isVerified ? 'Verified' : 'Unverified'}
        </div>
        
        {/* Favorite Button */}
        <button 
          onClick={(e) => { e.stopPropagation(); setIsLiked(!isLiked); }}
          className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-white/20 transition-colors z-10"
        >
          <Heart className={`w-5 h-5 transition-all ${isLiked ? 'fill-red-500 text-red-500' : 'text-white'}`} />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-grow">
        <div className="mb-2">
          <span className={`text-[10px] font-bold uppercase tracking-widest ${isLabor ? 'text-bayanihan-teal' : 'text-mango-yellow-dark'}`}>
            {isLabor ? 'Service Request' : 'Rental Item'}
          </span>
        </div>

        <div className="flex justify-between items-start gap-2 mb-1">
          <h3 className="font-sans font-semibold text-base leading-snug line-clamp-2 text-gray-800">{listing.title}</h3>
          <div className="flex items-center gap-1 text-sm font-medium shrink-0">
            <Star className="w-3.5 h-3.5 text-gray-900 fill-gray-900" />
            <span>{listing.rating}</span>
          </div>
        </div>

        <p className="text-gray-500 text-sm mb-2">{listing.category}</p>

        <div className="flex items-center gap-1 text-gray-400 text-xs mb-4">
          <MapPin className="w-3 h-3" />
          <span>{listing.distance} away</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-sm text-gray-500 font-medium">From</span>
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold text-gray-900">₱{listing.price}</span>
              <span className="text-gray-500 text-xs">/{listing.priceUnit}</span>
            </div>
          </div>

          <button 
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${isLabor ? 'bg-bayanihan-teal text-white hover:bg-bayanihan-teal-light' : 'bg-mango-yellow text-gray-900 hover:bg-mango-yellow-dark'}`}
          >
            {listing.isUnlocked ? 'View Details' : (isLabor ? 'View Job' : 'View Item')}
          </button>
        </div>
      </div>
    </div>
  );
}
