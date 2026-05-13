import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Star, CheckCircle, Wrench, Calendar } from 'lucide-react';
import { formatPHP } from '../../lib/utils';
import { VerificationBadge } from '../ui';

interface EquipmentRentalCardV2Props {
  equipment: {
    id: string;
    name: string;
    photos: string[];
    category: string;
    dailyRate: number;
    weeklyRate?: number;
    distance: number;
    rating: number;
    reviewCount: number;
    available: boolean;
    verified: boolean;
    owner: string;
    condition: string;
    specifications: string[];
  };
  style?: React.CSSProperties;
  isDragging?: boolean;
  dragX?: any;
}

export const EquipmentRentalCardV2: React.FC<EquipmentRentalCardV2Props> = ({
  equipment,
  style,
  isDragging,
  dragX,
}) => {
  const [currentPhotoIndex, setCurrentPhotoIndex] = React.useState(0);

  return (
    <motion.div
      style={{
        ...style,
        boxShadow: isDragging ? '0 20px 60px rgba(0,0,0,0.25)' : '0_4px_20px_rgba(0,0,0,0.12)',
      }}
      className="absolute w-full h-full bg-wh rounded-[22px] overflow-hidden"
    >
      {/* Image Section */}
      <div className="relative h-[58%]">
        <img
          src={equipment.photos[currentPhotoIndex]}
          alt={equipment.name}
          className="w-full h-full object-cover"
        />

        {/* Photo Indicators */}
        <div className="absolute top-3 left-3 right-3 flex gap-1.5">
          {equipment.photos.map((_, index) => (
            <div
              key={index}
              className={`flex-1 h-1 rounded-full transition-all ${
                index === currentPhotoIndex ? 'bg-wh' : 'bg-wh/30'
              }`}
            />
          ))}
        </div>

        {/* Availability Badge */}
        <div className="absolute top-3 right-3">
          {equipment.available ? (
            <div className="px-3 py-1.5 bg-pos text-wh rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-md">
              <span className="w-1.5 h-1.5 rounded-full bg-wh" />
              Available
            </div>
          ) : (
            <div className="px-3 py-1.5 bg-i1 text-wh rounded-full text-xs font-semibold shadow-md">
              Booked
            </div>
          )}
        </div>

        {/* Category Badge */}
        <div className="absolute bottom-3 left-3">
          <div className="px-3 py-1.5 bg-wh/95 backdrop-blur-sm rounded-full flex items-center gap-1.5 shadow-md">
            <Wrench className="w-3.5 h-3.5 text-d60" />
            <span className="text-xs font-semibold text-i0">{equipment.category}</span>
          </div>
        </div>

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-i0/20" />
      </div>

      {/* Content Section */}
      <div className="h-[42%] p-5 flex flex-col">
        {/* Title and Verification */}
        <div className="flex items-start justify-between mb-2">
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-brand font-bold text-i0 mb-1 truncate">{equipment.name}</h2>
            <div className="flex items-center gap-3 text-xs text-i2">
              <div className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                <span className="font-medium">{equipment.distance} km away</span>
              </div>
              <div className="flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-g50 text-g50" />
                <span className="font-semibold text-i0">{equipment.rating}</span>
                <span className="text-i2">({equipment.reviewCount})</span>
              </div>
            </div>
          </div>
          {equipment.verified && (
            <div className="flex-shrink-0 ml-2">
              <VerificationBadge tier={2} size="sm" />
            </div>
          )}
        </div>

        {/* Owner */}
        <p className="text-xs text-i2 mb-3">
          Owner: <span className="font-semibold text-i1">{equipment.owner}</span>
        </p>

        {/* Pricing Card */}
        <div className="flex items-center gap-3 mb-3 p-3 bg-d5 border border-d20 rounded-[14px]">
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-brand font-bold text-d70">
              {formatPHP(equipment.dailyRate)}
            </span>
            <span className="text-xs text-i2 font-medium">/day</span>
          </div>
          {equipment.weeklyRate && (
            <>
              <div className="w-px h-6 bg-line" />
              <div className="flex items-baseline gap-1">
                <span className="text-lg font-brand font-semibold text-i1">
                  {formatPHP(equipment.weeklyRate)}
                </span>
                <span className="text-xs text-i2 font-medium">/week</span>
              </div>
            </>
          )}
        </div>

        {/* Condition and Specs */}
        <div className="flex-1 min-h-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-semibold text-i1">Condition:</span>
            <div className="px-2 py-0.5 bg-pos/10 text-pos text-xs font-semibold rounded-full border border-pos/20">
              {equipment.condition}
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {equipment.specifications.slice(0, 3).map((spec) => (
              <span
                key={spec}
                className="text-xs px-2.5 py-1 bg-bg text-i1 font-medium rounded-full"
              >
                {spec}
              </span>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default EquipmentRentalCardV2;
