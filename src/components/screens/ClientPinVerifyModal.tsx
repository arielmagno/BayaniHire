import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Delete, KeyRound, X } from 'lucide-react';
import React, { useState } from 'react';
import { cn } from '../../lib/utils';
import { LogoBadge } from '../ui/Logo';

interface ClientPinVerifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  correctPin: string;
  onSuccess: () => void;
}

export const ClientPinVerifyModal: React.FC<ClientPinVerifyModalProps> = ({
  isOpen,
  onClose,
  correctPin,
  onSuccess,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');

  const handleKeyPress = (num: string) => {
    setError('');
    if (pinInput.length < 6) {
      const nextInput = pinInput + num;
      setPinInput(nextInput);

      // Auto verify when 6 digits are reached
      if (nextInput.length === 6) {
        if (nextInput === correctPin) {
          onSuccess();
          onClose();
        } else {
          setError("Incorrect PIN. Please check the PIN on the worker's screen.");
          setPinInput(''); // reset
        }
      }
    }
  };

  const handleBackspace = () => {
    setError('');
    if (pinInput.length > 0) {
      setPinInput(pinInput.slice(0, -1));
    }
  };

  const handleClear = () => {
    setError('');
    setPinInput('');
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
            className="fixed inset-0 bg-i0/70 z-[100]"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            data-presence="trust"
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[101] max-w-sm mx-auto font-body"
          >
            <div className="bg-d90 border border-wh/20 rounded-[20px] shadow-toast p-6 text-center text-wh relative">
              {/* Close Button */}
              <button
                onClick={onClose}
                className="absolute top-3 right-3 w-11 h-11 rounded-full bg-wh/10 hover:bg-wh/20 flex items-center justify-center transition-colors min-w-[44px] min-h-[44px]"
                aria-label="Close"
              >
                <X size={18} className="text-wh" />
              </button>

              <div className="flex items-center justify-center gap-2 mx-auto mb-4">
                <LogoBadge size={36} variant="white" />
                <div className="w-12 h-12 bg-wh/10 rounded-full flex items-center justify-center">
                  <KeyRound size={24} className="text-d30" />
                </div>
              </div>

              <h2 className="font-brand font-black text-2xl mb-1">Manual Check-In Override</h2>
              <p className="font-body text-sm text-wh/65 px-4 leading-relaxed mb-6">
                GPS verification failed. Enter the 6-digit PIN shown on the worker's screen to begin work.
              </p>

              {/* PIN Code Slots */}
              <div className="flex justify-center gap-2 mb-4">
                {Array.from({ length: 6 }).map((_, i) => {
                  const digit = pinInput[i];
                  const hasValue = digit !== undefined;
                  return (
                    <div
                      key={i}
                      className={cn(
                        'w-10 h-12 rounded-xl flex items-center justify-center font-brand text-2xl font-bold transition-all border',
                        hasValue
                          ? 'bg-wh/20 border-d30 text-wh'
                          : 'bg-wh/5 border-wh/10 text-wh/40'
                      )}
                    >
                      {digit || '•'}
                    </div>
                  );
                })}
              </div>

              {/* Error messages */}
              <div className="min-h-[32px] mb-2 flex items-center justify-center">
                {error && (
                  <div className="flex items-center gap-1.5 text-neg-light text-sm font-semibold font-body bg-neg/15 border border-neg/30 px-3 py-1.5 rounded-full">
                    <AlertCircle size={12} className="text-neg-light shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
              </div>

              {/* Custom Keyboard Grid */}
              <div className="grid grid-cols-3 gap-2 max-w-[280px] mx-auto">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                  <motion.button
                    key={num}
                    whileTap={{ scale: 0.92 }}
                    onClick={() => handleKeyPress(num)}
                    className="h-12 rounded-xl bg-wh/10 hover:bg-wh/15 active:bg-wh/20 border border-wh/5 font-brand text-lg font-bold transition-colors"
                  >
                    {num}
                  </motion.button>
                ))}
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  onClick={handleClear}
                  className="h-12 rounded-xl bg-wh/5 hover:bg-wh/10 text-wh/60 font-body text-sm font-semibold flex items-center justify-center transition-colors"
                >
                  Clear
                </motion.button>
                <motion.button
                  key="0"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handleKeyPress('0')}
                  className="h-12 rounded-xl bg-wh/10 hover:bg-wh/15 active:bg-wh/20 border border-wh/5 font-brand text-xl font-bold transition-colors"
                >
                  0
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  onClick={handleBackspace}
                  className="h-12 rounded-xl bg-wh/5 hover:bg-wh/10 text-wh/60 font-body text-sm font-semibold flex items-center justify-center transition-colors"
                  aria-label="Backspace"
                >
                  <Delete className="h-5 w-5" />
                </motion.button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
