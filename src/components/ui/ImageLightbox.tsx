/**
 * Full-size image lightbox — brand overlay, blur-friendly over app chrome.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { SHEET_TRANSITION } from '../../lib/motion';

interface ImageLightboxProps {
  src: string | null;
  alt?: string;
  onClose: () => void;
  /** Optional gallery: when provided with >1 image, shows ‹ › + a counter. */
  images?: string[];
  index?: number;
  onIndexChange?: (index: number) => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  src,
  alt = '',
  onClose,
  images,
  index = 0,
  onIndexChange,
}) => {
  const gallery = images && images.length > 1 ? images : null;
  const shownSrc = gallery ? gallery[index] ?? src : src;
  const open = Boolean(shownSrc);

  const go = React.useCallback(
    (dir: number) => {
      if (!gallery || !onIndexChange) return;
      const next = (index + dir + gallery.length) % gallery.length;
      onIndexChange(next);
    },
    [gallery, index, onIndexChange],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, go]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && shownSrc ? (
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
              src={shownSrc}
              alt={alt}
              className="max-h-[88dvh] w-full object-contain bg-i0/5"
            />

            {gallery ? (
              <>
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label="Previous photo"
                  className="absolute left-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-wh/90 text-i0 shadow-sm focus:outline-none focus:ring-2 focus:ring-d60"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => go(1)}
                  aria-label="Next photo"
                  className="absolute right-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-wh/90 text-i0 shadow-sm focus:outline-none focus:ring-2 focus:ring-d60"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <span className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-i0/70 px-3 py-1 font-body text-xs font-bold text-wh">
                  {index + 1} / {gallery.length}
                </span>
              </>
            ) : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
};
