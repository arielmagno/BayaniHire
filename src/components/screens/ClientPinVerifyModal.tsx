/**
 * Client PIN entry — trust presence bottom sheet (Kapít).
 * Portaled to document.body so parent transforms don't break layout.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Delete, KeyRound, MapPin, ShieldCheck, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { SPRING_SOFT } from '../../lib/motion';
import { cn } from '../../lib/utils';
import { LogoBadge } from '../ui/Logo';

interface ClientPinVerifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Shared booking PIN from Firestore (worker screen shows the same code). */
  correctPin: string;
  onSuccess: () => void;
  /** When true, copy explains GPS/proximity backup rather than “failed”. */
  proximityOk?: boolean;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export const ClientPinVerifyModal: React.FC<ClientPinVerifyModalProps> = ({
  isOpen,
  onClose,
  correctPin,
  onSuccess,
  proximityOk = false,
}) => {
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setPinInput('');
      setError('');
      setShake(false);
    }
  }, [isOpen]);

  const verify = (value: string) => {
    if (!correctPin || correctPin.length !== 6) {
      setError('PIN is not ready yet. Ask the worker to open Check-in and show their code.');
      setPinInput('');
      setShake(true);
      return;
    }
    if (value === correctPin) {
      onSuccess();
      onClose();
      return;
    }
    setError('Wrong PIN. Check the 6 digits on the worker’s phone.');
    setPinInput('');
    setShake(true);
    window.setTimeout(() => setShake(false), 400);
  };

  const handleKeyPress = (num: string) => {
    setError('');
    if (pinInput.length >= 6) return;
    const next = pinInput + num;
    setPinInput(next);
    if (next.length === 6) verify(next);
  };

  const handleBackspace = () => {
    setError('');
    setPinInput((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setError('');
    setPinInput('');
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen ? (
        <div
          data-presence="trust"
          className="fixed inset-0 z-[200] flex flex-col justify-end font-body"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pin-verify-title"
        >
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-i0/55"
            aria-label="Close"
            onClick={onClose}
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SPRING_SOFT}
            className="relative z-10 mx-auto flex w-full max-w-lg flex-col rounded-t-[28px] border border-line bg-wh shadow-toast"
            style={{ maxHeight: 'min(92dvh, 720px)' }}
          >
            <div className="flex shrink-0 justify-center pb-1 pt-3">
              <div className="h-1.5 w-10 rounded-full bg-line" aria-hidden />
            </div>

            <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-2 pt-1">
              <div className="flex min-w-0 items-center gap-3">
                <LogoBadge size={36} variant="color" />
                <div className="min-w-0">
                  <p className="font-body text-xs font-bold uppercase tracking-wide text-d60">
                    Check-in
                  </p>
                  <h2
                    id="pin-verify-title"
                    className="font-brand text-xl font-extrabold tracking-tight text-i0"
                  >
                    Enter worker PIN
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-wh text-i1 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60"
                aria-label="Close"
              >
                <X size={18} aria-hidden />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-2">
              <div className="mb-4 flex items-start gap-2.5 rounded-[20px] border border-d30/40 bg-d5 px-3.5 py-3">
                {proximityOk ? (
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-pos" aria-hidden />
                ) : (
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-d60" aria-hidden />
                )}
                <p className="font-body text-sm leading-relaxed text-i1">
                  {proximityOk
                    ? 'You’re near the job site. Ask the worker to tap Show PIN, then type the same 6 digits here.'
                    : 'Ask the worker to open Check-in → Show PIN. Type their 6-digit code to confirm you’re both here.'}
                </p>
              </div>

              <motion.div
                animate={shake ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }}
                transition={{ duration: 0.35 }}
                className="mb-3 flex justify-center gap-2"
              >
                {Array.from({ length: 6 }).map((_, i) => {
                  const digit = pinInput[i];
                  const filled = digit !== undefined;
                  const active = i === pinInput.length && pinInput.length < 6;
                  return (
                    <div
                      key={i}
                      className={cn(
                        'flex h-12 w-11 items-center justify-center rounded-xl border font-brand text-2xl font-extrabold transition-colors',
                        filled
                          ? 'border-d60 bg-d5 text-d90'
                          : active
                            ? 'border-d60 bg-wh text-i3 ring-2 ring-d60/30'
                            : 'border-line bg-bg text-i3',
                      )}
                    >
                      {filled ? '•' : ''}
                    </div>
                  );
                })}
              </motion.div>

              <div className="mb-3 flex min-h-10 items-center justify-center">
                {error ? (
                  <div
                    role="alert"
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-neg/25 bg-neg-bg px-3 py-1.5 font-body text-sm font-semibold text-neg"
                  >
                    <AlertCircle size={14} className="shrink-0" aria-hidden />
                    <span className="text-left">{error}</span>
                  </div>
                ) : (
                  <p className="inline-flex items-center gap-1.5 font-body text-sm text-i2">
                    <KeyRound size={14} className="text-d60" aria-hidden />
                    {correctPin ? 'Waiting for 6 digits…' : 'Waiting for worker PIN…'}
                  </p>
                )}
              </div>
            </div>

            <div className="shrink-0 border-t border-line bg-wh px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
              <div className="mx-auto grid max-w-[300px] grid-cols-3 gap-2">
                {KEYS.map((num) => (
                  <motion.button
                    key={num}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => handleKeyPress(num)}
                    className="flex h-14 items-center justify-center rounded-2xl border border-line bg-d5 font-brand text-xl font-extrabold text-i0 transition-colors hover:bg-d10 focus:outline-none focus:ring-2 focus:ring-d60"
                  >
                    {num}
                  </motion.button>
                ))}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={handleClear}
                  className="flex h-14 items-center justify-center rounded-2xl border border-line bg-wh font-body text-sm font-bold text-i2 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60"
                >
                  Clear
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleKeyPress('0')}
                  className="flex h-14 items-center justify-center rounded-2xl border border-line bg-d5 font-brand text-xl font-extrabold text-i0 transition-colors hover:bg-d10 focus:outline-none focus:ring-2 focus:ring-d60"
                >
                  0
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={handleBackspace}
                  aria-label="Backspace"
                  className="flex h-14 items-center justify-center rounded-2xl border border-line bg-wh text-i1 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60"
                >
                  <Delete className="h-5 w-5" aria-hidden />
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
};

export default ClientPinVerifyModal;
