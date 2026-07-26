/**
 * Read-only job posting detail for workers / applicants (Grab-style layout).
 */

import { Briefcase, MapPin, Phone, Send } from 'lucide-react';
import React, { useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { formatPHP } from '../../lib/utils';
import type { JobApplication, JobPosting } from '../../types/matching';
import { GrabBtn, GrabTopBar } from '../ui/GrabUI';

function applicationStatusLabel(status: JobApplication['status']): string {
  switch (status) {
    case 'accepted':
      return 'Your application was accepted';
    case 'rejected':
      return 'Not selected for this job';
    case 'withdrawn':
      return 'You withdrew your application';
    case 'viewed':
      return 'Viewed by employer';
    case 'shortlisted':
      return 'You are shortlisted';
    default:
      return 'Waiting for employer\'s response';
  }
}

export interface ApplicantJobPostingScreenProps {
  job: JobPosting;
  myApplication: JobApplication | null;
  onBack: () => void;
  onCallEmployer?: (phone: string) => void;
  /** Submit an application (express interest) with an optional note. */
  onApply?: (note: string) => Promise<void>;
}

export const ApplicantJobPostingScreen: React.FC<ApplicantJobPostingScreenProps> = ({
  job,
  myApplication,
  onBack,
  onCallEmployer,
  onApply,
}) => {
  const { t } = useTranslation();
  const [note, setNote] = useState('');
  const [applying, setApplying] = useState(false);

  const canApply = !myApplication && job.status === 'active' && !!onApply;

  const handleApply = async () => {
    if (!onApply || applying) return;
    setApplying(true);
    try {
      await onApply(note.trim());
    } finally {
      setApplying(false);
    }
  };

  const posted =
    job.postedAt instanceof Date
      ? job.postedAt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
      : '';

  return (
    <div className="flex flex-col h-screen bg-bg">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-wh shadow-md shrink-0">
        <GrabTopBar
          onBack={onBack}
          title={t('applicant.jobDetails')}
          sub={job.hirerName?.trim() || 'Employer'}
        />
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 max-w-lg mx-auto w-full pb-32">
        <div
          className="w-full rounded-[14px] border border-[#E2DDD8] bg-wh px-4 py-4"
          style={{ boxShadow: '0 2px 12px rgba(0,0,0,.06)' }}
        >
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="rounded-full bg-pos-bg px-2.5 py-0.5 font-body text-[10px] font-bold uppercase tracking-wide text-pos border border-pos/25">
              {job.status === 'active' ? 'Open' : job.status}
            </span>
            {posted ? (
              <span className="font-body text-[11px] text-i3">Posted on {posted}</span>
            ) : null}
          </div>
          <h1 className="font-brand font-extrabold text-[19px] leading-snug text-i0">{job.title}</h1>
          <p className="mt-2 font-brand font-extrabold text-g50 text-lg">
            {job.budget.min === job.budget.max
              ? formatPHP(job.budget.min)
              : `${formatPHP(job.budget.min)} – ${formatPHP(job.budget.max)}`}
            <span className="font-body font-semibold text-xs text-i3 ml-1">· {job.budget.type}</span>
          </p>
          {(job.location?.city || job.location?.address) && (
            <p className="mt-3 flex items-start gap-2 font-body text-[13px] text-i1">
              <MapPin className="mt-0.5 size-4 shrink-0 text-d60" aria-hidden />
              <span>{job.location.address || job.location.city}</span>
            </p>
          )}
        </div>

        {myApplication ? (
          <div
            className="w-full rounded-[14px] border border-[#E2DDD8] bg-wh px-4 py-3.5"
            style={{ boxShadow: '0 2px 12px rgba(0,0,0,.06)' }}
          >
            <p className="font-body text-[11px] font-bold uppercase tracking-wide text-i3">Your Application Status</p>
            <p className="mt-1 font-brand font-bold text-[15px] text-i0">
              {applicationStatusLabel(myApplication.status)}
            </p>
            {myApplication.coverLetter?.trim() ? (
              <p className="mt-2 font-body text-[13px] leading-relaxed text-i2 line-clamp-4 italic">
                "{myApplication.coverLetter}"
              </p>
            ) : null}
          </div>
        ) : canApply ? (
          <div
            className="w-full rounded-[14px] border border-d30 bg-d5 px-4 py-4"
            style={{ boxShadow: '0 2px 12px rgba(0,0,0,.06)' }}
          >
            <label className="font-body text-[11px] font-bold uppercase tracking-wide text-i3">
              {t('applicant.notePlaceholder')}
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              className="mt-2 w-full resize-none rounded-xl border border-line bg-wh px-3 py-2.5 font-body text-[15px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
              placeholder={t('applicant.notePlaceholder')}
            />
          </div>
        ) : null}

        <div
          className="w-full rounded-[14px] border border-[#E2DDD8] bg-wh px-4 py-4"
          style={{ boxShadow: '0 2px 12px rgba(0,0,0,.06)' }}
        >
          <div className="flex items-center gap-2 mb-2">
            <Briefcase className="size-4 text-d60" aria-hidden />
            <h2 className="font-brand font-bold text-[15px] text-i0">What this job is about</h2>
          </div>
          <p className="font-body text-[14px] leading-relaxed text-i1 whitespace-pre-wrap">{job.description}</p>
        </div>

        {job.skillsRequired && job.skillsRequired.length > 0 ? (
          <div className="w-full">
            <p className="font-body text-[11px] font-bold uppercase tracking-wide text-i3 mb-2 px-0.5">
              Skills you need for this job
            </p>
            <div className="flex flex-wrap gap-2">
              {job.skillsRequired.map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-line bg-d5/60 px-3 py-1 font-body text-[12px] font-semibold text-i1"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* Floating Action Buttons */}
      {canApply ? (
        <div className="fixed bottom-0 left-0 right-0 z-30 mx-auto max-w-lg border-t border-line bg-wh px-4 pb-8 pt-3">
          <GrabBtn
            label={applying ? t('applicant.applying') : t('applicant.apply')}
            icon={Send}
            color="#E54D0D"
            onClick={() => void handleApply()}
            disabled={applying}
          />
        </div>
      ) : myApplication?.status === 'accepted' && myApplication.employerPhone && onCallEmployer ? (
        <div className="fixed bottom-0 left-0 right-0 z-30 mx-auto max-w-lg border-t border-line bg-wh px-4 pb-8 pt-3">
          <GrabBtn
            label={t('applicant.callEmployer')}
            sub={myApplication.employerPhone}
            icon={Phone}
            outline
            color="#12A898"
            onClick={() => onCallEmployer(myApplication.employerPhone!)}
          />
        </div>
      ) : null}
    </div>
  );
};
