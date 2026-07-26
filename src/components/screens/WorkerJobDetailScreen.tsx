import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  MessageSquare,
  Phone,
  ImageIcon,
  Star,
  Loader2,
} from 'lucide-react';
import type { BookingRecord } from '../../lib/bookingAPI';
import type { JobApplication, JobPosting } from '../../types/matching';
import { formatPHP } from '../../lib/utils';
import { db } from '../../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { LogoBadge } from '../ui/Logo';

type JobDetailType = 'booking' | 'application';

interface WorkerJobDetailScreenProps {
  type: JobDetailType;
  booking?: BookingRecord;
  employerName?: string;
  application?: JobApplication;
  onBack: () => void;
  onCall?: (phone: string) => void;
  onMessageEmployer: () => void;
  onViewJob?: (jobId: string) => void;
  onViewInEarnings?: () => void;
}

function previewDateLine(b: BookingRecord): string {
  if (b.bookingDateKeys && b.bookingDateKeys.length > 0) {
    const head = b.bookingDateKeys.slice(0, 3).join(' · ');
    return b.bookingDateKeys.length > 3 ? `${head}…` : head;
  }
  return `${b.bookingDays} day${b.bookingDays !== 1 ? 's' : ''}`;
}

function bucketOf(b: BookingRecord): 'incoming' | 'active' | 'wip' | 'done' | 'archive' {
  const s = b.status;
  if (s === 'pending_worker' || s === 'pending') return 'incoming';
  if (s === 'confirmed' || s === 'check_in_pending') return 'active';
  if (s === 'in_progress') return 'wip';
  if (s === 'completed') return 'done';
  return 'archive';
}

function statusPresentation(b: BookingRecord): { pill: string; shortLabel: string; bgClass: string; textClass: string } {
  const bucket = bucketOf(b);
  switch (bucket) {
    case 'incoming':
      return { pill: 'bg-a10 text-a60 border-a30/30', shortLabel: 'Incoming', bgClass: 'from-a10/40 via-wh to-wh', textClass: 'text-a60' };
    case 'active':
      return { pill: 'bg-pos-bg text-pos border-pos/40', shortLabel: 'Scheduled', bgClass: 'from-pos-bg/40 via-wh to-wh', textClass: 'text-pos' };
    case 'wip':
      return { pill: 'bg-d5 text-d70 border-d30/30', shortLabel: 'In Progress', bgClass: 'from-d5/40 via-wh to-wh', textClass: 'text-d70' };
    case 'done':
      return { pill: 'bg-pos-bg text-pos border-pos/40', shortLabel: 'Done', bgClass: 'from-pos-bg/40 via-wh to-wh', textClass: 'text-pos' };
    default:
      return { pill: 'bg-bg text-i2 border-line/60', shortLabel: 'Archive', bgClass: 'from-bg/40 via-wh to-wh', textClass: 'text-i2' };
  }
}

function applicationStatusPresentation(app: JobApplication): { pill: string; label: string; bgClass: string; textClass: string } {
  switch (app.status) {
    case 'accepted':
      return { pill: 'bg-pos-bg text-pos border-pos/40', label: 'Accepted', bgClass: 'from-pos-bg/40 via-wh to-wh', textClass: 'text-pos' };
    case 'rejected':
      return { pill: 'bg-neg-bg text-neg border-neg/40', label: 'Declined', bgClass: 'from-neg-bg/40 via-wh to-wh', textClass: 'text-neg' };
    case 'withdrawn':
      return { pill: 'bg-bg text-i2 border-line/60', label: 'Withdrawn', bgClass: 'from-bg/40 via-wh to-wh', textClass: 'text-i2' };
    case 'viewed':
    case 'shortlisted':
      return { pill: 'bg-d5 text-d70 border-d30/30', label: app.status === 'viewed' ? 'Viewed' : 'Shortlisted', bgClass: 'from-d5/40 via-wh to-wh', textClass: 'text-d70' };
    default:
      return { pill: 'bg-g10 text-g60 border-g50/30', label: 'Waiting', bgClass: 'from-g10/40 via-wh to-wh', textClass: 'text-g60' };
  }
}

