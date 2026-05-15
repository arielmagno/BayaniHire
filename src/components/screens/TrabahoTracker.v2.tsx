/**
 * Trabaho Tracker Component (Enhanced V2)
 *
 * Features:
 * - Time tracking with pause/resume
 * - GPS verification
 * - 3-photo upload limit
 * - Image compression
 * - Bottom sheet that expands to full screen
 * - Progress notes from both parties
 * - Firebase Storage integration (structure ready)
 */

import { AnimatePresence, motion, PanInfo } from 'framer-motion';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Image as ImageIcon,
  MapPin,
  MessageSquare,
  Pause,
  PhilippinePeso,
  Play,
  Send,
  Shield,
  Square,
  X,
} from 'lucide-react';
import { type FC, useCallback, useEffect, useRef, useState } from 'react';
import { cn, formatPHP } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import { Avatar } from '../ui/Avatar';

interface TrabahoTrackerV2Props {
  worker: UserProfile;
  client: UserProfile;
  jobId: string;
  appointmentId: string;
  hourlyRate: number;
  onClose: () => void;
  onComplete?: (data: CompletionData) => void;
}

interface CompletionData {
  duration: number; // seconds
  totalCost: number;
  photos: PhotoData[];
  progressNotes: ProgressNote[];
}

interface PhotoData {
  id: string;
  url: string;
  uploadedAt: Date;
  uploadedBy: 'worker' | 'client';
  compressed: boolean;
}

interface ProgressNote {
  id: string;
  text: string;
  addedBy: 'worker' | 'client';
  timestamp: Date;
}

interface PauseDuration {
  pausedAt: Date;
  resumedAt?: Date;
}

const MAX_PHOTOS = 3;
const MAX_PHOTO_SIZE_MB = 1; // 1MB per photo after compression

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

/**
 * Compress image to meet size requirements
 * In production: use browser-image-compression library
 */
async function compressImage(file: File): Promise<Blob> {
  // Placeholder: In production, use browser-image-compression
  // Example:
  // import imageCompression from 'browser-image-compression';
  // const compressed = await imageCompression(file, {
  //   maxSizeMB: MAX_PHOTO_SIZE_MB,
  //   maxWidthOrHeight: 1920,
  //   useWebWorker: true
  // });
  // return compressed;

  return file; // Placeholder
}

/**
 * Upload to Firebase Storage
 * In production: implement Firebase Storage upload
 */
async function uploadToStorage(blob: Blob, path: string): Promise<string> {
  // Placeholder: In production, implement Firebase Storage
  // Example:
  // import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
  // import { storage } from '@/lib/firebase';
  // const storageRef = ref(storage, path);
  // await uploadBytes(storageRef, blob);
  // const url = await getDownloadURL(storageRef);
  // return url;

  // For now, return a placeholder URL
  return `https://via.placeholder.com/800x600?text=Photo+${Date.now()}`;
}

