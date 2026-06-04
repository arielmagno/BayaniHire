import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, KeyRound, X } from 'lucide-react';
import React, { useState } from 'react';
import { cn } from '../../lib/utils';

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
            className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100]"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[101] max-w-sm mx-auto"
          >
            <div className="bg-[#042E29] border border-white/20 rounded-[28px] shadow-2xl p-6 text-center text-white relative">
              {/* Close Button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors min-w-[44px] min-h-[44px]"
                aria-label="Close"
              >
                <X size={18} className="text-white" />
              </button>

              <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <KeyRound size={24} className="text-[#22BFB0]" />
              </div>

              <h2 className="font-brand font-black text-2xl mb-1">Manual Check-In Override</h2>
              <p className="font-body text-sm text-white/60 px-4 leading-relaxed mb-6">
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
                          ? 'bg-white/20 border-[#22BFB0] text-white'
                          : 'bg-white/5 border-white/10 text-white/40'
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
                  <div className="flex items-center gap-1.5 text-a30 text-sm font-semibold font-body bg-a50/15 border border-a50/20 px-3 py-1.5 rounded-full">
                    <AlertCircle size={12} className="text-a50 shrink-0" />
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
                    className="h-12 rounded-xl bg-white/10 hover:bg-white/15 active:bg-white/20 border border-white/5 font-brand text-lg font-bold transition-colors"
                  >
                    {num}
                  </motion.button>
                ))}
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  onClick={handleClear}
                  className="h-12 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 font-body text-sm font-semibold flex items-center justify-center transition-colors"
                >
                  Clear
                </motion.button>
                <motion.button
                  key="0"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => handleKeyPress('0')}
                  className="h-12 rounded-xl bg-white/10 hover:bg-white/15 active:bg-white/20 border border-white/5 font-brand text-xl font-bold transition-colors"
                >
                  0
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  onClick={handleBackspace}
                  className="h-12 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 font-body text-sm font-semibold flex items-center justify-center transition-colors"
                >
                  ⌫
                </motion.button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
