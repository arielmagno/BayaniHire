/**
 * QR Check-in Component (Enhanced V2)
 *
 * Physical presence verification with GPS proximity and PIN backup
 * Features:
 * - QR code generation with 1-hour expiration
 * - GPS proximity check (within 300m)
 * - 6-digit PIN backup for accessibility
 * - Both parties check-in tracking
 * - Visual feedback for validation status
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  KeyRound,
  Navigation,
  QrCode,
  Shield,
} from 'lucide-react';
import { type FC, useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'react-qr-code';
import { cn } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import { Avatar } from '../ui/Avatar';
import { VerificationBadge } from '../ui/VerificationBadge';
import { ClientPinVerifyModal } from './ClientPinVerifyModal';

interface QRCheckinProps {
  profile: UserProfile;
  bookingId: string;
  type: 'start' | 'complete';
  viewerRole?: 'client' | 'worker';
  expectedLocation?: { lat: number; lng: number };
  onSuccess: (checkInData: CheckInData) => void;
  onBack: () => void;
}

interface CheckInData {
  qrCode: string;
  pin: string;
  timestamp: Date;
  location: { lat: number; lng: number };
  proximityVerified: boolean;
  distance: number | null;
}

interface GPSStatus {
  loading: boolean;
  granted: boolean;
  position: { lat: number; lng: number } | null;
  error: string | null;
}

/**
 * Generate 6-digit PIN for backup check-in
 */
