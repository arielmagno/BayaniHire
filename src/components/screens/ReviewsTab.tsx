import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, ThumbsUp, Calendar, ChevronDown, Image as ImageIcon } from 'lucide-react';
import { Testimonial } from '../../types/matching';
import { Badge } from '../ui';

interface ReviewsTabProps {
  testimonials: Testimonial[];
  overallRating: number;
}

export const ReviewsTab: React.FC<ReviewsTabProps> = ({ testimonials, overallRating }) => {
  const [sortBy, setSortBy] = useState<'recent' | 'highest' | 'lowest'>('recent');
  const [showPhotosOnly, setShowPhotosOnly] = useState(false);
  const [selectedReview, setSelectedReview] = useState<Testimonial | null>(null);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  // Calculate rating distribution
  const ratingDistribution = [5, 4, 3, 2, 1].map((rating) => {
    const count = testimonials.filter((t) => t.rating === rating).length;
    const percentage = testimonials.length > 0 ? (count / testimonials.length) * 100 : 0;
    return { rating, count, percentage };
  });

  // Calculate stats
  const wouldHireAgainCount = testimonials.filter((t) => t.wouldHireAgain).length;
  const wouldHireAgainPercentage = testimonials.length > 0 
    ? Math.round((wouldHireAgainCount / testimonials.length) * 100) 
    : 0;

  // Sort testimonials
  let sortedTestimonials = [...testimonials];
  if (showPhotosOnly) {
    sortedTestimonials = sortedTestimonials.filter(t => t.photos && t.photos.length > 0);
  }
  
  sortedTestimonials.sort((a, b) => {
    if (sortBy === 'recent') {
      return new Date(b.completedDate).getTime() - new Date(a.completedDate).getTime();
    } else if (sortBy === 'highest') {
      return b.rating - a.rating;
    } else {
      return a.rating - b.rating;
    }
  });

  const renderStars = (rating: number, size: 'sm' | 'md' = 'md') => {
    const starSize = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4.5 h-4.5';
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${starSize} ${
              star <= rating ? 'fill-g50 text-g50' : 'fill-line text-line'
            } shrink-0`}
          />
        ))}
      </div>
    );
  };

  return (
    <div data-presence="operational" className="space-y-4 font-body text-i0">
      {/* Rating Summary */}
      <div className="bg-wh border border-line rounded-card p-5 shadow-sm">
        <div className="flex items-start gap-6">
          <div className="text-center">
            <div className="font-brand text-4xl font-black text-i0 mb-1">{overallRating.toFixed(1)}</div>
            {renderStars(Math.round(overallRating))}
            <p className="font-body text-xs font-semibold text-i2 mt-1.5">{testimonials.length} reviews</p>
          </div>
          
          <div className="flex-1 space-y-1">
            {ratingDistribution.map(({ rating, count, percentage }) => (
              <div key={rating} className="flex items-center gap-2">
                <span className="font-body text-xs font-bold text-i2 w-6">{rating}★</span>
                <div className="flex-1 h-2 bg-line rounded-full overflow-hidden">
                  <div
                    className="h-full bg-g50 transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="font-body text-xs text-i3 w-8 text-right">{count}</span>
              </div>
            ))}
          </div>
        </div>

        {wouldHireAgainPercentage > 0 && (
          <div className="mt-4 pt-4 border-t border-line/60">
            <div className="flex items-center justify-between">
              <span className="font-body text-sm font-semibold text-i2">Gusto ulit kunin</span>
              <div className="flex items-center gap-2">
                <ThumbsUp className="w-4 h-4 text-pos" />
                <span className="font-brand text-base font-bold text-i0">{wouldHireAgainPercentage}%</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative flex-1 max-w-[180px]">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'highest' | 'lowest')}
            className="min-h-[44px] w-full appearance-none bg-wh border border-line rounded-xl pl-4 pr-10 py-2.5 font-body text-base font-semibold text-i1 focus:outline-none focus:ring-2 focus:ring-d60 focus:border-d60 transition-all"
          >
            <option value="recent">Kamakailan</option>
            <option value="highest">Mataas na Rating</option>
            <option value="lowest">Mababa na Rating</option>
          </select>
          <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-i3 pointer-events-none" />
        </div>
        
        <button
          onClick={() => setShowPhotosOnly(!showPhotosOnly)}
          className={`flex min-h-[44px] items-center gap-2 px-4 py-2.5 rounded-xl font-body text-sm font-bold border transition-all ${
            showPhotosOnly
              ? 'bg-d60 text-wh border-transparent shadow-sm'
              : 'bg-wh border-line text-i2 hover:bg-d5 hover:text-i1'
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          May Larawan
        </button>
      </div>

      {/* Reviews List */}
      {sortedTestimonials.length === 0 ? (
        <div className="text-center py-14 bg-wh border border-line rounded-card">
          <p className="font-body text-sm text-i3">
            {showPhotosOnly ? 'Walang mga review na may larawan' : 'Walang mga review sa ngayon'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedTestimonials.map((testimonial) => (
            <motion.div
              key={testimonial.id}
              className="bg-wh border border-line rounded-card p-5 shadow-sm hover:shadow-premium transition-all duration-200"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-start justify-between mb-2.5">
                <div>
                  <h4 className="font-brand text-base font-bold text-i0">{testimonial.clientName}</h4>
                  <p className="font-body text-xs font-semibold text-i2 mt-0.5">{testimonial.workType}</p>
                </div>
                <div className="text-right">
                  {renderStars(testimonial.rating, 'sm')}
                  <p className="font-body text-[11px] text-i3 mt-1">
                    {new Date(testimonial.completedDate).toLocaleDateString('en-PH', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              </div>

              <p className="font-body text-sm text-i1 leading-relaxed mb-3">{testimonial.comment}</p>

              <div className="flex items-center gap-2 flex-wrap">
                {testimonial.wouldHireAgain && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-pos-bg text-pos rounded-full font-body text-xs font-bold border border-pos/15">
                    <ThumbsUp className="w-3 h-3" />
                    Gusto ulit kunin
                  </span>
                )}
                {testimonial.photos && testimonial.photos.length > 0 && (
                  <button
                    onClick={() => {
                      setSelectedReview(testimonial);
                      setCurrentPhotoIndex(0);
                    }}
                    className="text-xs text-d60 font-body font-bold hover:underline flex items-center gap-1.5 transition-colors"
                  >
                    <ImageIcon className="w-3.5 h-3.5" />
                    Tingnan ang {testimonial.photos.length} larawan
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Photo Gallery Modal */}
      <AnimatePresence>
        {selectedReview && selectedReview.photos && (
          <motion.div
            className="fixed inset-0 bg-i0 flex items-center justify-center p-6 z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedReview(null)}
          >
            <motion.div
              className="max-w-2xl w-full"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative">
                <img
                  src={selectedReview.photos[currentPhotoIndex]}
                  alt="Review photo"
                  className="w-full h-auto max-h-[70vh] object-contain rounded-2xl"
                />
                
                {selectedReview.photos.length > 1 && (
                  <>
                    <div className="absolute top-4 left-4 right-4 flex gap-1">
                      {selectedReview.photos.map((_, index) => (
                        <div
                          key={index}
                          className={`flex-1 h-1 rounded-full ${
                            index === currentPhotoIndex ? 'bg-wh' : 'bg-wh/30'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="absolute inset-0 flex">
                      <button
                        onClick={() => setCurrentPhotoIndex(Math.max(0, currentPhotoIndex - 1))}
                        className="flex-1"
                        disabled={currentPhotoIndex === 0}
                      />
                      <button
                        onClick={() => setCurrentPhotoIndex(Math.min(selectedReview.photos!.length - 1, currentPhotoIndex + 1))}
                        className="flex-1"
                        disabled={currentPhotoIndex === selectedReview.photos!.length - 1}
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="mt-4 bg-d90 border border-wh/10 rounded-modal p-5 text-wh">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-brand text-base font-bold">{selectedReview.clientName}</h4>
                  {renderStars(selectedReview.rating, 'sm')}
                </div>
                <p className="font-body text-sm text-wh/80 leading-relaxed">{selectedReview.comment}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
