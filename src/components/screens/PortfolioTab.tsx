import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, DollarSign, User, ChevronLeft, ChevronRight } from 'lucide-react';
import { PortfolioItem } from '../../types/matching';
import { Badge } from '../ui';

interface PortfolioTabProps {
  items: PortfolioItem[];
  skills: string[];
}

export const PortfolioTab: React.FC<PortfolioTabProps> = ({ items, skills }) => {
  const [selectedSkill, setSelectedSkill] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<PortfolioItem | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const filteredItems = selectedSkill === 'all' 
    ? items 
    : items.filter(item => item.skillCategory === selectedSkill);

  const handleItemClick = (item: PortfolioItem) => {
    setSelectedItem(item);
    setCurrentImageIndex(0);
  };

  if (selectedItem) {
    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -20 }}
        className="space-y-4"
      >
        <button
          onClick={() => setSelectedItem(null)}
          className="flex items-center gap-2 text-[#16A696] font-medium mb-4"
        >
          <ChevronLeft className="w-5 h-5" />
          Back to Portfolio
        </button>

        {/* Image Gallery */}
        <div className="relative h-64 bg-gray-100 rounded-xl overflow-hidden">
          <img
            src={selectedItem.images[currentImageIndex]}
            alt={selectedItem.title}
            className="w-full h-full object-cover"
          />
          
          {selectedItem.images.length > 1 && (
            <>
              <div className="absolute top-4 left-4 right-4 flex gap-1">
                {selectedItem.images.map((_, index) => (
                  <div
                    key={index}
                    className={`flex-1 h-1 rounded-full ${
                      index === currentImageIndex ? 'bg-white' : 'bg-white/30'
                    }`}
                  />
                ))}
              </div>
              <div className="absolute inset-0 flex">
                <button
                  onClick={() => setCurrentImageIndex(Math.max(0, currentImageIndex - 1))}
                  className="flex-1"
                  disabled={currentImageIndex === 0}
                />
                <button
                  onClick={() => setCurrentImageIndex(Math.min(selectedItem.images.length - 1, currentImageIndex + 1))}
                  className="flex-1"
                  disabled={currentImageIndex === selectedItem.images.length - 1}
                />
              </div>
            </>
          )}
        </div>

        {/* Project Details */}
        <div className="space-y-3">
          <div>
            <Badge variant="default" className="mb-2">{selectedItem.skillCategory}</Badge>
            <h3 className="text-xl font-bold text-gray-900">{selectedItem.title}</h3>
          </div>

          <p className="text-gray-700 leading-relaxed">{selectedItem.description}</p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {selectedItem.completedDate && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="w-4 h-4" />
                <span>{new Date(selectedItem.completedDate).toLocaleDateString()}</span>
              </div>
            )}
            {selectedItem.projectDuration && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="w-4 h-4" />
                <span>{selectedItem.projectDuration}</span>
              </div>
            )}
            {selectedItem.budgetRange && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <DollarSign className="w-4 h-4" />
                <span>{selectedItem.budgetRange}</span>
              </div>
            )}
            {selectedItem.clientName && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <User className="w-4 h-4" />
                <span>{selectedItem.clientName}</span>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter by Skill */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        <button
          onClick={() => setSelectedSkill('all')}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
            selectedSkill === 'all'
              ? 'bg-[#16A696] text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          All ({items.length})
        </button>
        {skills.map((skill) => {
          const count = items.filter(item => item.skillCategory === skill).length;
          if (count === 0) return null;
          return (
            <button
              key={skill}
              onClick={() => setSelectedSkill(skill)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                selectedSkill === skill
                  ? 'bg-[#16A696] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {skill} ({count})
            </button>
          );
        })}
      </div>

      {/* Portfolio Grid */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500">No portfolio items yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filteredItems.map((item) => (
            <motion.button
              key={item.id}
              onClick={() => handleItemClick(item)}
              className="relative aspect-square rounded-xl overflow-hidden bg-gray-100"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <img
                src={item.images[0]}
                alt={item.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-3">
                <div className="text-left">
                  <p className="text-white font-semibold text-sm line-clamp-1">{item.title}</p>
                  <p className="text-white/80 text-xs">{item.skillCategory}</p>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
};
