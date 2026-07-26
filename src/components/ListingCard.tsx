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
      className="group cursor-pointer flex flex-col bg-wh rounded-[28px] shadow-sm border border-line overflow-hidden transition-shadow hover:shadow-premium w-full font-body"
      style={{ minHeight: 320, width: '100%' }}
    >
      {/* Image */}
      <div className="relative w-full" style={{ height: 140 }}>
        <img
          src={listing.image}
          alt={listing.title}
          className="w-full h-full object-cover"
          style={{ borderTopLeftRadius: 28, borderTopRightRadius: 28 }}
          referrerPolicy="no-referrer"
        />
        {/* Verified Badge */}
        <div
          className={`absolute top-2 left-2 px-2 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${listing.isVerified ? 'bg-d60 text-wh' : 'bg-neg text-wh'}`}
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
          className="absolute top-1 right-1 min-h-11 min-w-11 flex items-center justify-center rounded-full bg-wh hover:bg-bg transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
          aria-label={isLiked ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Heart className={`w-5 h-5 ${isLiked ? 'fill-a50 text-a50' : 'text-i3'}`} />
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-col grow px-4 py-3 gap-1">
        <h3 className="font-brand font-semibold text-[17px] leading-tight text-i0 line-clamp-2">
          {listing.title}
        </h3>
        <span className="text-xs text-i2 font-medium">{listing.category}</span>
        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center gap-2 text-xs text-i2">
            <MapPin className="w-4 h-4" />
            <span>{listing.distance}</span>
            <Star className="w-4 h-4 text-g50 ml-2" />
            <span>{listing.rating}</span>
          </div>
          <div className="text-right">
            <span className="text-base font-bold text-d60">₱{listing.price}</span>
            <span className="text-xs text-i2">/{listing.priceUnit}</span>
          </div>
        </div>
        <button className="mt-4 w-full min-h-11 py-2 rounded-xl bg-a50 text-wh font-bold text-sm shadow-apoy hover:bg-a60 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]">
          {listing.isUnlocked ? 'View Details' : isLabor ? 'View Job' : 'View Item'}
        </button>
      </div>
    </div>
  );
};