export const WorkerJobDetailScreen: React.FC<WorkerJobDetailScreenProps> = ({
  type,
  booking,
  employerName = 'Employer',
  application,
  onBack,
  onCall,
  onMessageEmployer,
  onViewJob,
  onViewInEarnings,
}) => {
  const isBooking = type === 'booking' && booking;
  const isApp = type === 'application' && application;

  const [jobPost, setJobPost] = useState<JobPosting | null>(null);
  const [loadingJob, setLoadingJob] = useState(false);

  useEffect(() => {
    if (type === 'application' && application?.jobId) {
      setLoadingJob(true);
      const fetchJob = async () => {
        try {
          const docRef = doc(db, 'jobs', application.jobId);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const jd = docSnap.data();
            let startDate: Date | undefined = undefined;
            if (jd.startDate) {
              if (jd.startDate.toDate) {
                startDate = jd.startDate.toDate();
              } else if (jd.startDate.seconds) {
                startDate = new Date(jd.startDate.seconds * 1000);
              } else {
                startDate = new Date(jd.startDate);
              }
            }
            setJobPost({
              ...jd,
              id: docSnap.id,
              startDate,
            } as JobPosting);
          }
        } catch (err) {
          console.error('Error fetching job details in detail screen:', err);
        } finally {
          setLoadingJob(false);
        }
      };
      fetchJob();
    } else {
      setJobPost(null);
    }
  }, [type, application?.jobId]);

  if (isApp && loadingJob) {
    return (
      <div data-presence="focused" className="flex h-screen items-center justify-center bg-wh">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-d60" />
          <p className="font-body text-sm font-semibold text-i2">Loading details...</p>
        </div>
      </div>
    );
  }

  const titleText = isBooking ? 'Booking Details' : 'Application Details';
  const subtitleText = isBooking
    ? 'Confirmed or in-progress work request'
    : application?.status === 'accepted'
      ? 'Accepted application ready for coordination'
      : 'Track where this job application stands';

  const sp = isBooking ? statusPresentation(booking!) : null;
  const asp = isApp ? applicationStatusPresentation(application!) : null;

  const bgGradient = isBooking ? sp!.bgClass : asp!.bgClass;
  const statusLabel = isBooking ? sp!.shortLabel : asp!.label;
  const statusPillClass = isBooking ? sp!.pill : asp!.pill;

  const clientDisplayName = isBooking 
    ? employerName 
    : jobPost?.hirerName || application!.employerName || 'Employer';

  const rawBudget = isBooking 
    ? { min: booking!.totalSnapshot, max: booking!.totalSnapshot, type: 'fixed' as const }
    : jobPost?.budget || application!.budget;

  const priceDisplay = rawBudget
    ? rawBudget.min === rawBudget.max
      ? formatPHP(rawBudget.min)
      : `${formatPHP(rawBudget.min)} – ${formatPHP(rawBudget.max)}`
    : '—';

  const budgetSuffix = rawBudget?.type === 'hourly' 
    ? '/hr' 
    : rawBudget?.type === 'daily' 
      ? '/day' 
      : '';

  return (
    <div data-presence="focused" className="flex flex-col min-h-screen bg-wh font-body text-i0">
      {/* Sleek sticky header */}
      <div className="sticky top-0 z-50 flex items-center gap-3 border-b border-line/60 bg-wh px-4 py-3.5 shadow-sm">
        <button
          type="button"
          onClick={onBack}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-wh text-i1 hover:bg-d5 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
          aria-label="Back"
        >
          <ArrowLeft className="size-5" />
        </button>
        <LogoBadge size={28} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-brand text-lg font-black text-i0 leading-none">
            {titleText}
          </h2>
          <p className="truncate font-body text-xs text-i3 mt-1 font-semibold">
            {subtitleText}
          </p>
        </div>
      </div>

      {/* Body Area */}
      <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
        {/* Top summary card */}
        <div className={`bg-gradient-to-br ${bgGradient} rounded-[28px] border border-line p-6 shadow-sm space-y-4`}>
          <div className="flex items-center justify-between gap-3">
            <span className={`rounded-full border px-3 py-1 font-brand text-[10px] font-black uppercase tracking-wider ${statusPillClass}`}>
              {statusLabel}
            </span>
            {isBooking && booking!.completionRating != null && (
              <span className="flex items-center gap-0.5 font-brand text-xs font-black text-i0 bg-wh border border-line/50 px-2.5 py-1 rounded-xl shadow-xs">
                <Star className="size-3.5 fill-g50 text-g50" />
                {booking!.completionRating}
              </span>
            )}
          </div>

          {isApp && jobPost && (
            <div className="space-y-1">
              <p className="font-body text-xs text-i3 font-bold uppercase tracking-wider">
                Job Post
              </p>
              <h3 className="font-brand font-black text-2xl text-i0 leading-snug break-words">
                {jobPost.title}
              </h3>
            </div>
          )}

          <div className="space-y-1">
            <p className="font-body text-xs text-i3 font-bold uppercase tracking-wider">
              {isBooking ? 'Booking with' : 'Application for'}
            </p>
            <h4 className="font-brand font-black text-xl text-i0 leading-none">
              {clientDisplayName}
            </h4>
          </div>

          <div className="space-y-1">
            <p className="font-body text-xs text-i3 font-bold uppercase tracking-wider">
              Budget
            </p>
            <p className="font-brand text-2xl font-black text-g50 leading-none">
              {priceDisplay}{budgetSuffix}
            </p>
          </div>
        </div>

        {/* Location & Schedule Card */}
        <div className="bg-wh rounded-3xl border border-line p-6 shadow-sm space-y-4">
          <h4 className="font-brand text-base font-black text-i0">Location and Schedule</h4>
          
          <div className="flex flex-col gap-4">
            {/* Applied Date */}
            <div className="flex items-start gap-3 text-sm text-i1">
              <CalendarDays className="mt-0.5 size-5 shrink-0 text-d60" />
              <div className="font-body">
                <span className="font-brand text-[10px] font-black uppercase tracking-wider text-i3 block leading-none mb-1">
                  {isBooking ? 'Schedule' : 'Date Applied'}
                </span>
                {isBooking ? (
                  <>
                    <p className="font-bold text-i0">{previewDateLine(booking!)}</p>
                    {booking!.timeSlotLabel && (
                      <p className="mt-1 text-i2 font-semibold">
                        Time: {booking!.timeSlotLabel}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="font-bold text-i0">
                    {application!.appliedAt 
                      ? new Date(
                          application!.appliedAt.toDate 
                            ? application!.appliedAt.toDate() 
                            : application!.appliedAt?.seconds 
                              ? application!.appliedAt.seconds * 1000 
                              : application!.appliedAt
                        ).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
                      : '—'}
                  </p>
                )}
              </div>
            </div>

            {/* Schedule from Job Post (if application) */}
            {isApp && jobPost && (
              <div className="flex items-start gap-3 text-sm text-i1 border-t border-line/40 pt-4">
                <CalendarDays className="mt-0.5 size-5 shrink-0 text-d60" />
                <div className="font-body">
                  <span className="font-brand text-[10px] font-black uppercase tracking-wider text-i3 block leading-none mb-1">
                    Work Schedule Needed
                  </span>
                  <p className="font-bold text-i0">
                    {jobPost.startDate
                      ? `Starts on ${new Date(
                          (jobPost.startDate as any).toDate
                            ? (jobPost.startDate as any).toDate()
                            : (jobPost.startDate as any).seconds
                              ? (jobPost.startDate as any).seconds * 1000
                              : jobPost.startDate
                        ).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`
                      : 'Date not specified'}
                    {jobPost.duration && ` (Duration: ${jobPost.duration})`}
                  </p>
                </div>
              </div>
            )}

            {/* Location */}
            {((isBooking && booking!.location) || (!isBooking && (jobPost?.location?.address || application!.location?.address))) && (
              <div className="flex items-start gap-3 text-sm text-i1 border-t border-line/40 pt-4">
                <MapPin className="mt-0.5 size-5 shrink-0 text-d60" />
                <div className="font-body">
                  <span className="font-brand text-[10px] font-black uppercase tracking-wider text-i3 block leading-none mb-1">
                    Location / Venue
                  </span>
                  <p className="font-bold text-i0 leading-relaxed">
                    {isBooking 
                      ? booking!.location 
                      : (jobPost?.location?.address || application!.location?.address || jobPost?.location?.city || application!.location?.city || 'Near you')}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Work / Application Description */}
        <div className="bg-wh rounded-3xl border border-line p-6 shadow-sm space-y-4">
          <div className="space-y-2">
            <h4 className="font-brand text-base font-black text-i0">
              {isBooking ? 'Job Description' : 'Job Posting Description'}
            </h4>
            <p className="font-body text-sm leading-relaxed text-i1 whitespace-pre-wrap">
              {isBooking 
                ? (booking!.description || 'No description.') 
                : (jobPost?.description || 'No job description provided.')}
            </p>
          </div>

          {isApp && application!.coverLetter && (
            <div className="border-t border-line/40 pt-4 space-y-2">
              <h5 className="font-brand text-xs font-black uppercase tracking-wider text-i3">
                Your Application Message
              </h5>
              <p className="font-body text-sm leading-relaxed text-i2 whitespace-pre-wrap bg-bg/50 p-3.5 rounded-2xl border border-line/30 italic">
                "{application!.coverLetter}"
              </p>
            </div>
          )}

          {isApp && ((jobPost?.skillsRequired && jobPost.skillsRequired.length > 0) || (application!.skillsRequired && application!.skillsRequired.length > 0)) && (
            <div className="border-t border-line/40 pt-4 space-y-2">
              <span className="font-brand text-[10px] font-black uppercase tracking-wider text-i3 block">
                Required Skills
              </span>
              <div className="flex flex-wrap gap-1.5">
                {((jobPost?.skillsRequired || application!.skillsRequired) ?? []).map((s) => (
                  <span
                    key={s}
                    className="px-2.5 py-1 rounded-full bg-d5 text-d70 text-xs font-semibold border border-d30/10 shadow-xs"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Attachment photo (Booking only) */}
        {isBooking && booking!.attachmentPhotoURL && (
          <div className="overflow-hidden rounded-3xl border border-line bg-wh shadow-sm">
            <p className="flex items-center gap-2 border-b border-line bg-d5/40 px-4 py-2.5 font-brand text-[10px] font-black uppercase tracking-wider text-d70">
              <ImageIcon className="size-4 shrink-0" />
              Photo from Client
            </p>
            <div className="overflow-hidden bg-i0 flex justify-center">
              <img src={booking!.attachmentPhotoURL} alt="" className="max-h-72 w-full object-contain" />
            </div>
          </div>
        )}

        {/* Timestamps (Booking only) */}
        {isBooking && (booking!.jobStartedAt || booking!.jobCompletedAt) && (
          <div className="bg-wh rounded-3xl border border-line p-5 shadow-sm space-y-3 font-body text-xs text-i2">
            {booking!.jobStartedAt && (
              <div className="flex justify-between items-center">
                <span className="font-bold">Started on:</span>
                <span>{(booking!.jobStartedAt as any).toDate().toLocaleString()}</span>
              </div>
            )}
            {booking!.jobCompletedAt && (
              <div className="flex justify-between items-center border-t border-line/30 pt-3">
                <span className="font-bold">Completed on:</span>
                <span>{(booking!.jobCompletedAt as any).toDate().toLocaleString()}</span>
              </div>
            )}
          </div>
        )}

        {/* Feedback Section (Booking only, completed status) */}
        {isBooking && booking!.status === 'completed' && (
          <div className="rounded-3xl border border-pos bg-pos-bg/50 p-6 shadow-sm space-y-4">
            <p className="flex items-center gap-2 font-brand text-xs font-black uppercase tracking-wider text-pos">
              <Star className="size-4.5 fill-g50 text-g50" />
              Feedback from Employer
            </p>
            
            {booking!.completionRating != null ? (
              <div className="flex items-center gap-2">
                <div className="flex gap-0.5">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      className={`size-5 ${i < booking!.completionRating! ? 'fill-g50 text-g50' : 'fill-transparent text-i3'}`}
                    />
                  ))}
                </div>
                <span className="font-brand text-lg font-black text-i0">{booking!.completionRating}/5</span>
              </div>
            ) : (
              <p className="font-body text-xs text-i3">No rating (old completed job).</p>
            )}

            {booking!.wouldRehireWorker != null && (
              <p className="rounded-2xl border border-pos/20 bg-wh p-3.5 font-body text-sm font-semibold leading-relaxed text-i1">
                {booking!.wouldRehireWorker
                  ? 'Employer said: They would like to rehire you in the future.'
                  : 'Employer said: They would not rehire you for now.'}
              </p>
            )}

            {booking!.completionFeedback?.trim() && (
              <p className="font-body text-xs leading-relaxed text-i2 whitespace-pre-wrap italic bg-wh/60 p-3 rounded-xl border border-line/20">
                "{booking!.completionFeedback}"
              </p>
            )}

            {booking!.completionPhotoURLs && booking!.completionPhotoURLs.length > 0 && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 pt-2">
                {booking!.completionPhotoURLs.map((url) => (
                  <button
                    key={url}
                    type="button"
                    className="overflow-hidden rounded-2xl border border-line bg-wh active:scale-95 transition-all shadow-xs"
                    onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}
                  >
                    <img src={url} alt="" className="aspect-square w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Action Buttons Section */}
        <div className="space-y-3 pt-3">
          {isApp && onViewJob && application!.jobId && (
            <button
              type="button"
              onClick={() => onViewJob(application!.jobId!)}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-d60 bg-wh font-body text-base font-bold text-d60 hover:bg-d5 active:scale-98 transition-all shadow-sm cursor-pointer"
            >
              View Job Post
            </button>
          )}

          {isBooking && onViewInEarnings && booking!.status === 'completed' && booking!.id && (
            <button
              type="button"
              onClick={onViewInEarnings}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-g50 bg-g10 font-body text-base font-bold text-g70 hover:bg-g50/20 active:scale-98 transition-all shadow-sm cursor-pointer"
            >
              View in Earnings
            </button>
          )}

          {isApp && onCall && application!.status === 'accepted' && application!.employerPhone && (
            <button
              type="button"
              onClick={() => onCall(application!.employerPhone!)}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-pos bg-pos-bg font-body text-base font-bold text-pos hover:opacity-90 active:scale-98 transition-all shadow-sm cursor-pointer"
            >
              <Phone className="size-4 shrink-0" />
              Call Employer
            </button>
          )}

          <button
            type="button"
            onClick={onMessageEmployer}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-line bg-wh font-body text-base font-bold text-i0 hover:bg-bg active:scale-98 transition-all shadow-sm cursor-pointer"
          >
            <MessageSquare className="size-4 shrink-0 text-d60" />
            Message Employer
          </button>
        </div>
      </div>
    </div>
  );
};
