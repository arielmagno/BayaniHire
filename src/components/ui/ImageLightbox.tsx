/**
 * Full-size image lightbox — brand overlay, blur-friendly over app chrome.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { SHEET_TRANSITION } from '../../lib/motion';

interface ImageLightboxProps {
  src: string | null;
  alt?: string;
  onClose: () => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  src,
  alt = '',
  onClose,
}) => {
  const open = Boolean(src);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && src ? (
        <motion.div
          key="image-lightbox"
          className="fixed inset-0 z-[260] flex items-center justify-center bg-transparent p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={SHEET_TRANSITION}
          role="dialog"
          aria-modal="true"
          aria-label={alt || 'Image'}
        >
          <button
            type="button"
            aria-label="Close"
            className="absolute inset-0 bg-i0/45"
            onClick={onClose}
          />
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={SHEET_TRANSITION}
            className="relative z-10 max-h-[88dvh] w-full max-w-lg overflow-hidden rounded-[20px] border border-line bg-wh shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-wh/95 text-i1 shadow-sm focus:outline-none focus:ring-2 focus:ring-d60"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={src}
              alt={alt}
              className="max-h-[88dvh] w-full object-contain bg-i0/5"
            />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
};
