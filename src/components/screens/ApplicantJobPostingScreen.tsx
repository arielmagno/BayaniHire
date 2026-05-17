/**
 * Read-only job posting detail for workers / applicants (Grab-style layout).
 */

import { Briefcase, MapPin, MessageSquare, Phone } from 'lucide-react';
import React from 'react';
import { formatPHP } from '../../lib/utils';
import type { JobApplication, JobPosting } from '../../types/matching';
import { GrabBtn, GrabTopBar } from '../ui/GrabUI';

function applicationStatusLabel(status: JobApplication['status']): string {
  switch (status) {
    case 'accepted':
      return 'Na-accept ang aplikasyon mo';
    case 'rejected':
      return 'Hindi napili sa post na ito';
    case 'withdrawn':
      return 'Binawi mo ang aplikasyon';
    case 'viewed':
      return 'Nakita na ng employer';
    case 'shortlisted':
      return 'Nasa shortlist ka';
    default:
      return 'Naghihintay ng sagot mula sa employer';
  }
}

export interface ApplicantJobPostingScreenProps {
  job: JobPosting;
  myApplication: JobApplication | null;
  onBack: () => void;
  onMessageEmployer: () => void;
  onCallEmployer?: (phone: string) => void;
}

export const ApplicantJobPostingScreen: React.FC<ApplicantJobPostingScreenProps> = ({
  job,
  myApplication,
  onBack,
  onMessageEmployer,
  onCallEmployer,
}) => {
  const posted =
    job.postedAt instanceof Date
      ? job.postedAt.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
      : '';

  return (
    <div className="min-h-screen bg-bg pb-28">
      <div className="sticky top-0 z-20 bg-wh shadow-md">
        <GrabTopBar
          onBack={onBack}
          title="Detalye ng trabaho"
          sub={job.hirerName?.trim() || 'Employer'}
        />
      </div>

      <div className="w-full max-w-lg mx-auto px-4 pt-4 space-y-3">
        <div
          className="w-full rounded-[14px] border border-[#E2DDD8] bg-wh px-4 py-4"
          style={{ boxShadow: '0 2px 12px rgba(0,0,0,.06)' }}
        >
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="rounded-full bg-d5 px-2.5 py-0.5 font-body text-[10px] font-bold uppercase tracking-wide text-d70">
              {job.status === 'active' ? 'Bukas' : job.status}
            </span>
            {posted ? (
              <span className="font-body text-[11px] text-i3">Post noong {posted}</span>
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
            <p className="font-body text-[11px] font-bold uppercase tracking-wide text-i3">Aplikasyon mo</p>
            <p className="mt-1 font-brand font-bold text-[15px] text-i0">
              {applicationStatusLabel(myApplication.status)}
            </p>
            {myApplication.coverLetter?.trim() ? (
              <p className="mt-2 font-body text-[13px] leading-relaxed text-i2 line-clamp-4">
                {myApplication.coverLetter}
              </p>
            ) : null}
          </div>
        ) : (
          <div
            className="w-full rounded-[14px] border border-d30/50 bg-d5/40 px-4 py-3 font-body text-[13px] text-i1"
          >
            Makikita mo rito ang status kapag may aplikasyon ka sa post na ito.
          </div>
        )}

        <div
          className="w-full rounded-[14px] border border-[#E2DDD8] bg-wh px-4 py-4"
          style={{ boxShadow: '0 2px 12px rgba(0,0,0,.06)' }}
        >
          <div className="flex items-center gap-2 mb-2">
            <Briefcase className="size-4 text-d60" aria-hidden />
            <h2 className="font-brand font-bold text-[15px] text-i0">Deskripsyon</h2>
          </div>
          <p className="font-body text-[14px] leading-relaxed text-i1 whitespace-pre-wrap">{job.description}</p>
        </div>

        {job.skillsRequired && job.skillsRequired.length > 0 ? (
          <div className="w-full">
            <p className="font-body text-[11px] font-bold uppercase tracking-wide text-i3 mb-2 px-0.5">
              Skills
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

        <div className="fixed bottom-0 left-0 right-0 z-30 mx-auto max-w-lg space-y-2 border-t border-line bg-wh/95 px-4 pb-8 pt-3 backdrop-blur-sm">
          <GrabBtn
            label="Mensahe sa employer"
            icon={MessageSquare}
            onClick={onMessageEmployer}
            color="#FF5F1F"
          />
          {myApplication?.status === 'accepted' && myApplication.employerPhone && onCallEmployer ? (
            <GrabBtn
              label="Tumawag"
              sub={myApplication.employerPhone}
              icon={Phone}
              outline
              color="#12A898"
              onClick={() => onCallEmployer(myApplication.employerPhone!)}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
};
