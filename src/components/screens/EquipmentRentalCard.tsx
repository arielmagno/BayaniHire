import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Star, Calendar, DollarSign, Wrench, CheckCircle } from 'lucide-react';
import { Badge } from '../ui';

interface EquipmentRentalCardProps {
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

export const EquipmentRentalCard: React.FC<EquipmentRentalCardProps> = ({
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
        boxShadow: isDragging ? '0 10px 40px rgba(0,0,0,0.2)' : '0 4px 20px rgba(0,0,0,0.1)',
      }}
      className="absolute w-full h-full bg-white rounded-3xl overflow-hidden"
    >
      <div className="relative h-[60%]">
        <img
          src={equipment.photos[currentPhotoIndex]}
          alt={equipment.name}
          className="w-full h-full object-cover"
        />
        
        <div className="absolute top-4 left-4 right-4 flex gap-1">
          {equipment.photos.map((_, index) => (
            <div
              key={index}
              className={`flex-1 h-1 rounded-full ${
                index === currentPhotoIndex ? 'bg-white' : 'bg-white/30'
              }`}
            />
          ))}
        </div>
        
        <div className="absolute top-4 right-4">
          <Badge variant={equipment.available ? 'success' : 'default'}>
            {equipment.available ? 'Available' : 'Booked'}
          </Badge>
        </div>
        
        <div className="absolute bottom-4 left-4">
          <Badge variant="outline" className="bg-white/90 backdrop-blur">
            <Wrench className="w-3 h-3 mr-1" />
            {equipment.category}
          </Badge>
        </div>
      </div>
      
      <div className="h-[40%] p-6 flex flex-col">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold text-gray-900 mb-1 truncate">
              {equipment.name}
            </h2>
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                <span>{equipment.distance} km away</span>
              </div>
              <div className="flex items-center gap-1">
                <Star className="w-4 h-4 text-yellow-500 fill-current" />
                <span className="font-medium">{equipment.rating}</span>
                <span className="text-gray-500">({equipment.reviewCount})</span>
              </div>
            </div>
          </div>
          {equipment.verified && (
            <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0 ml-2" />
          )}
        </div>
        
        <p className="text-sm text-gray-600 mb-3">
          Owner: <span className="font-medium text-gray-900">{equipment.owner}</span>
        </p>
        
        <div className="flex items-center gap-4 mb-3 p-3 bg-[#16A696]/10 rounded-xl">
          <div className="flex items-baseline gap-1">
            <DollarSign className="w-4 h-4 text-[#16A696]" />
            <span className="text-2xl font-bold text-[#16A696]">
              ₱{equipment.dailyRate}
            </span>
            <span className="text-sm text-gray-600">/day</span>
          </div>
          {equipment.weeklyRate && (
            <>
              <div className="w-px h-6 bg-gray-300" />
              <div className="flex items-baseline gap-1">
                <span className="text-lg font-semibold text-gray-700">
                  ₱{equipment.weeklyRate}
                </span>
                <span className="text-sm text-gray-600">/week</span>
              </div>
            </>
          )}
        </div>
        
        <div className="flex-1 min-h-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-semibold text-gray-700">Condition:</span>
            <Badge variant="success">{equipment.condition}</Badge>
          </div>
          <div className="flex flex-wrap gap-1">
            {equipment.specifications.slice(0, 3).map((spec) => (
              <span
                key={spec}
                className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded-full"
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