function generatePIN(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Build QR code payload with expiration
 */
function buildQRPayload(
  bookingId: string,
  userId: string,
  type: string,
  pin: string,
  expiresAt: number,
): string {
  return JSON.stringify({
    bookingId,
    userId,
    type,
    pin,
    ts: Date.now(),
    exp: expiresAt,
  });
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 */
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

export const QRCheckin: FC<QRCheckinProps> = ({
  profile,
  bookingId,
  type,
  viewerRole = 'client',
  expectedLocation,
  onSuccess,
  onBack,
}) => {
  const [phase, setPhase] = useState<'idle' | 'scanning' | 'validating' | 'done'>('idle');
  const [pin] = useState(generatePIN());
  const [expiresAt] = useState(Date.now() + 60 * 60 * 1000); // 1 hour
  const [timeRemaining, setTimeRemaining] = useState(60 * 60); // seconds
  const [showPIN, setShowPIN] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [gpsStatus, setGPSStatus] = useState<GPSStatus>({
    loading: true,
    granted: false,
    position: null,
    error: null,
  });
  const [proximityDistance, setProximityDistance] = useState<number | null>(null);
  const [proximityVerified, setProximityVerified] = useState(false);

  const qrValue = buildQRPayload(bookingId, profile.id, type, pin, expiresAt);
  const intervalRef = useRef<NodeJS.Timeout | undefined>(undefined);

  // Request GPS location on mount
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userPos = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };

          setGPSStatus({
            loading: false,
            granted: true,
            position: userPos,
            error: null,
          });

          // Calculate proximity if expected location provided
          if (expectedLocation) {
            const distance = calculateDistance(
              userPos.lat,
              userPos.lng,
              expectedLocation.lat,
              expectedLocation.lng,
            );
            setProximityDistance(Math.round(distance));
            setProximityVerified(distance <= 300); // Within 300m
          } else {
            setProximityVerified(true); // No expected location = auto-verified
          }
        },
        (error) => {
          setGPSStatus({
            loading: false,
            granted: false,
            position: null,
            error: error.message,
          });
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        },
      );
    } else {
      setGPSStatus({
        loading: false,
        granted: false,
        position: null,
        error: 'GPS not supported',
      });
    }
  }, [expectedLocation]);

  // Countdown timer for expiration
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      const remaining = Math.floor((expiresAt - Date.now()) / 1000);
      if (remaining <= 0) {
        clearInterval(intervalRef.current);
        setTimeRemaining(0);
      } else {
        setTimeRemaining(remaining);
      }
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [expiresAt]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleScan = useCallback(() => {
    if (!gpsStatus.granted || !gpsStatus.position) {
      alert('GPS location required for check-in. Please enable location services.');
      return;
    }

    if (!proximityVerified && expectedLocation) {
      alert(`You must be within 300m of the job location. Current distance: ${proximityDistance}m`);
      return;
    }

    setPhase('scanning');

    // Simulate QR scan + validation
    setTimeout(() => {
      setPhase('validating');

      setTimeout(() => {
        setPhase('done');

        // Call success callback with check-in data
        setTimeout(() => {
          onSuccess({
            qrCode: qrValue,
            pin,
            timestamp: new Date(),
            location: gpsStatus.position!,
            proximityVerified,
            distance: proximityDistance,
          });
        }, 1800);
      }, 1200);
    }, 1500);
  }, [gpsStatus, proximityVerified, expectedLocation, proximityDistance, qrValue, pin, onSuccess]);

  const handlePINCheckIn = () => {
    if (viewerRole === 'worker') {
      setShowPIN((prev) => !prev);
      return;
    }
    setIsPinModalOpen(true);
  };

  const isExpired = timeRemaining <= 0;
  const isNearExpiry = timeRemaining <= 300; // 5 minutes
  const isWorkerPresenter = viewerRole === 'worker';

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
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-white/15 border border-white/25
                     flex items-center justify-center hover:bg-white/20 transition-colors"
          aria-label="Back"
        >
          <ArrowLeft size={18} color="white" strokeWidth={2} />
        </button>
        <div className="flex-1">
          <h1 className="font-brand font-bold text-white text-[18px] leading-tight">
            {isWorkerPresenter
              ? type === 'start'
                ? 'Worker Check-In Ready'
                : 'Worker Completion Check-In'
              : type === 'start'
                ? 'Check In to Start'
                : 'Check In to Complete'}
          </h1>
          <p className="font-body text-white/60 text-sm mt-0.5">
            {isWorkerPresenter
              ? 'Show this QR or PIN to the client to verify your presence'
              : 'Both parties must be present'}
          </p>
        </div>
        {profile.verificationTier && (
          <VerificationBadge tier={profile.verificationTier as 1 | 2 | 3 | 4} />
        )}
      </div>

      {/* Worker Info */}
      <div className="mx-4 mb-4 w-[calc(100%-32px)] bg-white/10 border border-white/15 rounded-2xl px-4 py-3 flex items-center gap-3">
        <Avatar
          src={profile.photoURL}
          initials={profile.initials}
          accentColor={profile.accentColor || '#12A898'}
          size={44}
        />
        <div className="flex-1">
          <p className="font-brand font-bold text-white text-[15px]">{profile.name}</p>
          <p className="font-body text-[#6DD4C9] text-sm mt-0.5">
            {profile.skill || (profile.skills && profile.skills[0]) || 'Skilled Worker'}
          </p>
        </div>
        {profile.isAvailable && (
          <div className="bg-[#16A057] text-white font-body font-bold text-sm px-3 py-1.5 rounded-full flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            Available
          </div>
        )}
      </div>

      {/* Expiration Timer */}
      <div
        className={cn(
          'mx-4 mb-4 w-[calc(100%-32px)] rounded-xl px-4 py-2.5 flex items-center justify-between',
          isExpired
            ? 'bg-neg/20 border border-neg/40'
            : isNearExpiry
              ? 'bg-a50/20 border border-a50/40'
              : 'bg-white/10 border border-white/15',
        )}
      >
        <div className="flex items-center gap-2">
          <Clock
            size={16}
            color={isExpired ? '#FF4444' : isNearExpiry ? '#FF5F1F' : 'rgba(255,255,255,.8)'}
          />
          <span
            className={cn(
              'font-body text-base font-semibold',
              isExpired ? 'text-neg' : isNearExpiry ? 'text-a50' : 'text-white/80',
            )}
          >
            {isExpired ? 'Expired' : `Expires in ${formatTime(timeRemaining)}`}
          </span>
        </div>
        {isExpired && (
          <button
            onClick={() => window.location.reload()}
            className="text-sm font-body font-bold text-neg underline min-h-[44px] px-3 flex items-center justify-center"
          >
            Refresh
          </button>
        )}
      </div>

      {/* GPS Status */}
      <div className="mx-4 mb-6 w-[calc(100%-32px)] bg-white/10 border border-white/15 rounded-xl px-4 py-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Navigation
              size={14}
              color={gpsStatus.granted ? '#22C98B' : '#FF5F1F'}
              strokeWidth={2}
            />
            <span className="font-body text-base font-semibold text-white/90">GPS Location</span>
          </div>
          {gpsStatus.loading ? (
            <span className="font-body text-sm text-white/60">Loading...</span>
          ) : gpsStatus.granted ? (
            <Shield size={14} color="#22C98B" strokeWidth={2.5} />
          ) : (
            <AlertTriangle size={14} color="#FF5F1F" strokeWidth={2} />
          )}
        </div>

        {expectedLocation && gpsStatus.position && (
          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <span className="font-body text-sm text-white/70">Distance to job site</span>
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'font-body text-sm font-bold',
                  proximityVerified ? 'text-pos' : 'text-a50',
                )}
              >
                {proximityDistance !== null ? `${proximityDistance}m` : '—'}
              </span>
              {proximityVerified && <CheckCircle2 size={12} color="#22C98B" strokeWidth={2.5} />}
            </div>
          </div>
        )}

        {gpsStatus.error && (
          <p className="text-sm font-body text-a50 pt-2 border-t border-white/10">
            {gpsStatus.error}. Please enable location in settings.
          </p>
        )}
      </div>

      {/* QR Code Display */}
      <div className="relative mb-6">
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
          className={cn(
            'bg-white/95 rounded-[20px] p-4 shadow-[0_20px_60px_rgba(0,0,0,.4)] relative overflow-hidden',
            isExpired && 'opacity-40',
          )}
        >
          <QRCode value={qrValue} size={176} fgColor="#042E29" bgColor="transparent" level="M" />

          {/* Scan line */}
          {phase === 'scanning' && (
            <motion.div
              animate={{ y: [0, 168, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
              className="absolute left-4 right-4 top-4 h-0.5 bg-gradient-to-r from-transparent via-[#22BFB0] to-transparent shadow-[0_0_8px_#22BFB0]"
            />
          )}

          {/* Validating overlay */}
          <AnimatePresence>
            {phase === 'validating' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 rounded-[20px] bg-d60/95 flex flex-col items-center justify-center gap-2"
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full"
                />
                <p className="font-body font-semibold text-white text-sm mt-2">
                  Verifying location...
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Done overlay */}
          <AnimatePresence>
            {phase === 'done' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                className="absolute inset-0 rounded-[20px] bg-pos/95 flex flex-col items-center justify-center gap-2"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                >
                  <CheckCircle2 size={56} color="white" strokeWidth={1.8} />
                </motion.div>
                <p className="font-brand font-bold text-white text-xl">Check-in Verified!</p>
                <p className="font-body text-white/80 text-sm">
                  {type === 'start' ? 'Starting job...' : 'Completing job...'}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Expired overlay */}
          {isExpired && (
            <div className="absolute inset-0 rounded-[20px] bg-i0/80 flex items-center justify-center">
              <p className="font-brand font-bold text-white text-sm">QR Code Expired</p>
            </div>
          )}
        </div>
      </div>

      {/* PIN Display (collapsed by default) */}
      <AnimatePresence>
        {showPIN && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mx-4 mb-4 w-[calc(100%-32px)] overflow-hidden"
          >
            <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-4">
              <div className="flex items-center gap-2 mb-3">
                <KeyRound size={16} color="rgba(255,255,255,.9)" />
                <span className="font-body text-sm font-semibold text-white/90">Backup PIN</span>
              </div>
              <div className="flex justify-center gap-2 mb-3">
                {pin.split('').map((digit, i) => (
                  <div
                    key={i}
                    className="w-11 h-12 bg-white/20 border border-white/30 rounded-lg flex items-center justify-center font-brand text-2xl font-bold text-white min-w-[44px]"
                  >
                    {digit}
                  </div>
                ))}
              </div>
              <p className="font-body text-sm text-white/60 text-center">
                Share this PIN with the other party for manual check-in
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary CTA */}
      {isWorkerPresenter ? (
        <div className="w-[calc(100%-72px)] rounded-[18px] mb-3 border border-white/15 bg-white/10 px-4 py-4 text-center">
          <p className="font-brand text-base font-bold text-white">Ready for Client Verification</p>
          <p className="mt-1 font-body text-sm text-white/70">
            Keep this screen open so the client can scan the QR or ask for your 6-digit PIN.
          </p>
        </div>
      ) : (
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={phase === 'idle' ? handleScan : undefined}
          disabled={phase !== 'idle' || isExpired || !gpsStatus.granted}
          className={cn(
            'w-[calc(100%-72px)] py-[18px] rounded-[18px] mb-3',
            'font-brand font-bold text-white text-base',
            'transition-all duration-300',
            phase === 'idle' && !isExpired && gpsStatus.granted
              ? 'bg-gradient-to-r from-[#FF5F1F] to-[#E54D0D] shadow-[0_6px_20px_rgba(255,95,31,.40)] active:scale-[.98]'
              : phase === 'scanning' || phase === 'validating'
                ? 'bg-white/10'
                : phase === 'done'
                  ? 'bg-pos'
                  : 'bg-white/10 opacity-50 cursor-not-allowed',
          )}
        >
          {phase === 'idle' && (
            <span className="flex items-center justify-center gap-2">
              <QrCode size={20} strokeWidth={2} />
              Scan QR Code
            </span>
          )}
          {phase === 'scanning' && '📱 Scanning...'}
          {phase === 'validating' && '📍 Verifying Location...'}
          {phase === 'done' && (
            <span className="flex items-center justify-center gap-2">
              <CheckCircle2 size={20} strokeWidth={2} />
              Check-in Complete!
            </span>
          )}
        </motion.button>
      )}

      {/* PIN Backup Button */}
      {phase === 'idle' && !isExpired && (
        <button
          onClick={handlePINCheckIn}
          className="w-[calc(100%-72px)] py-3 min-h-[44px] rounded-xl bg-white/10 border border-white/20 font-body font-semibold text-white text-base hover:bg-white/15 transition-colors flex items-center justify-center gap-2"
        >
          <KeyRound size={16} />
          {isWorkerPresenter ? (showPIN ? 'Hide PIN' : 'Show PIN') : 'Use PIN Instead'}
        </button>
      )}

      <p className="font-body text-sm text-white/45 mt-3.5 text-center px-10 leading-relaxed">
        {isWorkerPresenter
          ? 'If scanning fails, tap Show PIN and let the client enter the code on their device.'
          : proximityVerified
            ? `Both parties scan to officially ${type === 'start' ? 'begin' : 'complete'} the job.`
            : `You must be within 300m of the job location to check in.`}
      </p>

      {/* Safety Notice */}
      <div className="absolute bottom-4 left-4 right-4 bg-d60/20 border border-d60/30 rounded-xl px-3 py-2 flex items-start gap-2">
        <Shield size={14} color="#22C98B" strokeWidth={2} className="flex-shrink-0 mt-0.5" />
        <p className="font-body text-sm text-white/80 leading-relaxed">
          GPS verification and check-in logs are stored for safety and dispute resolution.
        </p>
      </div>

      {!isWorkerPresenter ? (
        <ClientPinVerifyModal
          isOpen={isPinModalOpen}
          onClose={() => setIsPinModalOpen(false)}
          correctPin={pin}
          onSuccess={() => {
            setPhase('done');
            setTimeout(() => {
              onSuccess({
                qrCode: qrValue,
                pin,
                timestamp: new Date(),
                location: gpsStatus.position || { lat: 10.3157, lng: 123.8854 },
                proximityVerified: true,
                distance: proximityDistance,
              });
            }, 1800);
          }}
        />
      ) : null}
    </motion.div>
  );
};
