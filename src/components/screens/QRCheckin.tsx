/**
 * QR Check-in — trust presence (Kapít)
 *
 * Physical presence verification with GPS proximity and shared booking PIN backup.
 * Canvas: d5 · accent: d60 · one Apoy CTA (Scan QR).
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
import { ensureBookingCheckInPin } from '../../lib/bookingAPI';
import { cn } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Logo } from '../ui/Logo';
import { useErrorToast, useWarningToast } from '../ui/Toast';
import { QrCameraScanner } from '../ui/QrCameraScanner';
import { VerificationBadge } from '../ui/VerificationBadge';
import { ClientPinVerifyModal } from './ClientPinVerifyModal';

interface QRCheckinProps {
  profile: UserProfile;
  bookingId: string;
  type: 'start' | 'complete';
  viewerRole?: 'client' | 'worker';
  /** Logged-in user id (needed to load/create shared booking PIN). */
  viewerUserId: string;
  expectedLocation?: { lat: number; lng: number };
  onSuccess: (checkInData: CheckInData) => void | Promise<void>;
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

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export const QRCheckin: FC<QRCheckinProps> = ({
  profile,
  bookingId,
  type,
  viewerRole = 'client',
  viewerUserId,
  expectedLocation,
  onSuccess,
  onBack,
}) => {
  const warningToast = useWarningToast();
  const errorToast = useErrorToast();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'scanning' | 'validating' | 'done'>('idle');
  const [pin, setPin] = useState('');
  const [pinLoading, setPinLoading] = useState(true);
  const [pinError, setPinError] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState(Date.now() + 60 * 60 * 1000);
  const [timeRemaining, setTimeRemaining] = useState(60 * 60);
  const [refreshKey, setRefreshKey] = useState(0); // regenerate code in-app (no reload)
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

  const qrValue = pin ? buildQRPayload(bookingId, profile.id, type, pin, expiresAt) : '';
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    setPinLoading(true);
    setPinError(null);
    void ensureBookingCheckInPin(bookingId, viewerUserId)
      .then((sharedPin) => {
        if (cancelled) return;
        setPin(sharedPin);
        setExpiresAt(Date.now() + 60 * 60 * 1000);
        setPinLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error(err);
        setPinError('Could not load check-in PIN. Check your connection and try again.');
        setPinLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookingId, viewerUserId, refreshKey]);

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

          if (expectedLocation) {
            const distance = calculateDistance(
              userPos.lat,
              userPos.lng,
              expectedLocation.lat,
              expectedLocation.lng,
            );
            setProximityDistance(Math.round(distance));
            setProximityVerified(distance <= 300);
          } else {
            setProximityVerified(true);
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

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      const remaining = Math.floor((expiresAt - Date.now()) / 1000);
      if (remaining <= 0) {
        if (intervalRef.current) clearInterval(intervalRef.current);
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
      warningToast(
        'Location needed',
        'Turn on location so we can confirm you’re at the job site.',
      );
      return;
    }

    if (!proximityVerified && expectedLocation) {
      warningToast(
        'Move closer',
        `Get within 300m of the job site to check in. You’re about ${proximityDistance ?? '—'}m away.`,
      );
      return;
    }

    if (!pin) {
      warningToast('Loading check-in code', 'Wait a moment and try again.');
      return;
    }

    // Open the live camera to scan the other person's check-in QR.
    setScannerOpen(true);
  }, [gpsStatus, proximityVerified, expectedLocation, proximityDistance, pin, warningToast]);

  // Verified → mark done, run the parent workflow (starts/completes the job),
  // then show a persistent success state so the component reflects the change.
  const finishCheckIn = useCallback(
    (location: { lat: number; lng: number }) => {
      setPhase('done');
      window.setTimeout(() => {
        void Promise.resolve(
          onSuccess({
            qrCode: qrValue,
            pin,
            timestamp: new Date(),
            location,
            proximityVerified,
            distance: proximityDistance,
          }),
        ).finally(() => setCompleted(true));
      }, 1400);
    },
    [onSuccess, qrValue, pin, proximityVerified, proximityDistance],
  );

  const handleQrDetected = useCallback(
    (value: string) => {
      let payload: { bookingId?: string; pin?: string; exp?: number } | null = null;
      try {
        payload = JSON.parse(value);
      } catch {
        payload = null;
      }
      if (!payload || payload.bookingId !== bookingId) {
        errorToast('Wrong QR code', 'That isn’t this booking’s check-in code.');
        return;
      }
      if (pin && payload.pin && payload.pin !== pin) {
        errorToast('Code mismatch', 'Ask them to refresh their QR and try again.');
        return;
      }
      if (payload.exp && payload.exp < Date.now()) {
        errorToast('Code expired', 'Their QR expired — ask them to refresh it.');
        return;
      }
      setScannerOpen(false);
      setPhase('validating');
      window.setTimeout(
        () => finishCheckIn(gpsStatus.position ?? { lat: 10.3157, lng: 123.8854 }),
        700,
      );
    },
    [bookingId, pin, errorToast, finishCheckIn, gpsStatus.position],
  );

  const handlePINCheckIn = () => {
    if (viewerRole === 'worker') {
      setShowPIN((prev) => !prev);
      return;
    }
    setIsPinModalOpen(true);
  };

  const isExpired = timeRemaining <= 0;
  const isNearExpiry = timeRemaining <= 300;
  const isWorkerPresenter = viewerRole === 'worker';

  const title = isWorkerPresenter
    ? type === 'start'
      ? 'Ready to start work'
      : 'Ready to complete work'
    : type === 'start'
      ? 'Confirm start'
      : 'Confirm complete';

  const subtitle = isWorkerPresenter
    ? 'Stay near the client. Show QR or PIN when they ask.'
    : 'Confirm you’re both at the job site';

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 350, damping: 35 }}
      data-presence="trust"
      data-tour="qr-checkin"
      className="absolute inset-0 flex flex-col overflow-hidden bg-d5 font-body text-i0"
    >
      <header className="flex shrink-0 items-center gap-3 border-b border-line bg-wh px-4 pb-3.5 pt-safe">
        <button
          type="button"
          onClick={onBack}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-wh text-i0 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
          aria-label="Back"
        >
          <ArrowLeft size={18} strokeWidth={2} aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <Logo size={20} showWordmark showTagline={false} variant="color" />
          <p className="mt-0.5 truncate font-body text-xs font-medium text-i2">{subtitle}</p>
        </div>
        {profile.verificationTier ? (
          <VerificationBadge tier={profile.verificationTier as 1 | 2 | 3 | 4} />
        ) : null}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-3">
        <div className="mb-3 px-1">
          <h1 className="font-brand text-[22px] font-extrabold tracking-tight text-i0">{title}</h1>
          <p className="mt-1 font-body text-sm leading-relaxed text-i2">
            {isWorkerPresenter
              ? 'Simple steps: stay nearby → show this screen → client scans or types your PIN.'
              : 'Simple steps: stand near the worker → scan their QR, or type their PIN.'}
          </p>
        </div>

        <div className="mb-3 flex items-center gap-3 rounded-[20px] border border-line bg-wh px-4 py-3 shadow-sm">
          <Avatar
            src={profile.photoURL}
            initials={profile.initials}
            accentColor={profile.accentColor || 'var(--color-d60)'}
            size={44}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-brand text-[15px] font-bold text-i0">{profile.name}</p>
            <p className="mt-0.5 font-body text-sm text-d60">
              {profile.skill || (profile.skills && profile.skills[0]) || 'Skilled Worker'}
            </p>
          </div>
          {profile.isAvailable ? (
            <div className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-pos/30 bg-pos-bg px-3 py-1.5 font-body text-sm font-bold text-pos">
              <span className="h-1.5 w-1.5 rounded-full bg-pos" aria-hidden />
              Available
            </div>
          ) : null}
        </div>

        <div
          className={cn(
            'mb-3 flex items-center justify-between rounded-xl border px-4 py-2.5',
            isExpired
              ? 'border-neg/30 bg-neg-bg'
              : isNearExpiry
                ? 'border-a30/40 bg-a10'
                : 'border-line bg-wh',
          )}
        >
          <div className="flex items-center gap-2">
            <Clock
              size={16}
              className={isExpired ? 'text-neg' : isNearExpiry ? 'text-a50' : 'text-d60'}
              aria-hidden
            />
            <span
              className={cn(
                'font-body text-base font-semibold',
                isExpired ? 'text-neg' : isNearExpiry ? 'text-a60' : 'text-i1',
              )}
            >
              {isExpired ? 'Expired' : `Code expires in ${formatTime(timeRemaining)}`}
            </span>
          </div>
          {isExpired ? (
            <button
              type="button"
              onClick={() => setRefreshKey((k) => k + 1)}
              className="flex min-h-11 items-center justify-center px-3 font-body text-sm font-bold text-neg underline focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            >
              Refresh
            </button>
          ) : null}
        </div>

        <div className="mb-5 space-y-2 rounded-[20px] border border-line bg-wh px-4 py-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Navigation
                size={14}
                className={gpsStatus.granted ? 'text-pos' : 'text-a50'}
                strokeWidth={2}
                aria-hidden
              />
              <span className="font-body text-base font-semibold text-i0">Near the job site?</span>
            </div>
            {gpsStatus.loading ? (
              <span className="font-body text-sm text-i2">Checking…</span>
            ) : gpsStatus.granted ? (
              <Shield size={14} className="text-pos" strokeWidth={2.5} aria-hidden />
            ) : (
              <AlertTriangle size={14} className="text-a50" strokeWidth={2} aria-hidden />
            )}
          </div>

          {expectedLocation && gpsStatus.position ? (
            <div className="flex items-center justify-between border-t border-line pt-2">
              <span className="font-body text-sm text-i2">Distance to job</span>
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    'font-brand text-sm font-extrabold',
                    proximityVerified ? 'text-pos' : 'text-a50',
                  )}
                >
                  {proximityDistance !== null ? `${proximityDistance}m` : '—'}
                </span>
                {proximityVerified ? (
                  <CheckCircle2 size={12} className="text-pos" strokeWidth={2.5} aria-hidden />
                ) : null}
              </div>
            </div>
          ) : null}

          {gpsStatus.error ? (
            <p className="border-t border-line pt-2 font-body text-sm text-a60">
              {gpsStatus.error}. Enable location, or use PIN if you are standing together.
            </p>
          ) : null}
        </div>

        <div className="relative mb-5 flex justify-center">
          <AnimatePresence>
            {phase === 'scanning' ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute -inset-3 animate-pulse rounded-[28px] border-2 border-d60"
              />
            ) : null}
          </AnimatePresence>

          <div
            className={cn(
              'relative overflow-hidden rounded-[20px] border border-line bg-wh p-4 shadow-sm',
              (isExpired || !pin) && 'opacity-40',
            )}
          >
            {pin ? (
              <QRCode
                value={qrValue}
                size={176}
                fgColor="var(--color-d90)"
                bgColor="transparent"
                level="M"
              />
            ) : (
              <div className="flex h-[176px] w-[176px] items-center justify-center">
                <p className="font-body text-sm text-i2">
                  {pinLoading ? 'Preparing code…' : 'Code unavailable'}
                </p>
              </div>
            )}

            {phase === 'scanning' ? (
              <motion.div
                animate={{ y: [0, 168, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
                className="absolute left-4 right-4 top-4 h-0.5 bg-d60"
              />
            ) : null}

            <AnimatePresence>
              {phase === 'validating' ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[20px] bg-d60"
                >
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="h-12 w-12 rounded-full border-4 border-wh/30 border-t-wh"
                  />
                  <p className="mt-2 font-body text-sm font-semibold text-wh">Verifying location...</p>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <AnimatePresence>
              {phase === 'done' ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                  className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-[20px] bg-pos"
                >
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
                  >
                    <CheckCircle2 size={56} className="text-wh" strokeWidth={1.8} />
                  </motion.div>
                  <p className="font-brand text-xl font-bold text-wh">Check-in Verified!</p>
                  <p className="font-body text-sm text-wh/90">
                    {type === 'start' ? 'Starting job...' : 'Completing job...'}
                  </p>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {isExpired ? (
              <div className="absolute inset-0 flex items-center justify-center rounded-[20px] bg-i0/80">
                <p className="font-brand text-sm font-bold text-wh">QR Code Expired</p>
              </div>
            ) : null}
          </div>
        </div>

        {pinError ? (
          <p
            className="mb-4 rounded-[20px] border border-neg/25 bg-neg-bg px-4 py-3 font-body text-sm text-neg"
            role="alert"
          >
            {pinError}
          </p>
        ) : null}

        <AnimatePresence>
          {showPIN ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mb-4 overflow-hidden"
            >
              <div className="rounded-[20px] border border-d30/40 bg-wh px-4 py-4 shadow-sm">
                <div className="mb-3 flex items-center gap-2">
                  <KeyRound size={16} className="text-d60" aria-hidden />
                  <span className="font-body text-sm font-semibold text-i0">
                    Show this PIN to the client
                  </span>
                </div>
                <div className="mb-3 flex justify-center gap-2">
                  {(pin || '------').split('').map((digit, i) => (
                    <div
                      key={i}
                      className="flex h-14 w-11 min-w-[44px] items-center justify-center rounded-xl border border-d30/40 bg-d5 font-brand text-2xl font-extrabold text-d90"
                    >
                      {digit === '-' ? '·' : digit}
                    </div>
                  ))}
                </div>
                <p className="text-center font-body text-sm text-i2">
                  Client taps “Enter PIN” on their phone and types these digits.
                </p>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <div className="space-y-3">
          {isWorkerPresenter ? (
            <div className="rounded-[20px] border border-d30/40 bg-d5 px-4 py-4 text-center">
              <p className="font-brand text-base font-bold text-i0">Keep this screen open</p>
              <p className="mt-1 font-body text-sm text-i2">
                Let the client scan the QR, or tap Show PIN if scanning is hard.
              </p>
            </div>
          ) : (
            <Button
              type="button"
              variant="primary"
              size="lg"
              fullWidth
              onClick={phase === 'idle' ? handleScan : undefined}
              disabled={phase !== 'idle' || isExpired || !gpsStatus.granted || !pin}
              icon={
                phase === 'idle' ? (
                  <QrCode size={20} strokeWidth={2} aria-hidden />
                ) : phase === 'done' ? (
                  <CheckCircle2 size={20} strokeWidth={2} aria-hidden />
                ) : undefined
              }
              loading={phase === 'scanning' || phase === 'validating'}
              className={cn(phase === 'done' && 'border-pos bg-pos hover:border-pos hover:bg-pos')}
            >
              {phase === 'idle' && 'Scan worker QR'}
              {phase === 'scanning' && 'Scanning...'}
              {phase === 'validating' && 'Verifying Location...'}
              {phase === 'done' && 'Check-in Complete!'}
            </Button>
          )}

          {phase === 'idle' && !isExpired ? (
            <Button
              type="button"
              variant="outline"
              size="md"
              fullWidth
              disabled={pinLoading || !pin}
              onClick={handlePINCheckIn}
              icon={<KeyRound size={16} aria-hidden />}
            >
              {isWorkerPresenter
                ? showPIN
                  ? 'Hide PIN'
                  : pinLoading
                    ? 'Loading PIN…'
                    : 'Show PIN'
                : 'Enter PIN instead'}
            </Button>
          ) : null}
        </div>

        <p className="mt-4 px-2 text-center font-body text-sm leading-relaxed text-i2">
          {isWorkerPresenter
            ? 'Goal: prove you are both nearby before work starts or ends.'
            : proximityVerified
              ? 'You’re close enough. Scan or enter PIN to lock in attendance.'
              : 'Get within 300m of the job site, or use PIN if you are standing together.'}
        </p>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-d30/40 bg-wh px-3 py-2.5">
          <Shield size={14} strokeWidth={2} className="mt-0.5 shrink-0 text-d60" aria-hidden />
          <p className="font-body text-sm leading-relaxed text-i2">
            GPS distance and check-in time are saved for safety if there’s a dispute.
          </p>
        </div>
      </div>

      {!isWorkerPresenter ? (
        <ClientPinVerifyModal
          isOpen={isPinModalOpen}
          onClose={() => setIsPinModalOpen(false)}
          correctPin={pin}
          proximityOk={proximityVerified}
          onSuccess={() => {
            setIsPinModalOpen(false);
            finishCheckIn(gpsStatus.position || { lat: 10.3157, lng: 123.8854 });
          }}
        />
      ) : null}

      {/* Live camera QR scanner */}
      <QrCameraScanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetect={handleQrDetected}
        title="Scan check-in QR"
        hint="Point at the other person’s HireHero check-in code"
      />

      {/* Persistent success — shows the check-in is done and work has started */}
      {completed ? (
        <div className="fixed inset-0 z-[1100] flex flex-col items-center justify-center gap-3 bg-pos px-6 text-center">
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18 }}
          >
            <CheckCircle2 size={76} className="text-wh" strokeWidth={1.8} aria-hidden />
          </motion.div>
          <h1 className="font-brand text-2xl font-extrabold text-wh">
            {type === 'start' ? 'Checked in!' : 'Job completed!'}
          </h1>
          <p className="max-w-xs font-body text-wh/90">
            {type === 'start'
              ? 'Work has started. You’re all set — track progress from the booking.'
              : 'The job is marked complete.'}
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-4 min-h-12 rounded-2xl bg-wh px-8 font-body text-base font-bold text-pos active:scale-[0.98]"
          >
            Done
          </button>
        </div>
      ) : null}
    </motion.div>
  );
};