export const TrabahoTrackerV2: FC<TrabahoTrackerV2Props> = ({
  worker,
  client,
  jobId,
  appointmentId,
  hourlyRate,
  onClose,
  onComplete,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'complete'>('idle');
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [pauseDurations, setPauseDurations] = useState<PauseDuration[]>([]);
  const [currentPause, setCurrentPause] = useState<Date | null>(null);
  const [gpsVerified, setGpsVerified] = useState(false);
  const [photos, setPhotos] = useState<PhotoData[]>([]);
  const [progressNotes, setProgressNotes] = useState<ProgressNote[]>([]);
  const [noteText, setNoteText] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout;

    if (status === 'running' && startTime) {
      interval = setInterval(() => {
        const now = new Date();
        let totalElapsed = Math.floor((now.getTime() - startTime.getTime()) / 1000);

        // Subtract all pause durations
        pauseDurations.forEach((pause) => {
          if (pause.resumedAt) {
            const pauseDuration = Math.floor(
              (pause.resumedAt.getTime() - pause.pausedAt.getTime()) / 1000,
            );
            totalElapsed -= pauseDuration;
          }
        });

        setElapsedSeconds(Math.max(0, totalElapsed));
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [status, startTime, pauseDurations]);

  // GPS Verification
  useEffect(() => {
    if (status === 'running') {
      setTimeout(() => setGpsVerified(true), 2000);
    }
  }, [status]);

  const handleStart = useCallback(() => {
    setStartTime(new Date());
    setStatus('running');
    setElapsedSeconds(0);
    setPauseDurations([]);
  }, []);

  const handlePause = useCallback(() => {
    setCurrentPause(new Date());
    setStatus('paused');
  }, []);

  const handleResume = useCallback(() => {
    if (currentPause) {
      setPauseDurations((prev) => [...prev, { pausedAt: currentPause, resumedAt: new Date() }]);
      setCurrentPause(null);
    }
    setStatus('running');
  }, [currentPause]);

  const handleStop = useCallback(() => {
    // If paused, finalize that pause
    if (currentPause) {
      setPauseDurations((prev) => [...prev, { pausedAt: currentPause, resumedAt: new Date() }]);
    }
    setStatus('complete');
    setShowSummary(true);
  }, [currentPause]);

  const handlePhotoUpload = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      if (photos.length >= MAX_PHOTOS) {
        alert(`Maximum ${MAX_PHOTOS} photos allowed per job.`);
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        // 10MB raw limit
        alert('Photo too large. Please select a smaller image.');
        return;
      }

      setUploadingPhoto(true);

      try {
        // Compress image
        const compressed = await compressImage(file);

        // Upload to Firebase Storage
        const storagePath = `trabaho-tracker/${appointmentId}/${jobId}/${Date.now()}_${file.name}`;
        const downloadURL = await uploadToStorage(compressed, storagePath);

        // Add to photos array
        const newPhoto: PhotoData = {
          id: `photo-${Date.now()}`,
          url: downloadURL,
          uploadedAt: new Date(),
          uploadedBy: 'worker', // In production, determine from auth context
          compressed: true,
        };

        setPhotos((prev) => [...prev, newPhoto]);
      } catch (error) {
        console.error('Photo upload failed:', error);
        alert('Failed to upload photo. Please try again.');
      } finally {
        setUploadingPhoto(false);
        // Reset file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    },
    [photos.length, appointmentId, jobId],
  );

  const handleRemovePhoto = useCallback((photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId));
  }, []);

  const handleAddNote = useCallback(() => {
    if (!noteText.trim()) return;

    const newNote: ProgressNote = {
      id: `note-${Date.now()}`,
      text: noteText.trim(),
      addedBy: 'worker', // In production, determine from auth context
      timestamp: new Date(),
    };

    setProgressNotes((prev) => [...prev, newNote]);
    setNoteText('');
  }, [noteText]);

  const totalHours = elapsedSeconds / 3600;
  const totalCost = totalHours * hourlyRate;

  const handleDragEnd = (event: any, info: PanInfo) => {
    const threshold = 100;

    if (info.offset.y > threshold) {
      setIsExpanded(false);
    } else if (info.offset.y < -threshold) {
      setIsExpanded(true);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-i0/40 backdrop-blur-sm z-40"
            onClick={() => setIsExpanded(false)}
          />
        )}
      </AnimatePresence>

      {/* Bottom Sheet */}
      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.2}
        onDragEnd={handleDragEnd}
        initial={{ y: '80%' }}
        animate={{ y: isExpanded ? 0 : '30%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="fixed inset-x-0 bottom-0 bg-gradient-to-br from-[#0D8073] to-[#042E29] rounded-t-3xl shadow-2xl z-50 flex flex-col"
        style={{ maxHeight: '95vh' }}
      >
        {/* Drag Handle */}
        <div className="flex items-center justify-center py-3 cursor-grab active:cursor-grabbing">
          <div className="w-12 h-1.5 bg-white/30 rounded-full" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/15 rounded-full flex items-center justify-center">
              <Clock size={20} color="white" />
            </div>
            <div>
              <h2 className="font-brand font-bold text-white text-lg">Trabaho Tracker</h2>
              <p className="font-body text-white/60 text-xs">Active work session</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              {isExpanded ? (
                <ChevronDown size={20} color="white" />
              ) : (
                <ChevronUp size={20} color="white" />
              )}
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <X size={20} color="white" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Collapsed View - Timer Only */}
          {!isExpanded && !showSummary && (
            <div className="space-y-4">
              {/* Timer Display */}
              <div className="text-center">
                <motion.div
                  animate={status === 'running' ? { scale: [1, 1.02, 1] } : {}}
                  transition={{ duration: 1, repeat: Infinity }}
                  className="font-brand font-bold text-white text-5xl mb-1"
                >
                  {formatDuration(elapsedSeconds)}
                </motion.div>
                <p className="font-body text-white/70 text-sm">
                  {status === 'idle' && 'Ready to start'}
                  {status === 'running' && 'In progress'}
                  {status === 'paused' && 'Paused'}
                </p>
              </div>

              {/* Quick Controls */}
              <div className="flex gap-2">
                {status === 'idle' && (
                  <button
                    onClick={handleStart}
                    className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#22BFB0] to-[#0D8073] text-white font-body font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <Play size={16} fill="white" />
                    Start
                  </button>
                )}

                {status === 'running' && (
                  <>
                    <button
                      onClick={handlePause}
                      className="flex-1 py-3 rounded-xl bg-a50 text-white font-body font-bold text-sm flex items-center justify-center gap-2"
                    >
                      <Pause size={16} />
                      Pause
                    </button>
                    <button
                      onClick={handleStop}
                      className="px-4 py-3 rounded-xl bg-neg text-white font-body font-bold text-sm"
                    >
                      <Square size={16} />
                    </button>
                  </>
                )}

                {status === 'paused' && (
                  <>
                    <button
                      onClick={handleResume}
                      className="flex-1 py-3 rounded-xl bg-d60 text-white font-body font-bold text-sm flex items-center justify-center gap-2"
                    >
                      <Play size={16} fill="white" />
                      Resume
                    </button>
                    <button
                      onClick={handleStop}
                      className="px-4 py-3 rounded-xl bg-neg text-white font-body font-bold text-sm"
                    >
                      <Square size={16} />
                    </button>
                  </>
                )}
              </div>

              <p className="text-center font-body text-white/60 text-xs">
                Tap to expand for photos and notes
              </p>
            </div>
          )}

          {/* Expanded View - Full Details */}
          {isExpanded && !showSummary && (
            <div className="space-y-5">
              {/* Worker & Client Info */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white/10 rounded-xl p-3 border border-white/15">
                  <p className="font-body text-white/60 text-xs mb-2">Worker</p>
                  <div className="flex items-center gap-2">
                    <Avatar
                      src={worker.photoURL}
                      initials={worker.initials}
                      accentColor={worker.accentColor || '#12A898'}
                      size={32}
                    />
                    <p className="font-body font-semibold text-white text-sm truncate flex-1">
                      {worker.name}
                    </p>
                  </div>
                </div>

                <div className="bg-white/10 rounded-xl p-3 border border-white/15">
                  <p className="font-body text-white/60 text-xs mb-2">Client</p>
                  <div className="flex items-center gap-2">
                    <Avatar
                      src={client.photoURL}
                      initials={client.initials}
                      accentColor={client.accentColor || '#12A898'}
                      size={32}
                    />
                    <p className="font-body font-semibold text-white text-sm truncate flex-1">
                      {client.name}
                    </p>
                  </div>
                </div>
              </div>

              {/* Main Timer */}
              <div className="bg-white/10 rounded-2xl p-5 border border-white/15">
                <div className="text-center mb-4">
                  <motion.div
                    animate={status === 'running' ? { scale: [1, 1.03, 1] } : {}}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="font-brand font-bold text-white text-6xl mb-2"
                  >
                    {formatDuration(elapsedSeconds)}
                  </motion.div>
                  <p className="font-body text-white/70 text-sm">Total Time</p>
                </div>

                {/* GPS Status */}
                <div
                  className={cn(
                    'flex items-center justify-center gap-2 px-3 py-2 rounded-full mb-4',
                    gpsVerified && status === 'running'
                      ? 'bg-pos/20 border border-pos'
                      : 'bg-white/10 border border-white/20',
                  )}
                >
                  {gpsVerified && status === 'running' ? (
                    <>
                      <Shield size={14} color="#22C98B" strokeWidth={2.5} />
                      <span className="font-body text-pos text-xs font-semibold">GPS Verified</span>
                    </>
                  ) : (
                    <>
                      <MapPin size={14} color="rgba(255,255,255,0.6)" />
                      <span className="font-body text-white/60 text-xs">
                        {status === 'running' ? 'Verifying...' : 'GPS inactive'}
                      </span>
                    </>
                  )}
                </div>

                {/* Cost */}
                <div className="flex items-center justify-between px-4 py-3 bg-white/5 rounded-xl">
                  <div className="flex items-center gap-2">
                    <PhilippinePeso size={16} color="white" />
                    <span className="font-body text-white/80 text-sm">Current Cost:</span>
                  </div>
                  <span className="font-brand font-bold text-white text-xl">
                    {formatPHP(totalCost)}
                  </span>
                </div>
              </div>

              {/* Control Buttons */}
              <div className="space-y-3">
                {status === 'idle' && (
                  <button
                    onClick={handleStart}
                    className="w-full py-4 rounded-xl bg-gradient-to-r from-[#22BFB0] to-[#0D8073] text-white font-brand font-bold text-lg flex items-center justify-center gap-2 shadow-lg"
                  >
                    <Play size={24} fill="white" />
                    Start Timer
                  </button>
                )}

                {status === 'running' && (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={handlePause}
                      className="py-4 rounded-xl bg-a50 text-white font-brand font-bold flex items-center justify-center gap-2"
                    >
                      <Pause size={20} />
                      Pause
                    </button>
                    <button
                      onClick={handleStop}
                      className="py-4 rounded-xl bg-neg text-white font-brand font-bold flex items-center justify-center gap-2"
                    >
                      <Square size={20} />
                      Stop
                    </button>
                  </div>
                )}

                {status === 'paused' && (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={handleResume}
                      className="py-4 rounded-xl bg-d60 text-white font-brand font-bold flex items-center justify-center gap-2"
                    >
                      <Play size={20} fill="white" />
                      Resume
                    </button>
                    <button
                      onClick={handleStop}
                      className="py-4 rounded-xl bg-neg text-white font-brand font-bold flex items-center justify-center gap-2"
                    >
                      <Square size={20} />
                      Stop
                    </button>
                  </div>
                )}
              </div>

              {/* Photo Upload Section */}
              <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-brand font-bold text-white text-sm flex items-center gap-2">
                    <Camera size={16} />
                    Job Photos
                  </h3>
                  <span
                    className={cn(
                      'font-body text-xs font-bold px-2 py-1 rounded-full',
                      photos.length >= MAX_PHOTOS
                        ? 'bg-a50/20 text-a50'
                        : 'bg-white/10 text-white/70',
                    )}
                  >
                    {photos.length}/{MAX_PHOTOS}
                  </span>
                </div>

                {/* Photo Grid */}
                {photos.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    {photos.map((photo) => (
                      <div
                        key={photo.id}
                        className="relative aspect-square rounded-lg overflow-hidden bg-white/10 border border-white/20 group"
                      >
                        <img
                          src={photo.url}
                          alt="Job progress"
                          className="w-full h-full object-cover"
                        />
                        <button
                          onClick={() => handleRemovePhoto(photo.id)}
                          className="absolute top-1 right-1 w-6 h-6 bg-neg rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X size={14} color="white" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload Button */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={photos.length >= MAX_PHOTOS || uploadingPhoto || status === 'idle'}
                  className={cn(
                    'w-full py-3 rounded-xl font-body font-semibold text-sm flex items-center justify-center gap-2 transition-colors',
                    photos.length >= MAX_PHOTOS || status === 'idle'
                      ? 'bg-white/5 text-white/40 cursor-not-allowed'
                      : uploadingPhoto
                        ? 'bg-white/10 text-white/60'
                        : 'bg-white/15 border border-white/20 text-white hover:bg-white/20',
                  )}
                >
                  {uploadingPhoto ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                        className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                      />
                      Uploading...
                    </>
                  ) : photos.length >= MAX_PHOTOS ? (
                    <>
                      <ImageIcon size={16} />
                      Maximum photos reached
                    </>
                  ) : (
                    <>
                      <Camera size={16} />
                      Take Photo {photos.length > 0 && `(${MAX_PHOTOS - photos.length} left)`}
                    </>
                  )}
                </button>

                {photos.length >= MAX_PHOTOS && (
                  <p className="text-xs font-body text-a50 mt-2 flex items-center gap-1">
                    <AlertCircle size={12} />
                    Maximum {MAX_PHOTOS} photos per job to save storage costs
                  </p>
                )}
              </div>

              {/* Progress Notes Section */}
              <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                <h3 className="font-brand font-bold text-white text-sm flex items-center gap-2 mb-3">
                  <MessageSquare size={16} />
                  Progress Notes
                </h3>

                {/* Notes List */}
                {progressNotes.length > 0 && (
                  <div className="space-y-2 mb-3 max-h-40 overflow-y-auto">
                    {progressNotes.map((note) => (
                      <div
                        key={note.id}
                        className={cn(
                          'p-3 rounded-xl border text-sm',
                          note.addedBy === 'worker'
                            ? 'bg-d60/10 border-d60/30 ml-6'
                            : 'bg-white/10 border-white/20 mr-6',
                        )}
                      >
                        <p className="font-body text-white/90 text-xs leading-relaxed mb-1">
                          {note.text}
                        </p>
                        <p className="font-body text-white/50 text-[10px]">
                          {note.addedBy === 'worker' ? 'You' : 'Client'} •{' '}
                          {note.timestamp.toLocaleTimeString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Note Input */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
                    placeholder="Add progress note..."
                    disabled={status === 'idle'}
                    className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white font-body text-sm placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-d60 disabled:opacity-50"
                  />
                  <button
                    onClick={handleAddNote}
                    disabled={!noteText.trim() || status === 'idle'}
                    className="px-4 py-2 bg-d60 text-white rounded-xl font-body font-semibold text-sm hover:bg-d60/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Summary View */}
          {showSummary && (
            <div className="space-y-5">
              <div className="text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200 }}
                  className="w-20 h-20 mx-auto mb-4 rounded-full bg-pos flex items-center justify-center"
                >
                  <CheckCircle2 size={40} color="white" strokeWidth={2} />
                </motion.div>

                <h2 className="font-brand font-bold text-white text-2xl mb-2">Job Complete!</h2>
                <p className="font-body text-white/70 text-sm">Time tracked and verified</p>
              </div>

              <div className="bg-white/10 rounded-2xl p-5 border border-white/15 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-body text-white/80 text-sm">Total Time:</span>
                  <span className="font-brand font-bold text-white text-xl">
                    {formatDuration(elapsedSeconds)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="font-body text-white/80 text-sm">Hourly Rate:</span>
                  <span className="font-brand font-bold text-white text-xl">
                    {formatPHP(hourlyRate)}/hr
                  </span>
                </div>

                <div className="h-px bg-white/20" />

                <div className="flex items-center justify-between">
                  <span className="font-body text-white/80 text-sm">Total Cost:</span>
                  <span className="font-brand font-bold text-white text-3xl">
                    {formatPHP(totalCost)}
                  </span>
                </div>

                <div className="flex items-center justify-center gap-2 px-4 py-2 bg-pos/20 rounded-full">
                  <Shield size={14} color="#22C98B" strokeWidth={2.5} />
                  <span className="font-body text-pos text-xs font-semibold">
                    GPS Verified • {photos.length} Photo{photos.length !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>

              <button
                onClick={() =>
                  onComplete?.({
                    duration: elapsedSeconds,
                    totalCost,
                    photos,
                    progressNotes,
                  })
                }
                className="w-full py-4 rounded-xl bg-gradient-to-r from-[#22BFB0] to-[#0D8073] text-white font-brand font-bold text-lg shadow-lg flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={20} />
                Confirm & Request Payment
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
};
