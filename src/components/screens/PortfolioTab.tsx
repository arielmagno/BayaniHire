import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, DollarSign, FolderOpen, User, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from '../../context/TranslationContext';
import { PortfolioItem } from '../../types/matching';
import { Badge, EmptyPanel } from '../ui';

interface PortfolioTabProps {
  items: PortfolioItem[];
  skills: string[];
  onAddProject?: () => void;
}

export const PortfolioTab: React.FC<PortfolioTabProps> = ({ items, skills, onAddProject }) => {
  const { t } = useTranslation();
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
        className="space-y-4 font-body text-i0"
      >
        <button
          onClick={() => setSelectedItem(null)}
          className="flex items-center gap-2 text-d60 hover:text-d70 transition-colors font-body font-bold mb-4"
        >
          <ChevronLeft className="w-5 h-5" />
          Back to Portfolio
        </button>

        {/* Image Gallery */}
        <div className="relative h-64 bg-d5 border border-line rounded-card overflow-hidden">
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
                      index === currentImageIndex ? 'bg-wh' : 'bg-wh/30'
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
        <div className="bg-wh border border-line rounded-card p-5 space-y-3.5 shadow-sm">
          <div>
            <span className="inline-block px-3 py-1 bg-d5 text-d70 rounded-full font-body text-sm font-semibold border border-d30/15 mb-2.5">
              {selectedItem.skillCategory}
            </span>
            <h3 className="font-brand text-xl font-black text-i0">{selectedItem.title}</h3>
          </div>

          <p className="font-body text-base text-i1 leading-relaxed whitespace-pre-line">{selectedItem.description}</p>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-line/60">
            {selectedItem.completedDate && (
              <div className="flex items-center gap-2 font-body text-sm font-semibold text-i2">
                <Calendar className="w-4 h-4 text-d60 shrink-0" />
                <span>{new Date(selectedItem.completedDate).toLocaleDateString('en-PH')}</span>
              </div>
            )}
            {selectedItem.projectDuration && (
              <div className="flex items-center gap-2 font-body text-sm font-semibold text-i2">
                <Calendar className="w-4 h-4 text-d60 shrink-0" />
                <span>{selectedItem.projectDuration}</span>
              </div>
            )}
            {selectedItem.budgetRange && (
              <div className="flex items-center gap-2 font-body text-sm font-semibold text-i2">
                <DollarSign className="w-4 h-4 text-d60 shrink-0" />
                <span>{selectedItem.budgetRange}</span>
              </div>
            )}
            {selectedItem.clientName && (
              <div className="flex items-center gap-2 font-body text-sm font-semibold text-i2">
                <User className="w-4 h-4 text-d60 shrink-0" />
                <span>{selectedItem.clientName}</span>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-4 font-body text-i0">
      {/* Filter by Skill */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-none">
        <button
          onClick={() => setSelectedSkill('all')}
          className={`px-4 py-2.5 rounded-full font-body text-sm font-bold whitespace-nowrap transition-all ${
            selectedSkill === 'all'
              ? 'bg-d60 text-wh shadow-sm'
              : 'bg-wh border border-line/60 text-i2 hover:bg-d5 hover:text-i1'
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
              className={`px-4 py-2.5 rounded-full font-body text-sm font-bold whitespace-nowrap transition-all ${
                selectedSkill === skill
                  ? 'bg-d60 text-wh shadow-sm'
                  : 'bg-wh border border-line/60 text-i2 hover:bg-d5 hover:text-i1'
              }`}
            >
              {skill} ({count})
            </button>
          );
        })}
      </div>

      {/* Portfolio Grid */}
      {filteredItems.length === 0 ? (
        <EmptyPanel
          icon={FolderOpen}
          title={t('empty.portfolioTitle')}
          description={t('empty.portfolioDesc')}
          actionLabel={onAddProject ? t('empty.portfolioCta') : undefined}
          onAction={onAddProject}
          actionVariant="secondary"
          compact
        />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filteredItems.map((item) => (
            <motion.button
              key={item.id}
              onClick={() => handleItemClick(item)}
              className="relative aspect-square rounded-card overflow-hidden bg-d5 border border-line shadow-sm"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <img
                src={item.images[0]}
                alt={item.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-i0/80 via-i0/20 to-transparent flex items-end p-3.5" />
              <div className="absolute bottom-3.5 left-3.5 right-3.5 z-10 text-left">
                <p className="font-brand text-wh font-bold text-base leading-snug line-clamp-1">{item.title}</p>
                <p className="font-body text-wh/80 text-xs uppercase font-extrabold tracking-wide mt-0.5">{item.skillCategory}</p>
              </div>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
};
