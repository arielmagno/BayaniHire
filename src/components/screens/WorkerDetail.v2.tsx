/**
 * WorkerDetail.v2 (Grab-style)
 * Full worker profile with tabs for about/portfolio/reviews
 * ✅ REVAMP 2026: Contact unlock feature (₱15)
 */

import {
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Shield,
  Star,
} from 'lucide-react';
import { useState } from 'react';
import { cn, formatPHP } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import { Avatar } from '../ui/Avatar';
import { GrabBtn, StatsCard } from '../ui/GrabUI';
import { VerificationBadge } from '../ui/VerificationBadge';

interface WorkerDetailV2Props {
  worker: UserProfile;
  onBack: () => void;
  onMessage: () => void;
  onBook: () => void;
  onCall?: () => void;
  showBookCta?: boolean;
  // ✅ REVAMP 2026: Credit management for unlock
  currentCredits?: number;
  onUnlockContact?: (workerId: string) => Promise<boolean>;
}

export const WorkerDetailV2: React.FC<WorkerDetailV2Props> = ({
  worker,
  onBack,
  onMessage,
  onBook,
  onCall,
  showBookCta = true,
  currentCredits = 0,
  onUnlockContact,
}) => {
  const [tab, setTab] = useState<'about' | 'portfolio' | 'reviews'>('about');
  const [isContactUnlocked, setIsContactUnlocked] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);

  const UNLOCK_COST = 15; // ₱15 unlock fee

  const handleUnlockContact = async () => {
    if (isUnlocking) return;

    if (currentCredits < UNLOCK_COST) {
      alert('Kulang ang credits mo. Mag-load muna ng ₱15 para ma-unlock ang contact.');
      return;
    }

    setIsUnlocking(true);
    try {
      if (onUnlockContact) {
        const success = await onUnlockContact(worker.id);
        if (success) {
          setIsContactUnlocked(true);
          // Success feedback (you can replace with toast)
          alert('Contact na-unlock na! Valid for 48 hours.');
        } else {
          alert('Hindi nag-succeed ang unlock. Try again.');
        }
      } else {
        // Fallback: just unlock locally if no handler
        setIsContactUnlocked(true);
      }
    } catch (error) {
      console.error('Unlock error:', error);
      alert('May error. Try again.');
    } finally {
      setIsUnlocking(false);
    }
  };

  return (
    <div className="absolute inset-0 bg-[#F5F2EE] flex flex-col overflow-hidden animate-slide-in-right">
      {/* Hero section */}
      <div
        className="h-[200px] flex-shrink-0 relative"
        style={{
          background: `linear-gradient(160deg, ${worker.accentColor || '#12A898'}28, ${worker.accentColor || '#12A898'}55)`,
        }}
      >
        <button
          onClick={onBack}
          className="absolute top-[54px] left-4 w-[38px] h-[38px] rounded-full bg-white/82 border-none flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,.14)]"
        >
          <ArrowLeft size={18} strokeWidth={2} className="text-[#1A1209]" />
        </button>

        {/* Avatar positioned to overlap */}
        <div className="absolute bottom-[-36px] left-5">
          <div className="relative">
            <Avatar
              src={worker.photoURL}
              name={worker.name}
              size={72}
              fallbackColor={worker.accentColor}
            />
            {worker.availability?.availableNow && (
              <div
                className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full border-[3px] border-white"
                style={{ background: '#16A057' }}
              />
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="absolute bottom-3.5 right-4 flex gap-2">
          <button
            onClick={onMessage}
            className="flex items-center gap-1.5 bg-white border border-[#E2DDD8] rounded-[12px] px-3.5 py-2"
          >
            <MessageCircle size={15} strokeWidth={2} className="text-[#12A898]" />
            <span className="font-body font-semibold text-[12.5px] text-[#1A1209]">Message</span>
          </button>
          <button
            onClick={onCall}
            disabled
            className="flex items-center gap-1.5 bg-white border border-[#E2DDD8] rounded-[12px] px-3.5 py-2 opacity-50"
          >
            <Phone size={15} strokeWidth={2} className="text-[#12A898]" />
            <span className="font-body font-semibold text-[12.5px] text-[#1A1209]">Call</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4.5 pt-11 pb-24">
        {/* Identity */}
        <div className="flex justify-between items-start mb-3.5">
          <div>
            <div className="font-brand font-bold text-[22px] text-[#1A1209] leading-tight">
              {worker.name}
            </div>
            <div className="font-body font-medium text-[14px] text-[#12A898] mt-0.5">
              {worker.skill || worker.skills[0]}
            </div>
            <div className="flex items-center gap-1.5 mt-1.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  size={13}
                  fill={i <= Math.round(worker.rating || 0) ? '#F0A500' : 'none'}
                  stroke={i <= Math.round(worker.rating || 0) ? '#F0A500' : '#B5AFA8'}
                  strokeWidth={1.5}
                />
              ))}
              <span className="font-body font-semibold text-[13px] text-[#1A1209] ml-0.5">
                {worker.rating?.toFixed(1) || '0.0'}
              </span>
              <span className="font-body text-[12px] text-[#7A6E63]">
                ({worker.reviewCount || 0} reviews)
              </span>
            </div>
          </div>
          {worker.verificationTier && (
            <VerificationBadge tier={worker.verificationTier} variant="full" />
          )}
        </div>

        {/* Stats strip */}
        <StatsCard
          stats={[
            {
              value:
                worker.dailyRate != null && worker.dailyRate > 0
                  ? formatPHP(worker.dailyRate, 'day')
                  : worker.hourlyRate
                    ? formatPHP(worker.hourlyRate, 'hr')
                    : 'N/A',
              label: worker.dailyRate != null && worker.dailyRate > 0 ? 'Araw-araw' : 'Rate',
            },
            {
              value: worker.responseTime ? `${worker.responseTime}h` : 'N/A',
              label: 'Response',
            },
            {
              value: worker.completionRate ? `${worker.completionRate}%` : 'N/A',
              label: 'Completion',
            },
          ]}
          className="mb-4.5"
        />

        {/* Skill chips */}
        <div className="flex flex-wrap gap-1.5 mb-4.5">
          {worker.skills.slice(0, 6).map((skill) => (
            <span
              key={skill}
              className="font-body font-semibold text-[12px] bg-[#EBF9F7] text-[#0D8073] border border-[#C4EDE9] px-3 py-1.5 rounded-full"
            >
              {skill}
            </span>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex bg-[#F5F2EE] rounded-[12px] p-1 mb-4.5 gap-1">
          {['about', 'portfolio', 'reviews'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t as typeof tab)}
              className={`flex-1 py-2.5 font-body font-bold text-[12.5px] border-none rounded-[9px] cursor-pointer transition-all duration-200 capitalize ${
                tab === t
                  ? 'bg-white text-[#1A1209] shadow-[0_1px_6px_rgba(0,0,0,.08)]'
                  : 'bg-[#F5F2EE] text-[#7A6E63]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {tab === 'about' && (
          <div>
            <p className="font-body text-[14px] text-[#36291A] leading-[1.68] mb-4">
              {worker.bio ||
                'Experienced professional ready to help with your project. Contact me to discuss your needs.'}
            </p>

            {/* Details */}
            {[
              {
                icon: '📍',
                label: 'Service Areas',
                value: worker.serviceAreas?.join(', ') || worker.location.city || 'Cebu City',
              },
              {
                icon: '⏱',
                label: 'Response Time',
                value: worker.responseTime
                  ? `Within ${worker.responseTime} hours`
                  : 'Within 24 hours',
              },
              {
                icon: '🌐',
                label: 'Languages',
                value: worker.languages?.join(', ') || 'Cebuano, Tagalog, English',
              },
              {
                icon: '🎓',
                label: 'Experience',
                value: worker.yearsOfExperience
                  ? `${worker.yearsOfExperience} years`
                  : 'Experienced professional',
              },
            ].map(({ icon, label, value }) => (
              <div key={label} className="flex gap-3 py-3 border-b border-[#E2DDD8]">
                <span className="text-[16px] leading-[1.5]">{icon}</span>
                <div>
                  <div className="font-body font-medium text-[11px] text-[#7A6E63] mb-0.5">
                    {label}
                  </div>
                  <div className="font-body font-semibold text-[13.5px] text-[#1A1209]">
                    {value}
                  </div>
                </div>
              </div>
            ))}

            {/* ✅ REVAMP 2026: Contact Details (Locked behind ₱15 unlock) */}
            <div className="mt-4 bg-white border-2 border-[#FFE8DC] rounded-[14px] p-4">
              {!isContactUnlocked ? (
                <>
                  {/* Locked view with blur */}
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Lock size={16} className="text-[#FF5F1F]" />
                      <span className="font-body font-bold text-[13px] text-[#1A1209]">
                        Contact Details (Locked)
                      </span>
                    </div>

                    <div
                      className={cn(
                        'space-y-2 select-none pointer-events-none',
                        'filter blur-md opacity-60',
                      )}
                    >
                      <div className="flex items-center gap-2 text-[13px] text-[#36291A]">
                        <Phone size={14} className="text-[#12A898]" />
                        <span>+63 917 123 4567</span>
                      </div>
                      <div className="flex items-center gap-2 text-[13px] text-[#36291A]">
                        <MapPin size={14} className="text-[#12A898]" />
                        <span>123 Sample Street, Barangay Example</span>
                      </div>
                    </div>
                  </div>

                  {/* Unlock button */}
                  <button
                    onClick={handleUnlockContact}
                    disabled={isUnlocking || currentCredits < UNLOCK_COST}
                    className={cn(
                      'w-full py-3 rounded-[12px] font-body font-bold text-[14px]',
                      'flex items-center justify-center gap-2 transition-all',
                      'bg-[#FF5F1F] text-white hover:bg-[#E54D0D]',
                      'disabled:opacity-50 disabled:cursor-not-allowed',
                    )}
                  >
                    <Lock size={16} />
                    <span>
                      {isUnlocking ? 'Nag-unlock...' : `I-Unlock ang Contact — ₱${UNLOCK_COST}`}
                    </span>
                  </button>

                  {/* Trust messaging */}
                  <div className="mt-3 flex items-start gap-2">
                    <Shield size={14} className="text-[#12A898] flex-shrink-0 mt-0.5" />
                    <p className="text-[11px] text-[#7A6E63] leading-[1.5]">
                      <strong className="text-[#12A898]">48-hour refund guarantee:</strong> Kung
                      hindi ka satisfied or kung scammer, bumalik ang pera mo.
                    </p>
                  </div>

                  {currentCredits < UNLOCK_COST && (
                    <div className="mt-2 p-2 bg-[#FCECEA] border border-[#D93025] rounded-lg">
                      <p className="text-[11px] text-[#D93025]">
                        Kulang ang credits mo. Current balance: ₱{currentCredits}. Mag-load ng ₱
                        {UNLOCK_COST - currentCredits} pa.
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* Unlocked view */}
                  <div className="mb-3">
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle2 size={16} className="text-[#16A057]" />
                      <span className="font-body font-bold text-[13px] text-[#16A057]">
                        Contact Unlocked ✓
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2">
                        <Phone size={14} className="text-[#12A898]" />
                        <a
                          href={`tel:${worker.phone || '+639171234567'}`}
                          className="font-body font-semibold text-[13.5px] text-[#12A898] underline"
                        >
                          {worker.phone || '+63 917 123 4567'}
                        </a>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin size={14} className="text-[#12A898] flex-shrink-0 mt-0.5" />
                        <span className="font-body text-[13px] text-[#36291A] leading-[1.5]">
                          {worker.contactAddress ||
                            worker.location.address ||
                            '123 Sample Street, Cebu City'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-2 bg-[#E3F6ED] border border-[#16A057] rounded-lg">
                    <p className="text-[11px] text-[#16A057]">
                      Valid for 48 hours. Kung may problema, report agad para ma-refund.
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Certifications */}
            {worker.certifications && worker.certifications.length > 0 && (
              <div className="mt-4">
                <div className="font-body font-semibold text-[11px] text-[#7A6E63] tracking-[0.6px] mb-2">
                  CERTIFICATIONS
                </div>
                {worker.certifications.map((cert, i) => (
                  <div
                    key={i}
                    className="bg-white border border-[#E2DDD8] rounded-[14px] p-3.5 mb-2"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-[10px] bg-[#EBF9F7] flex items-center justify-center flex-shrink-0">
                        <CheckCircle2 size={20} strokeWidth={2} className="text-[#12A898]" />
                      </div>
                      <div className="flex-1">
                        <div className="font-body font-semibold text-[13.5px] text-[#1A1209]">
                          {cert.name}
                        </div>
                        <div className="font-body text-[12px] text-[#7A6E63] mt-0.5">
                          {cert.issuer}
                          {cert.year && ` • ${cert.year}`}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Work History */}
            {worker.workHistory && worker.workHistory.length > 0 && (
              <div className="mt-4">
                <div className="font-body font-semibold text-[11px] text-[#7A6E63] tracking-[0.6px] mb-2">
                  WORK HISTORY
                </div>
                {worker.workHistory.map((work, i) => (
                  <div
                    key={i}
                    className="bg-white border border-[#E2DDD8] rounded-[14px] p-3.5 mb-2"
                  >
                    <div className="flex items-start justify-between mb-1">
                      <div className="flex-1">
                        <div className="font-body font-semibold text-[13.5px] text-[#1A1209]">
                          {work.role}
                        </div>
                        {work.company && (
                          <div className="font-body text-[12px] text-[#7A6E63] mt-0.5">
                            {work.company}
                          </div>
                        )}
                      </div>
                      {work.isCurrentJob && (
                        <span className="px-2 py-0.5 bg-[#EBF9F7] text-[#12A898] text-[10px] font-semibold rounded-full">
                          Current
                        </span>
                      )}
                    </div>
                    <div className="font-body text-[11px] text-[#7A6E63] mb-1">
                      {work.startDate.toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                      })}{' '}
                      -{' '}
                      {work.endDate
                        ? work.endDate.toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                          })
                        : 'Present'}
                    </div>
                    {work.description && (
                      <p className="font-body text-[12px] text-[#36291A] leading-[1.5]">
                        {work.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'portfolio' && (
          <div>
            {worker.portfolioItems && worker.portfolioItems.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5">
                {worker.portfolioItems.map((item, i) => (
                  <div
                    key={i}
                    className="aspect-square rounded-[14px] overflow-hidden relative bg-[#F5F2EE] border border-[#E2DDD8]"
                  >
                    {item.imageURL ? (
                      <img
                        src={item.imageURL}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <span className="text-[36px] opacity-30">
                          {worker.skill?.includes('Electric')
                            ? '⚡'
                            : worker.skill?.includes('Plumb')
                              ? '🔧'
                              : '🛠️'}
                        </span>
                      </div>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/72 to-transparent p-2">
                      <div className="font-body font-semibold text-[10.5px] text-white">
                        {item.title}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="text-[48px] mb-2">📸</div>
                <p className="font-body text-[14px] text-[#7A6E63]">No portfolio items yet</p>
              </div>
            )}
          </div>
        )}

        {tab === 'reviews' && (
          <div>
            {worker.testimonials && worker.testimonials.length > 0 ? (
              worker.testimonials.map((review, i) => (
                <div key={i} className="bg-white border border-[#E2DDD8] rounded-[14px] p-4 mb-2.5">
                  <div className="flex justify-between items-start mb-1.5">
                    <span className="font-body font-semibold text-[13.5px] text-[#1A1209]">
                      {review.clientName}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          size={11}
                          fill={i <= review.rating ? '#F0A500' : 'none'}
                          stroke={i <= review.rating ? '#F0A500' : '#B5AFA8'}
                          strokeWidth={1.5}
                        />
                      ))}
                    </div>
                  </div>
                  <p className="font-body text-[13.5px] text-[#36291A] leading-[1.55] mb-2">
                    {review.text}
                  </p>
                  <div className="font-body font-medium text-[11px] text-[#7A6E63]">
                    Project: {review.projectType || 'Service'}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <div className="text-[48px] mb-2">💬</div>
                <p className="font-body text-[14px] text-[#7A6E63]">No reviews yet</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action bar */}
      <div
        className="absolute bottom-0 left-0 right-0 px-4.5 pt-3.5 pb-7 bg-white border-t border-[#E2DDD8] flex gap-2.5"
        style={{ paddingBottom: 'calc(28px + env(safe-area-inset-bottom))' }}
      >
        <button
          onClick={() => {}}
          className="flex-shrink-0 px-4 py-[15px] rounded-[14px] bg-[#F5F2EE] border border-[#E2DDD8] cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Bookmark size={17} strokeWidth={2} className="text-[#12A898]" />
          <span className="font-body font-semibold text-[14px] text-[#36291A]">Save</span>
        </button>
        <div className="flex-1">
          {showBookCta ? (
            <GrabBtn label="Book This Worker" onClick={onBook} icon={Calendar} color="#FF5F1F" />
          ) : (
            <div className="flex h-full min-h-[52px] items-center justify-center rounded-[14px] border border-[#E2DDD8] bg-[#F5F2EE] px-3">
              <p className="text-center font-body text-[11px] font-medium text-[#7A6E63]">
                Booking: employers / clients only
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
