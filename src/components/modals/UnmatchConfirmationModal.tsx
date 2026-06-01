/**
 * Unmatch Confirmation Modal
 * Confirms unmatch action with safety checks for active bookings
 */

import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, UserX, X } from 'lucide-react';
import { type FC, useEffect, useState } from 'react';
import { cn } from '../../lib/utils';
import { canUnmatch } from '../../lib/unmatchAPI';

interface UnmatchConfirmationModalProps {
  isOpen: boolean;
  otherUserName: string;
  currentUserId: string;
  otherUserId: string;
  onConfirm: () => void;
  onClose: () => void;
}

export const UnmatchConfirmationModal: FC<UnmatchConfirmationModalProps> = ({
  isOpen,
  otherUserName,
  currentUserId,
  otherUserId,
  onConfirm,
  onClose,
}) => {
  const [isChecking, setIsChecking] = useState(true);
  const [canProceed, setCanProceed] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeBookingCount, setActiveBookingCount] = useState(0);
  const [isUnmatching, setIsUnmatching] = useState(false);

  useEffect(() => {
    if (isOpen) {
      checkUnmatchEligibility();
    }
  }, [isOpen, currentUserId, otherUserId]);

  const checkUnmatchEligibility = async () => {
    setIsChecking(true);
    setErrorMessage('');

    try {
      const result = await canUnmatch(currentUserId, otherUserId);
      
      setCanProceed(result.canUnmatch);
      setActiveBookingCount(result.activeBookingCount || 0);
      
      if (!result.canUnmatch) {
        setErrorMessage(result.reason || 'Cannot unmatch at this time');
      }
    } catch (error) {
      console.error('Error checking unmatch eligibility:', error);
      setErrorMessage('Failed to check unmatch eligibility. Please try again.');
      setCanProceed(false);
    } finally {
      setIsChecking(false);
    }
  };

  const handleConfirm = async () => {
    setIsUnmatching(true);
    try {
      await onConfirm();
      onClose();
    } catch (error) {
      console.error('Error unmatching:', error);
      setErrorMessage('Failed to unmatch. Please try again.');
    } finally {
      setIsUnmatching(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 350, damping: 35 }}
          className="bg-white rounded-3xl w-full max-w-md overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className={cn(
            'px-6 py-5 flex items-center justify-between',
            canProceed ? 'bg-gray-100' : 'bg-neg/10',
          )}>
            <div className="flex items-center gap-3">
              <div className={cn(
                'w-10 h-10 rounded-full flex items-center justify-center',
                canProceed ? 'bg-gray-200' : 'bg-neg/20',
              )}>
                {canProceed ? (
                  <UserX size={20} className="text-gray-600" />
                ) : (
                  <AlertTriangle size={20} className="text-neg" />
                )}
              </div>
              <h2 className="font-brand font-bold text-gray-900 text-[18px] leading-tight">
                {canProceed ? 'Unmatch User' : 'Cannot Unmatch'}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white border border-gray-200
                         flex items-center justify-center hover:bg-gray-50 transition-colors"
              aria-label="Close"
            >
              <X size={18} className="text-gray-600" strokeWidth={2} />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            {isChecking ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-d60 mx-auto mb-3" />
                <p className="font-body text-gray-500 text-[14px]">
                  Checking for active bookings...
                </p>
              </div>
            ) : canProceed ? (
              <>
                <p className="font-body text-gray-700 text-[15px] mb-4">
                  Are you sure you want to unmatch with <span className="font-bold">{otherUserName}</span>?
                </p>
                
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-4">
                  <p className="font-body text-yellow-800 text-[13px] leading-relaxed">
                    <span className="font-bold">What happens:</span>
                    <br />
                    • You won't see this conversation anymore
                    <br />
                    • {otherUserName} will see the chat but cannot send new messages
                    <br />
                    • Old messages are kept for safety and legal reasons
                    <br />
                    • You can rematch later if you change your mind
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="bg-neg/5 border border-neg/20 rounded-xl p-4 mb-4">
                  <p className="font-body text-neg text-[14px] leading-relaxed mb-2">
                    <span className="font-bold">Cannot unmatch:</span>
                  </p>
                  <p className="font-body text-gray-700 text-[13px]">
                    {errorMessage}
                  </p>
                  {activeBookingCount > 0 && (
                    <p className="font-body text-gray-600 text-[12px] mt-2">
                      You have {activeBookingCount} active booking{activeBookingCount > 1 ? 's' : ''} with this user.
                    </p>
                  )}
                </div>

                <p className="font-body text-gray-600 text-[13px]">
                  Please complete or cancel all active bookings before unmatching.
                </p>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-200 p-4">
            {canProceed ? (
              <div className="flex gap-3">
                <button
                  onClick={onClose}
                  className="flex-1 bg-white border-2 border-gray-300 text-gray-700 font-brand font-bold text-[14px]
                             py-3 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={isUnmatching}
                  className={cn(
                    'flex-1 font-brand font-bold text-[14px] py-3 rounded-xl transition-colors',
                    isUnmatching
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-neg text-white hover:bg-neg/90',
                  )}
                >
                  {isUnmatching ? 'Unmatching...' : 'Yes, Unmatch'}
                </button>
              </div>
            ) : (
              <button
                onClick={onClose}
                className="w-full bg-d60 text-white font-brand font-bold text-[14px]
                           py-3 rounded-xl hover:bg-d60/90 transition-colors"
              >
                Got It
              </button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
