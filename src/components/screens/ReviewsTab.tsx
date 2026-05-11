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
    const starSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
    return (
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${starSize} ${
              star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Rating Summary */}
      <div className="bg-gray-50 rounded-xl p-4">
        <div className="flex items-start gap-6">
          <div className="text-center">
            <div className="text-4xl font-bold text-gray-900 mb-1">{overallRating.toFixed(1)}</div>
            {renderStars(Math.round(overallRating))}
            <p className="text-sm text-gray-600 mt-1">{testimonials.length} reviews</p>
          </div>
          
          <div className="flex-1 space-y-1">
            {ratingDistribution.map(({ rating, count, percentage }) => (
              <div key={rating} className="flex items-center gap-2">
                <span className="text-sm text-gray-600 w-6">{rating}★</span>
                <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-yellow-400 transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="text-xs text-gray-500 w-8 text-right">{count}</span>
              </div>
            ))}
          </div>
        </div>

        {wouldHireAgainPercentage > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Would hire again</span>
              <div className="flex items-center gap-2">
                <ThumbsUp className="w-4 h-4 text-green-600" />
                <span className="font-semibold text-gray-900">{wouldHireAgainPercentage}%</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="appearance-none bg-white border border-gray-300 rounded-lg pl-3 pr-8 py-2 text-sm font-medium text-gray-700 focus:ring-2 focus:ring-[#16A696] focus:border-transparent"
          >
            <option value="recent">Most Recent</option>
            <option value="highest">Highest Rated</option>
            <option value="lowest">Lowest Rated</option>
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
        </div>
        
        <button
          onClick={() => setShowPhotosOnly(!showPhotosOnly)}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            showPhotosOnly
              ? 'bg-[#16A696] text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <ImageIcon className="w-4 h-4" />
          With Photos
        </button>
      </div>

      {/* Reviews List */}
      {sortedTestimonials.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500">
            {showPhotosOnly ? 'No reviews with photos' : 'No reviews yet'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedTestimonials.map((testimonial) => (
            <motion.div
              key={testimonial.id}
              className="bg-white border border-gray-200 rounded-xl p-4 hover:border-gray-300 transition-colors"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h4 className="font-semibold text-gray-900">{testimonial.clientName}</h4>
                  <p className="text-sm text-gray-600">{testimonial.workType}</p>
                </div>
                <div className="text-right">
                  {renderStars(testimonial.rating, 'sm')}
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(testimonial.completedDate).toLocaleDateString('en-PH', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              </div>

              <p className="text-gray-700 text-sm leading-relaxed mb-2">{testimonial.comment}</p>

              <div className="flex items-center gap-2 flex-wrap">
                {testimonial.wouldHireAgain && (
                  <Badge variant="success" className="text-xs">
                    <ThumbsUp className="w-3 h-3 mr-1" />
                    Would hire again
                  </Badge>
                )}
                {testimonial.photos && testimonial.photos.length > 0 && (
                  <button
                    onClick={() => {
                      setSelectedReview(testimonial);
                      setCurrentPhotoIndex(0);
                    }}
                    className="text-xs text-[#16A696] font-medium hover:underline flex items-center gap-1"
                  >
                    <ImageIcon className="w-3 h-3" />
                    View {testimonial.photos.length} photo{testimonial.photos.length > 1 ? 's' : ''}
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
            className="fixed inset-0 bg-black/90 flex items-center justify-center p-6 z-50"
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
                  className="w-full h-auto max-h-[70vh] object-contain rounded-xl"
                />
                
                {selectedReview.photos.length > 1 && (
                  <>
                    <div className="absolute top-4 left-4 right-4 flex gap-1">
                      {selectedReview.photos.map((_, index) => (
                        <div
                          key={index}
                          className={`flex-1 h-1 rounded-full ${
                            index === currentPhotoIndex ? 'bg-white' : 'bg-white/30'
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

              <div className="mt-4 bg-white/10 backdrop-blur rounded-xl p-4 text-white">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold">{selectedReview.clientName}</h4>
                  {renderStars(selectedReview.rating, 'sm')}
                </div>
                <p className="text-sm text-white/80">{selectedReview.comment}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
