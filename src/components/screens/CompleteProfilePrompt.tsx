/**
 * Shown when a signed-in user with profileSetupDeferred tries a gated action.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { FC } from 'react';
import { LogoBadge } from '../ui/Logo';

interface CompleteProfilePromptProps {
  isOpen: boolean;
  onClose: () => void;
  onCompleteProfile: () => void;
}

export const CompleteProfilePrompt: FC<CompleteProfilePromptProps> = ({
  isOpen,
  onClose,
  onCompleteProfile,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-d90 z-[1000]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[1001] max-w-md mx-auto"
          >
            <div data-presence="focused" className="bg-wh rounded-[20px] shadow-toast overflow-hidden border border-line font-body">
              <button
                type="button"
                onClick={onClose}
                className="absolute top-3 right-3 z-10 w-11 h-11 rounded-full bg-d90/10 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                aria-label="Close"
              >
                <X size={18} className="text-i0" />
              </button>
              <div className="bg-d70 px-6 pt-10 pb-6 text-center">
                <div className="inline-flex w-14 h-14 rounded-2xl bg-wh/20 items-center justify-center mb-3">
                  <LogoBadge size={40} variant="white" />
                </div>
                <h2 className="font-brand font-bold text-xl text-wh">Kumpletuhin ang profile</h2>
                <p className="font-body text-sm text-wh/85 mt-2 leading-relaxed">
                  Para mag-message, mag-book, mag-post ng job, o buksan ang buong profile, kailangan
                  munang tapusin ang setup.
                </p>
              </div>
              <div className="p-5 flex flex-col gap-3 bg-wh">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    onCompleteProfile();
                    onClose();
                  }}
                  className="min-h-12 w-full py-3.5 rounded-2xl bg-a50 text-wh font-body font-bold text-sm shadow-apoy hover:bg-a60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
                >
                  Ituloy ang profile setup
                </motion.button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-11 w-full py-2 font-body text-sm font-semibold text-i2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                >
                  Mamaya na
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
