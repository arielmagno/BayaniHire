/**
 * ReviewPromptModal Component (Phase 2.3 - Revamp 2026)
 *
 * Post-job review flow with 5-star rating + optional comment
 * Triggered after job completion (1-hour delay)
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Star, X } from 'lucide-react';
import React, { useState } from 'react';
import { Avatar, useWarningToast, useErrorToast } from '../ui';
import { GrabBtn } from '../ui/GrabUI';

interface ReviewPromptModalProps {
  isOpen: boolean;
  workerName: string;
  workerPhoto?: string;
  jobTitle: string;
  workerId: string;
  jobId: string;
  onSubmit: (review: {
    rating: number;
    comment: string;
    workerId: string;
    jobId: string;
  }) => Promise<void>;
  onClose: () => void;
  onSkip?: () => void;
}

export const ReviewPromptModal: React.FC<ReviewPromptModalProps> = ({
  isOpen,
  workerName,
  workerPhoto,
  jobTitle,
  workerId,
  jobId,
  onSubmit,
  onClose,
  onSkip,
}) => {
  const [rating, setRating] = useState<number>(0);
  const [hoveredRating, setHoveredRating] = useState<number>(0);
  const [comment, setComment] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const showWarningToast = useWarningToast();
  const showErrorToast = useErrorToast();

  const handleSubmit = async () => {
    if (rating === 0) {
      showWarningToast('Kulang ang rating', 'Pumili muna ng star rating bago mag-submit.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        rating,
        comment: comment.trim(),
        workerId,
        jobId,
      });
      onClose();
    } catch (error) {
      console.error('Failed to submit review:', error);
      showErrorToast('Failed to submit', 'Hindi na-submit ang review. Pakisubukan muli.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = () => {
    if (onSkip) onSkip();
    onClose();
  };

  const getRatingLabel = (stars: number): string => {
    switch (stars) {
      case 1:
        return 'Kulang sa inaasahan';
      case 2:
        return 'May problema';
      case 3:
        return 'Okay lang';
      case 4:
        return 'Maganda ang trabaho';
      case 5:
        return 'Excellent! Highly recommended';
      default:
        return 'Pili ng rating';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-i0/65 z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            data-presence="focused"
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 max-w-md mx-auto bg-wh rounded-[20px] shadow-toast z-50 overflow-hidden font-body"
          >
            {/* Header */}
            <div className="relative bg-d70 p-6 text-wh">
              <button
                onClick={onClose}
                className="absolute top-3 right-3 min-w-11 min-h-11 flex items-center justify-center rounded-full bg-wh/15 hover:bg-wh/25 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <h2 className="text-2xl font-brand font-bold mb-2">Kamusta ang trabaho?</h2>
              <p className="text-wh/90 text-sm">
                I-rate si {workerName} para sa: <span className="font-semibold">{jobTitle}</span>
              </p>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Worker Info */}
              <div className="flex items-center gap-3">
                <Avatar src={workerPhoto} name={workerName} size={56} />
                <div>
                  <h3 className="font-brand font-semibold text-lg text-i0">{workerName}</h3>
                  <p className="text-sm text-i2">{jobTitle}</p>
                </div>
              </div>

              {/* Star Rating */}
              <div className="space-y-3">
                <label className="block font-semibold text-i0">
                  Pili ng rating <span className="text-neg">*</span>
                </label>

                <div className="flex gap-3 justify-center py-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                      className="min-h-11 min-w-11 transform transition-all hover:scale-110 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 rounded-full"
                    >
                      <Star
                        className={`w-12 h-12 transition-all ${
                          star <= (hoveredRating || rating)
                            ? 'fill-g50 text-g50 scale-110'
                            : 'text-i3 scale-100'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                {/* Rating Label */}
                <p className="text-center font-semibold text-lg text-d60 min-h-[28px]">
                  {getRatingLabel(hoveredRating || rating)}
                </p>
              </div>

              {/* Comment (Optional) */}
              <div className="space-y-2">
                <label className="block font-semibold text-i0">
                  Anong maganda sa trabaho niya? <span className="text-i3">(optional)</span>
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Halimbawa: Napaka-professional at on-time. Maganda ang quality ng trabaho..."
                  rows={4}
                  maxLength={500}
                  className="w-full px-4 py-3 border-2 border-line rounded-xl resize-none focus:border-d60 focus:outline-none transition-colors text-i0 placeholder:text-i3"
                />
                <p className="text-xs text-i3 text-right">{comment.length}/500 characters</p>
              </div>

              {/* Trust Message */}
              {rating >= 4 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-d5 border border-d30 rounded-xl p-3"
                >
                  <p className="text-sm text-i1">
                    Ang iyong positive review ay tumutulong kay {workerName.split(' ')[0]} na
                    makakuha ng mas maraming clients!
                  </p>
                </motion.div>
              )}

              {/* Action Buttons */}
              <div className="space-y-3 pt-2">
                <GrabBtn
                  icon={Star}
                  color="var(--color-a50)"
                  onClick={handleSubmit}
                  disabled={rating === 0 || isSubmitting}
                  className="w-full min-h-11 shadow-apoy"
                  label={isSubmitting ? 'Sinusubmit...' : 'I-submit ang Review'}
                />

                <button
                  onClick={handleSkip}
                  disabled={isSubmitting}
                  className="w-full min-h-11 py-3 text-i2 hover:text-i1 font-medium text-sm transition-colors disabled:opacity-50"
                >
                  I-skip muna (gawin mamaya)
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ReviewPromptModal;
