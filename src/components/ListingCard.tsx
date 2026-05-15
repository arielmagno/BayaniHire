import { AlertCircle, Heart, MapPin, ShieldCheck, Star } from 'lucide-react';
import type { FC } from 'react';
import { useState } from 'react';

export interface Listing {
  id: string;
  title: string;
  type: 'hire' | 'rent';
  category: string;
  price: number;
  priceUnit: 'hr' | 'day' | 'service';
  image: string;
  distance: string;
  location: { lat: number; lng: number };
  rating: number;
  isVerified: boolean;
  isUnlocked: boolean;
  ownerName?: string;
  ownerId?: string;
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
      className="group cursor-pointer flex flex-col bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden transition hover:shadow-lg w-full"
      style={{ minHeight: 320, width: '100%' }}
    >
      {/* Image */}
      <div className="relative w-full" style={{ height: 140 }}>
        <img
          src={listing.image}
          alt={listing.title}
          className="w-full h-full object-cover"
          style={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
          referrerPolicy="no-referrer"
        />
        {/* Verified Badge */}
        <div
          className={`absolute top-2 left-2 px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 shadow ${listing.isVerified ? 'bg-bayanihan-teal text-white' : 'bg-red-500 text-white'}`}
        >
          {listing.isVerified ? (
            <ShieldCheck className="w-4 h-4" />
          ) : (
            <AlertCircle className="w-4 h-4" />
          )}
          {listing.isVerified ? 'Verified' : 'Unverified'}
        </div>
        {/* Favorite */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsLiked(!isLiked);
          }}
          className="absolute top-2 right-2 p-1.5 rounded-full bg-white/80 hover:bg-white transition"
        >
          <Heart className={`w-5 h-5 ${isLiked ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-col grow px-4 py-3 gap-1">
        <h3 className="font-brand font-semibold text-lg leading-tight text-gray-900 line-clamp-2">
          {listing.title}
        </h3>
        <span className="text-xs text-gray-400 font-medium">{listing.category}</span>
        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <MapPin className="w-4 h-4" />
            <span>{listing.distance}</span>
            <Star className="w-4 h-4 text-yellow-400 ml-2" />
            <span>{listing.rating}</span>
          </div>
          <div className="text-right">
            <span className="text-base font-bold text-bayanihan-teal">₱{listing.price}</span>
            <span className="text-xs text-gray-400">/{listing.priceUnit}</span>
          </div>
        </div>
        <button className="mt-4 w-full py-2 rounded-xl bg-bayanihan-teal text-white font-bold text-sm shadow hover:bg-bayanihan-teal-light transition">
          {listing.isUnlocked ? 'View Details' : isLabor ? 'View Job' : 'View Item'}
        </button>
      </div>
    </div>
  );
};
