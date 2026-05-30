/**
 * Shown when a signed-in user with profileSetupDeferred tries a gated action.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { ClipboardList, X } from 'lucide-react';
import type { FC } from 'react';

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
            className="fixed inset-0 bg-i0/60 backdrop-blur-sm z-[1000]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[1001] max-w-md mx-auto"
          >
            <div className="bg-wh rounded-3xl shadow-2xl overflow-hidden border border-line">
              <button
                type="button"
                onClick={onClose}
                className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-i0/10 flex items-center justify-center"
                aria-label="Close"
              >
                <X size={18} className="text-i0" />
              </button>
              <div className="bg-gradient-to-br from-a50 to-a60 px-6 pt-10 pb-6 text-center">
                <div className="inline-flex w-14 h-14 rounded-2xl bg-wh/20 items-center justify-center mb-3">
                  <ClipboardList className="w-7 h-7 text-wh" />
                </div>
                <h2 className="font-brand font-bold text-xl text-wh">Kumpletuhin ang profile</h2>
                <p className="font-body text-sm text-wh/85 mt-2 leading-relaxed">
                  Para mag-message, mag-book, mag-post ng job, o buksan ang buong profile, kailangan
                  munang tapusin ang setup.
                </p>
              </div>
              <div className="p-5 flex flex-col gap-3 bg-white">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    onCompleteProfile();
                    onClose();
                  }}
                  className="w-full py-3.5 rounded-2xl bg-d60 text-wh font-body font-bold text-sm shadow-md"
                >
                  Ituloy ang profile setup
                </motion.button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2 font-body text-sm font-semibold text-i2"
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
