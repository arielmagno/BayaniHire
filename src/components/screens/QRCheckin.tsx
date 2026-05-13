/**
 * QR Check-in Component (V2)
 *
 * Physical presence verification for job start/completion
 */

import { type FC, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QrCode, MapPin, CheckCircle2, ArrowLeft, Shield } from 'lucide-react';
import QRCode from 'react-qr-code';
import { cn } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';
import { VerificationBadge } from '../ui/VerificationBadge';
import type { UserProfile } from '../../types/matching';

interface QRCheckinProps {
  profile: UserProfile;
  jobId: string;
  type: 'start' | 'complete';
  onSuccess: () => void;
  onBack: () => void;
}

/**
 * Build QR code payload with job and user data
 */
function buildQRPayload(jobId: string, userId: string, type: string): string {
  return JSON.stringify({
    jobId,
    userId,
    type,
    ts: Date.now(),
  });
}

export const QRCheckin: FC<QRCheckinProps> = ({ profile, jobId, type, onSuccess, onBack }) => {
  const [phase, setPhase] = useState<'idle' | 'scanning' | 'done'>('idle');
  const qrValue = buildQRPayload(jobId, profile.id, type);

  const handleScan = useCallback(() => {
    setPhase('scanning');

    // In production: use a QR scanner library or camera API
    // For now, simulate scan + GPS validation
    setTimeout(() => {
      setPhase('done');
      setTimeout(onSuccess, 1800);
    }, 2200);
  }, [onSuccess]);

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 350, damping: 35 }}
      className="absolute inset-0 flex flex-col items-center overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #042E29 0%, #08574D 60%, #0D8073 100%)',
      }}
    >
      {/* Header */}
      <div className="w-full flex items-center gap-3 px-4 pt-14 pb-4">
        <button
          onClick={onBack}
          className="w-9 h-9 rounded-full bg-white/15 border border-white/25
                     flex items-center justify-center"
          aria-label="Back"
        >
          <ArrowLeft size={18} color="white" strokeWidth={2} />
        </button>
        <div className="flex-1">
          <h1 className="font-brand font-bold text-white text-[18px] leading-tight">
            {type === 'start' ? 'Scan to Begin Job' : 'Scan to Complete Job'}
          </h1>
          <p className="font-body text-white/60 text-xs mt-0.5">
            Both parties must be physically present
          </p>
        </div>
        {profile.verificationTier && (
          <VerificationBadge tier={profile.verificationTier as 1 | 2 | 3 | 4} />
        )}
      </div>

      {/* Worker strip */}
      <div
        className="mx-4 mb-6 w-[calc(100%-32px)]
                    bg-white/10 border border-white/15 rounded-2xl px-4 py-3
                    flex items-center gap-3"
      >
        <Avatar
          src={profile.photoURL}
          initials={profile.initials}
          accentColor={profile.accentColor || '#12A898'}
          size={44}
        />
        <div className="flex-1">
          <p className="font-brand font-bold text-white text-[15px]">{profile.name}</p>
          <p className="font-body text-[#6DD4C9] text-[12px] mt-0.5">
            {profile.skill || (profile.skills && profile.skills[0]) || 'Skilled Worker'}
          </p>
        </div>
        {profile.isAvailable && (
          <div
            className="bg-[#16A057] text-white font-body font-bold text-[10px]
                        px-2.5 py-1 rounded-full flex items-center gap-1"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            Available
          </div>
        )}
      </div>

      {/* QR Code Display */}
      <div className="relative mb-7">
        {/* Glow ring */}
        <AnimatePresence>
          {phase === 'scanning' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute -inset-4 rounded-3xl border-2 border-[#22BFB0] animate-pulse-ring"
            />
          )}
        </AnimatePresence>

        <div
          className="bg-white/95 rounded-[20px] p-4 shadow-[0_20px_60px_rgba(0,0,0,.4)]
                      relative overflow-hidden"
        >
          <QRCode value={qrValue} size={176} fgColor="#042E29" bgColor="transparent" level="M" />

          {/* Scan line */}
          {phase === 'scanning' && (
            <motion.div
              animate={{ y: [0, 168, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
              className="absolute left-4 right-4 top-4 h-0.5
                         bg-gradient-to-r from-transparent via-[#22BFB0] to-transparent
                         shadow-[0_0_8px_#22BFB0]"
            />
          )}

          {/* Done overlay */}
          <AnimatePresence>
            {phase === 'done' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 rounded-[20px] bg-[#16A057]/95
                           flex flex-col items-center justify-center gap-2"
              >
                <CheckCircle2 size={56} color="white" strokeWidth={1.8} />
                <p className="font-brand font-bold text-white text-xl">
                  {type === 'start' ? 'Job Started!' : 'Job Complete!'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* GPS badge */}
      <div
        className="flex items-center gap-2 mb-7
                    bg-white/10 border border-white/15 rounded-full px-4 py-2"
      >
        <MapPin size={14} color="rgba(255,255,255,.8)" strokeWidth={2} />
        <span className="font-body font-medium text-[12px] text-white/80">
          {profile.location.city || 'Manila'} · GPS confirmed
        </span>
        <Shield size={12} color="#22C98B" strokeWidth={2.5} />
      </div>

      {/* CTA */}
      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={phase === 'idle' ? handleScan : undefined}
        disabled={phase !== 'idle'}
        className={cn(
          'w-[calc(100%-72px)] py-[18px] rounded-[18px]',
          'font-brand font-bold text-white text-[17px]',
          'transition-all duration-300',
          phase === 'idle'
            ? 'bg-gradient-to-r from-[#FF5F1F] to-[#E54D0D] shadow-[0_6px_20px_rgba(255,95,31,.40)] active:scale-[.98]'
            : phase === 'scanning'
              ? 'bg-white/10'
              : 'bg-[#16A057]',
        )}
      >
        {phase === 'idle' && (
          <span className="flex items-center justify-center gap-2">
            <QrCode size={20} strokeWidth={2} />
            {type === 'start' ? 'Scan to Start Job' : 'Scan to Complete Job'}
          </span>
        )}
        {phase === 'scanning' && '⏳ Scanning…'}
        {phase === 'done' && (
          <span className="flex items-center justify-center gap-2">
            <CheckCircle2 size={20} strokeWidth={2} />
            {type === 'start' ? 'Job Started!' : 'Job Complete!'}
          </span>
        )}
      </motion.button>

      <p className="font-body text-[11px] text-white/45 mt-3.5 text-center px-10 leading-relaxed">
        Both parties scan to officially {type === 'start' ? 'begin' : 'complete'}. Job photo is
        captured automatically.
      </p>
    </motion.div>
  );
};
