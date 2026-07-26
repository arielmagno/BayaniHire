/**
 * Unmatch Confirmation Modal
 * Confirms unmatch action with safety checks for active bookings
 * Built with Radix UI Dialog primitive
 */

import { AlertTriangle, UserX } from 'lucide-react';
import { type FC, useEffect, useState } from 'react';
import { canUnmatch } from '../../lib/unmatchAPI';
import { cn } from '../../lib/utils';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/radix-primitives';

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

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent data-presence="focused" showClose={true}>
        {/* Header */}
        <DialogHeader
          className={cn(
            'px-6 py-5 flex items-center gap-3',
            canProceed ? 'bg-bg' : 'bg-neg/10',
          )}
        >
          <div
            className={cn(
              'w-10 h-10 rounded-full flex items-center justify-center',
              canProceed ? 'bg-line' : 'bg-neg/20',
            )}
          >
            {canProceed ? (
              <UserX size={20} className="text-i2" />
            ) : (
              <AlertTriangle size={20} className="text-neg" />
            )}
          </div>
          <DialogTitle className="text-i0">
            {canProceed ? 'Unmatch User' : 'Cannot Unmatch'}
          </DialogTitle>
        </DialogHeader>

        {/* Content */}
        <div className="p-6 bg-wh">
          {isChecking ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-d60 mx-auto mb-3" />
              <p className="font-body text-i2 text-[14px]">
                Checking for active bookings...
              </p>
            </div>
          ) : canProceed ? (
            <>
              <p className="font-body text-i1 text-[15px] mb-4">
                Are you sure you want to unmatch with{' '}
                <span className="font-bold">{otherUserName}</span>?
              </p>

              <div className="bg-g10 border border-g30 rounded-xl p-4 mb-4">
                <p className="font-body text-g60 text-[13px] leading-relaxed">
                  <span className="font-bold">What happens:</span>
                  <br />
                  • You won't see this conversation anymore
                  <br />• {otherUserName} will see the chat but cannot send new messages
                  <br />
                  • Old messages are kept for safety and legal reasons
                  <br />• You can rematch later if you change your mind
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="bg-neg/5 border border-neg/20 rounded-xl p-4 mb-4">
                <p className="font-body text-neg text-[14px] leading-relaxed mb-2">
                  <span className="font-bold">Cannot unmatch:</span>
                </p>
                <p className="font-body text-i1 text-[13px]">{errorMessage}</p>
                {activeBookingCount > 0 && (
                  <p className="font-body text-i2 text-[12px] mt-2">
                    You have {activeBookingCount} active booking
                    {activeBookingCount > 1 ? 's' : ''} with this user.
                  </p>
                )}
              </div>

              <p className="font-body text-i2 text-[13px]">
                Please complete or cancel all active bookings before unmatching.
              </p>
            </>
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="bg-wh">
          {canProceed ? (
            <>
              <button
                onClick={onClose}
                className="flex-1 min-h-11 bg-wh border border-line text-i1 font-brand font-bold text-[14px]
                           py-3 rounded-xl hover:bg-bg transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={isUnmatching}
                className={cn(
                  'flex-1 min-h-11 font-brand font-bold text-[14px] py-3 rounded-xl transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-neg focus:ring-offset-2 active:scale-[0.98]',
                  isUnmatching
                    ? 'bg-bg text-i3 cursor-not-allowed'
                    : 'bg-neg text-wh hover:bg-neg-light',
                )}
              >
                {isUnmatching ? 'Unmatching...' : 'Yes, Unmatch'}
              </button>
            </>
          ) : (
            <button
              onClick={onClose}
              className="w-full min-h-11 bg-d60 text-wh font-brand font-bold text-[14px]
                         py-3 rounded-xl hover:bg-d70 transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
            >
              Got It
            </button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
