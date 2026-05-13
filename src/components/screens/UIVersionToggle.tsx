/**
 * UI Version Toggle Component
 *
 * Allows switching between v1 and v2 UI designs
 */

import { type FC, useState } from 'react';
import { RefreshCw, Palette, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getUIVersion, setUIVersion, type UIVersion } from '../../lib/featureFlags';
import { cn } from '../../lib/utils';

interface UIVersionToggleProps {
  className?: string;
}

export const UIVersionToggle: FC<UIVersionToggleProps> = ({ className }) => {
  const [currentVersion, setCurrentVersion] = useState<UIVersion>(getUIVersion());
  const [showConfirm, setShowConfirm] = useState(false);

  const handleToggle = () => {
    setShowConfirm(true);
  };

  const handleConfirm = (newVersion: UIVersion) => {
    setUIVersion(newVersion); // This will reload the page
  };

  const handleCancel = () => {
    setShowConfirm(false);
  };

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={handleToggle}
        className={cn(
          'fixed bottom-20 right-4 z-[100]',
          'w-14 h-14 rounded-full',
          'bg-gradient-to-br from-[#12A898] to-[#0D8073]',
          'shadow-[0_6px_22px_rgba(12,168,152,.40)]',
          'flex items-center justify-center',
          'transition-transform active:scale-95',
          className,
        )}
        aria-label="Toggle UI Version"
      >
        <Palette size={24} color="white" strokeWidth={2} />
        <span
          className="absolute -top-1 -right-1 w-5 h-5 rounded-full 
                     bg-[#FF5F1F] border-2 border-white
                     flex items-center justify-center
                     font-body font-bold text-white text-[10px]"
        >
          {currentVersion === 'v1' ? '1' : '2'}
        </span>
      </button>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {showConfirm && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCancel}
              className="fixed inset-0 bg-black/60 z-[101]"
            />

            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[102]
                         w-[calc(100%-48px)] max-w-md
                         bg-white rounded-[24px] p-6
                         shadow-[0_20px_60px_rgba(0,0,0,.4)]"
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="w-12 h-12 rounded-full bg-gradient-to-br from-[#12A898] to-[#0D8073]
                             flex items-center justify-center"
                >
                  <RefreshCw size={24} color="white" strokeWidth={2} />
                </div>
                <div>
                  <h2 className="font-brand font-bold text-[20px] text-[#1A1209] leading-tight">
                    Switch UI Design
                  </h2>
                  <p className="font-body text-[13px] text-[#7A6E63] mt-0.5">
                    Choose your interface style
                  </p>
                </div>
              </div>

              {/* UI Options */}
              <div className="space-y-3 mb-6">
                {/* V1 Option */}
                <button
                  onClick={() => handleConfirm('v1')}
                  className={cn(
                    'w-full p-4 rounded-xl border-2 transition-all',
                    'flex items-start gap-3',
                    currentVersion === 'v1'
                      ? 'border-[#12A898] bg-[#EBF9F7]'
                      : 'border-[#E2DDD8] bg-white hover:border-[#B5AFA8]',
                  )}
                >
                  <div className="flex-1 text-left">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-brand font-bold text-[16px] text-[#1A1209]">
                        Classic Design (V1)
                      </span>
                      {currentVersion === 'v1' && (
                        <Check size={16} color="#12A898" strokeWidth={3} />
                      )}
                    </div>
                    <p className="font-body text-[12px] text-[#7A6E63] leading-relaxed">
                      Original interface with Sora font and teal colors. Familiar and battle-tested.
                    </p>
                  </div>
                </button>

                {/* V2 Option */}
                <button
                  onClick={() => handleConfirm('v2')}
                  className={cn(
                    'w-full p-4 rounded-xl border-2 transition-all',
                    'flex items-start gap-3',
                    currentVersion === 'v2'
                      ? 'border-[#12A898] bg-[#EBF9F7]'
                      : 'border-[#E2DDD8] bg-white hover:border-[#B5AFA8]',
                  )}
                >
                  <div className="flex-1 text-left">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-brand font-bold text-[16px] text-[#1A1209]">
                        Modern Design (V2)
                      </span>
                      {currentVersion === 'v2' && (
                        <Check size={16} color="#12A898" strokeWidth={3} />
                      )}
                      <span
                        className="text-[10px] font-body font-bold text-[#FF5F1F]
                                   bg-[#FFE8DC] px-2 py-0.5 rounded-full"
                      >
                        NEW
                      </span>
                    </div>
                    <p className="font-body text-[12px] text-[#7A6E63] leading-relaxed">
                      Redesigned with Bricolage Grotesque, enhanced animations, and QR check-in
                      features.
                    </p>
                  </div>
                </button>
              </div>

              {/* Cancel Button */}
              <button
                onClick={handleCancel}
                className="w-full py-3 rounded-xl
                           font-body font-semibold text-[15px] text-[#7A6E63]
                           bg-[#F5F2EE] hover:bg-[#E2DDD8]
                           transition-colors"
              >
                Cancel
              </button>

              <p className="font-body text-[11px] text-[#B5AFA8] text-center mt-4">
                The page will reload to apply changes
              </p>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};
