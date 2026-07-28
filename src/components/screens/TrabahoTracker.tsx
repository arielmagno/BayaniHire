/**
 * Trabaho Tracker Component
 *
 * Time tracking with GPS verification for jobs
 * "Trabaho" = Filipino for "Work/Job"
 */

import { type FC, useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  Play,
  Pause,
  Square,
  MapPin,
  Camera,
  CheckCircle2,
  ArrowLeft,
  Shield,
  AlertCircle,
  DollarSign,
} from 'lucide-react';
import { cn, formatPHP, formatRelativeTime } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';
import { LogoBadge } from '../ui/Logo';
import { VerificationBadge } from '../ui/VerificationBadge';
import type { UserProfile } from '../../types/matching';

interface TrabahoTrackerProps {
  worker: UserProfile;
  client: UserProfile;
  jobId: string;
  jobTitle?: string;
  hourlyRate: number;
  onClose: () => void;
  onComplete?: (duration: number, totalCost: number, photos: string[]) => void;
}

interface TimeEntry {
  startTime: Date;
  endTime?: Date;
  duration: number; // in seconds
  gpsVerified: boolean;
  photos: string[];
}

const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  } else {
    return `${secs}s`;
  }
};

export const TrabahoTracker: FC<TrabahoTrackerProps> = ({
  worker,
  client,
  jobId,
  jobTitle,
  hourlyRate,
  onClose,
  onComplete,
}) => {
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'complete'>('idle');
  const [currentEntry, setCurrentEntry] = useState<TimeEntry | null>(null);
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [gpsVerified, setGpsVerified] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [showSummary, setShowSummary] = useState(false);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (status === 'running' && currentEntry) {
      interval = setInterval(() => {
        const now = new Date();
        const elapsed = Math.floor((now.getTime() - currentEntry.startTime.getTime()) / 1000);
        setElapsedSeconds(elapsed);
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [status, currentEntry]);

  // GPS Verification (simulated)
  useEffect(() => {
    if (status === 'running') {
      // Simulate GPS check
      setTimeout(() => setGpsVerified(true), 2000);
    }
  }, [status]);

  const handleStart = useCallback(() => {
    const newEntry: TimeEntry = {
      startTime: new Date(),
      duration: 0,
      gpsVerified: false,
      photos: [],
    };
    setCurrentEntry(newEntry);
    setStatus('running');
    setElapsedSeconds(0);
  }, []);

  const handlePause = useCallback(() => {
    if (currentEntry) {
      const now = new Date();
      const duration = Math.floor((now.getTime() - currentEntry.startTime.getTime()) / 1000);
      setCurrentEntry({ ...currentEntry, duration });
      setStatus('paused');
    }
  }, [currentEntry]);

  const handleResume = useCallback(() => {
    if (currentEntry) {
      // Create new entry starting from now
      const newEntry: TimeEntry = {
        startTime: new Date(),
        duration: 0,
        gpsVerified: gpsVerified,
        photos: [],
      };
      setCurrentEntry(newEntry);
      setStatus('running');
    }
  }, [currentEntry, gpsVerified]);

  const handleStop = useCallback(() => {
    if (currentEntry) {
      const now = new Date();
      const duration = Math.floor((now.getTime() - currentEntry.startTime.getTime()) / 1000);
      const completedEntry: TimeEntry = {
        ...currentEntry,
        endTime: now,
        duration,
        gpsVerified,
        photos,
      };

      setTimeEntries((prev) => [...prev, completedEntry]);
      setCurrentEntry(null);
      setStatus('complete');
      setShowSummary(true);
    }
  }, [currentEntry, gpsVerified, photos]);

  const handleTakePhoto = useCallback(() => {
    // Simulate photo capture
    const photoUrl = `https://via.placeholder.com/400x300?text=Job+Photo+${photos.length + 1}`;
    setPhotos((prev) => [...prev, photoUrl]);
  }, [photos]);

  const totalSeconds = timeEntries.reduce((sum, entry) => sum + entry.duration, 0) + elapsedSeconds;
  const totalHours = totalSeconds / 3600;
  const totalCost = totalHours * hourlyRate;

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 350, damping: 35 }}
      data-presence="immersive"
      data-tour="trabaho-tracker"
      className="fixed inset-0 bg-d90 z-50 overflow-y-auto font-body text-wh"
    >
      {/* Header */}
      <div className="sticky top-0 bg-d90 border-b border-wh/10 z-10">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="min-w-11 min-h-11 rounded-full bg-wh/15 border border-wh/25
                       flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d30"
            aria-label="Back"
          >
            <ArrowLeft size={18} className="text-wh" strokeWidth={2} />
          </button>
          <LogoBadge size={28} variant="white" />
          <div className="flex-1">
            <h1 className="font-brand font-bold text-wh text-[20px] tracking-[-0.02em] leading-tight">
              Trabaho Tracker
            </h1>
            <p className="font-body text-wh/65 text-xs mt-0.5 truncate">
              {jobTitle?.trim() || 'Time tracking with GPS verification'}
            </p>
          </div>
          <Clock size={24} className="text-wh" />
        </div>
      </div>

      <div className="px-4 py-6 space-y-6 pb-24">
        {/* Worker & Client Info */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-wh/10 rounded-[28px] p-3 border border-wh/20">
            <p className="font-body text-wh/65 text-xs mb-2">Worker</p>
            <div className="flex items-center gap-2">
              <Avatar
                src={worker.photoURL}
                initials={worker.initials}
                accentColor={worker.accentColor || 'var(--color-d60)'}
                size={32}
              />
              <div className="flex-1 min-w-0">
                <p className="font-brand font-bold text-wh text-sm truncate">{worker.name}</p>
              </div>
            </div>
          </div>

          <div className="bg-wh/10 rounded-[28px] p-3 border border-wh/20">
            <p className="font-body text-wh/65 text-xs mb-2">Client</p>
            <div className="flex items-center gap-2">
              <Avatar
                src={client.photoURL}
                initials={client.initials}
                accentColor={client.accentColor || 'var(--color-d60)'}
                size={32}
              />
              <div className="flex-1 min-w-0">
                <p className="font-brand font-bold text-wh text-sm truncate">{client.name}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Timer Display */}
        <div className="bg-wh/10 rounded-[28px] p-6 border border-wh/20">
          <div className="text-center mb-4">
            <motion.div
              animate={status === 'running' ? { scale: [1, 1.05, 1] } : {}}
              transition={{ duration: 1, repeat: Infinity }}
              className="font-brand font-extrabold text-wh text-6xl mb-2 tracking-[-0.04em]"
            >
              {formatDuration(totalSeconds)}
            </motion.div>
            <p className="font-body text-wh/70 text-sm">Total Time</p>
          </div>

          {/* GPS Status */}
          <div
            className={cn(
              'flex items-center justify-center gap-2 px-4 py-2 rounded-full mb-4',
              gpsVerified && status === 'running'
                ? 'bg-pos-light/20 border border-pos-light'
                : 'bg-wh/10 border border-wh/20',
            )}
          >
            {gpsVerified && status === 'running' ? (
              <>
                <Shield size={14} className="text-pos-light" strokeWidth={2.5} />
                <span className="font-body text-pos-light text-xs font-semibold">GPS Verified</span>
              </>
            ) : (
              <>
                <MapPin size={14} className="text-wh/60" strokeWidth={2} />
                <span className="font-body text-wh/60 text-xs">
                  {status === 'running' ? 'Verifying location...' : 'GPS inactive'}
                </span>
              </>
            )}
          </div>

          {/* Cost Calculation */}
          <div className="flex items-center justify-between px-4 py-3 bg-wh/5 rounded-xl">
            <div className="flex items-center gap-2">
              <DollarSign size={16} className="text-wh" />
              <span className="font-body text-wh/80 text-sm">Current Cost:</span>
            </div>
            <span className="font-brand font-bold text-wh text-xl">{formatPHP(totalCost)}</span>
          </div>
        </div>

        {/* Control Buttons */}
        {!showSummary && (
          <div className="space-y-3">
            {status === 'idle' && (
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleStart}
                className="w-full min-h-11 py-5 rounded-2xl font-brand font-bold text-wh text-[17px]
                           bg-a50 hover:bg-a60 shadow-apoy
                           flex items-center justify-center gap-2"
              >
                <Play size={24} strokeWidth={2.5} fill="currentColor" />
                Start Timer
              </motion.button>
            )}

            {status === 'running' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={handlePause}
                    className="min-h-11 py-4 rounded-2xl font-brand font-bold text-wh text-[15px]
                               bg-a50 flex items-center justify-center gap-2"
                  >
                    <Pause size={20} strokeWidth={2.5} />
                    Pause
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={handleStop}
                    className="min-h-11 py-4 rounded-2xl font-brand font-bold text-wh text-[15px]
                               bg-neg flex items-center justify-center gap-2"
                  >
                    <Square size={20} strokeWidth={2.5} />
                    Stop
                  </motion.button>
                </div>

                <button
                  onClick={handleTakePhoto}
                  className="w-full min-h-11 py-3 rounded-xl font-body font-semibold text-wh text-sm
                             bg-wh/10 border border-wh/20 hover:bg-wh/20
                             flex items-center justify-center gap-2 transition-colors"
                >
                  <Camera size={18} />
                  Take Job Photo ({photos.length})
                </button>
              </>
            )}

            {status === 'paused' && (
              <div className="grid grid-cols-2 gap-3">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={handleResume}
                  className="min-h-11 py-4 rounded-2xl font-brand font-bold text-wh text-[15px]
                             bg-a50 shadow-apoy flex items-center justify-center gap-2"
                >
                  <Play size={20} strokeWidth={2.5} fill="currentColor" />
                  Resume
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={handleStop}
                  className="min-h-11 py-4 rounded-2xl font-brand font-bold text-wh text-[15px]
                             bg-neg flex items-center justify-center gap-2"
                >
                  <Square size={20} strokeWidth={2.5} />
                  Stop
                </motion.button>
              </div>
            )}
          </div>
        )}

        {/* Job Photos */}
        {photos.length > 0 && !showSummary && (
          <div>
            <h3 className="font-brand font-bold text-wh text-sm mb-3 flex items-center gap-2">
              <Camera size={16} />
              Job Photos ({photos.length})
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {photos.map((photo, index) => (
                <div
                  key={index}
                  className="aspect-square rounded-xl overflow-hidden bg-wh/10 border border-wh/20"
                >
                  <img
                    src={photo}
                    alt={`Job photo ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Summary Phase */}
        {showSummary && (
          <div className="text-center space-y-6">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200 }}
              className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-pos-light"
            >
              <CheckCircle2 size={48} className="text-wh" strokeWidth={2} />
            </motion.div>

            <div>
              <h2 className="font-brand font-bold text-wh text-2xl mb-2">Job Complete!</h2>
              <p className="font-body text-wh/70 text-sm">Time tracked and verified</p>
            </div>

            <div className="bg-wh/10 rounded-[28px] p-6 border border-wh/20 space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-body text-wh/80 text-sm">Total Time:</span>
                <span className="font-brand font-bold text-wh text-xl">
                  {formatDuration(totalSeconds)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-body text-wh/80 text-sm">Hourly Rate:</span>
                <span className="font-brand font-bold text-wh text-xl">
                  {formatPHP(hourlyRate, 'hr')}
                </span>
              </div>

              <div className="h-px bg-wh/20" />

              <div className="flex items-center justify-between">
                <span className="font-body text-wh/80 text-sm">Total Cost:</span>
                <span className="font-brand font-bold text-wh text-3xl">
                  {formatPHP(totalCost)}
                </span>
              </div>

              <div className="flex items-center justify-center gap-2 px-4 py-2 bg-pos-light/20 rounded-full">
                <Shield size={14} className="text-pos-light" strokeWidth={2.5} />
                <span className="font-body text-pos-light text-xs font-semibold">
                  GPS Verified • {photos.length} Photo{photos.length !== 1 ? 's' : ''}
                </span>
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onComplete?.(totalSeconds, totalCost, photos)}
              className="w-full min-h-11 py-4 rounded-2xl font-brand font-bold text-wh text-[17px]
                         bg-a50 hover:bg-a60 shadow-apoy
                         flex items-center justify-center gap-2"
            >
              Confirm & Request Payment
            </motion.button>
          </div>
        )}
      </div>
    </motion.div>
  );
};
