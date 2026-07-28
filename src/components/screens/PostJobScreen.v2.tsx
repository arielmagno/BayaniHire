/**
 * PostJobScreen V2 — Conversational Single-Page Job Posting
 *
 * Replaces the 6-step wizard with a streamlined single-page form.
 * Features:
 * - Quick Mode (4 required fields) vs Full Mode (+ optional details)
 * - GPS auto-fill for location
 * - Budget suggestions based on skills
 * - Radix UI Tabs, Accordion, ToggleGroup
 * - Conversational prompts ("Tell us what you need...")
 * - Always-visible Post button
 */

import * as Accordion from '@radix-ui/react-accordion';
import * as Tabs from '@radix-ui/react-tabs';
import * as ToggleGroup from '@radix-ui/react-toggle-group';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Loader2,
  Locate,
  Plus,
  Radio,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  getSkillSuggestions,
  SKILLS_DATABASE,
  type SkillCategory,
} from '../../constants/skillsCatalog';
import { scrollFieldIntoView, useKeyboardInset } from '../../hooks/useKeyboardInset';
import {
  formatBudgetHint,
  getBudgetSuggestion,
  getCurrentLocation,
  reverseGeocode,
} from '../../lib/jobPostingHelpers';
import type { NominatimHit } from '../../lib/nominatimGeocode';
import { searchPhilippinesPlaces } from '../../lib/nominatimGeocode';
import { cn } from '../../lib/utils';
import {
  Button,
  LocationMapPreview,
  MicDictationButton,
  useErrorToast,
  useSuccessToast,
} from '../ui';
import { Confetti } from '../ui/Confetti';
import { JobPostSuccessModal } from '../ui/JobPostSuccessModal';
import { LogoBadge } from '../ui/Logo';

const DESCRIPTION_MAX_LEN = 8000;
const MAX_JOB_SKILLS = 5;

/** Same popular trades as Offer your skill — clients hire the same community. */
const POPULAR_SKILL_CHIPS = [
  'Cleaner',
  'Electrician',
  'Plumber',
  'Carpenter',
  'Painter',
  'A/C Repair',
  'Driver / Rider',
  'Handyman',
  'Cook',
  'Beautician / Nail Tech',
] as const;

const QUICK_SKILL_CHIPS = [
  ...POPULAR_SKILL_CHIPS,
  'Mason',
  'Welder',
  'Appliance Repair',
  'Auto Mechanic',
  'Cabinet Maker',
  'Tile Setter',
  'Roofing',
  'CCTV Installation',
  'Delivery & Logistics',
  'Moving & Relocation',
  'Laundry Service',
  'Barber / Haircut',
  'Massage Therapist',
  'Nanny / Housekeeper',
  'Elderly Care',
  'Gardening',
  'Landscaper',
  'Pest Control',
  'Seamstress / Tailor',
  'Baker',
  'Tutor',
  'Security Guard',
] as const;

const chipBase =
  'min-h-11 px-3 py-1.5 rounded-xl border text-sm font-body font-semibold transition-colors active:scale-[0.98]';
/** Visible overflow so skill/location suggestion lists are not clipped. */
const sectionCard =
  'rounded-[28px] border border-a20/60 bg-wh premium-shadow';
const sectionPad = 'px-3.5 py-3 space-y-2.5';

interface PostJobScreenProps {
  onBack: () => void;
  onSubmit: (jobData: JobFormData) => void | Promise<void>;
  skipSuccessCelebration?: boolean;
  initialData?: Partial<JobFormData>;
  isEditMode?: boolean;
  /** Secondary path: recommend a trusted person instead of posting publicly. */
  onRecommendSomeone?: () => void;
  /** Pro/Premier can broadcast Emergency Jobs to nearby workers. */
  canEmergencyBroadcast?: boolean;
  /** Called when user tries to enable Emergency without Pro. */
  onRequirePremium?: () => void;
  /** Open dedicated Emergency (Pasabog) composer. */
  onOpenEmergencyComposer?: () => void;
}

export interface JobFormData {
  title: string;
  description: string;
  skillsRequired: string[];
  location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
  };
  budgetMin: number;
  budgetMax: number;
  budgetType: 'hourly' | 'fixed' | 'daily' | 'negotiable';
  startDate?: string;
  duration?: string;
  /** When true, job is fan-out as Emergency broadcast within radius. */
  broadcastEmergency?: boolean;
  broadcastRadiusKm?: number;
}

export const PostJobScreen: React.FC<PostJobScreenProps> = ({
  onBack,
  onSubmit,
  skipSuccessCelebration = false,
  initialData,
  isEditMode = false,
  onRecommendSomeone,
  canEmergencyBroadcast = false,
  onRequirePremium,
  onOpenEmergencyComposer,
}) => {
  // Form state
  const [formData, setFormData] = useState<JobFormData>({
    title: initialData?.title || '',
    description: initialData?.description || '',
    skillsRequired: initialData?.skillsRequired || [],
    location: initialData?.location || {
      lat: 10.3157,
      lng: 123.8854,
      address: '',
      city: 'Cebu City',
    },
    budgetMin: initialData?.budgetMin || 0,
    budgetMax: initialData?.budgetMax || 0,
    budgetType: initialData?.budgetType || 'negotiable',
    startDate: initialData?.startDate,
    duration: initialData?.duration,
    broadcastEmergency: initialData?.broadcastEmergency || false,
    broadcastRadiusKm: initialData?.broadcastRadiusKm || 3,
  });

  // UI state
  const [mode, setMode] = useState<'quick' | 'full'>('quick');
  // The fixed footer's height varies (summary card + wrapped validation
  // hints appear/disappear as the form fills in) — track it so the scroll
  // area's bottom padding always clears it instead of a static guess.
  const footerRef = useRef<HTMLElement>(null);
  const [footerHeight, setFooterHeight] = useState(180);
  const keyboardInset = useKeyboardInset();

  useLayoutEffect(() => {
    const node = footerRef.current;
    if (!node) return;
    const update = () => setFooterHeight(node.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const [submitting, setSubmitting] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [skillSearchQuery, setSkillSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showAllSkills, setShowAllSkills] = useState(false);
  const [locSuggestions, setLocSuggestions] = useState<NominatimHit[]>([]);
  const [locationValidated, setLocationValidated] = useState(
    !!initialData?.location?.address && initialData.location.address.length > 0
  );
  const [accordionValue, setAccordionValue] = useState<string[]>([]);

  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  // Skill search suggestions
  const searchSuggestions = useMemo(() => {
    return getSkillSuggestions(skillSearchQuery).slice(0, 8);
  }, [skillSearchQuery]);

  // Budget suggestion based on skills
  const budgetSuggestion = useMemo(() => {
    return getBudgetSuggestion(formData.skillsRequired);
  }, [formData.skillsRequired]);

  const budgetHint = useMemo(() => {
    return formatBudgetHint(formData.skillsRequired);
  }, [formData.skillsRequired]);

  // Categories for skill picker
  const categories = useMemo(() => Object.keys(SKILLS_DATABASE), []);
  const categorySkills = useMemo(() => {
    if (!selectedCategory) return [];
    return SKILLS_DATABASE[selectedCategory as SkillCategory] || [];
  }, [selectedCategory]);

  // Location autocomplete
  useEffect(() => {
    const q = formData.location.address.trim();
    if (q.length < 4) {
      setLocSuggestions([]);
      return;
    }
    const t = window.setTimeout(() => {
      void searchPhilippinesPlaces(q, 6).then(setLocSuggestions);
    }, 400);
    return () => window.clearTimeout(t);
  }, [formData.location.address]);

  // Validation
  const isValid = useMemo(() => {
    const hasTitle = formData.title.trim().length >= 5;
    const hasSkills = formData.skillsRequired.length >= 1;
    const hasLocation = formData.location.address.trim().length >= 5 && locationValidated;
    const hasBudget = formData.budgetType === 'negotiable' || formData.budgetMin > 0;
    return hasTitle && hasSkills && hasLocation && hasBudget;
  }, [formData, locationValidated]);

  // Handlers
  const handleGPSLocation = async () => {
    setGpsLoading(true);
    try {
      const coords = await getCurrentLocation();
      if (coords) {
        const geo = await reverseGeocode(coords.lat, coords.lng);
        if (geo) {
          setFormData((prev) => ({
            ...prev,
            location: {
              lat: coords.lat,
              lng: coords.lng,
              address: geo.address,
              city: geo.city,
            },
          }));
          setLocationValidated(true);
          successToast('Location found!', geo.city);
        } else {
          errorToast('Location error', 'Could not determine address');
        }
      } else {
        errorToast('GPS unavailable', 'Please enter address manually');
      }
    } catch {
      errorToast('GPS error', 'Please enable location access');
    } finally {
      setGpsLoading(false);
    }
  };

  const pickLocation = (hit: NominatimHit) => {
    const cityLabel = hit.city?.trim() || hit.displayName.split(',')[0]?.trim() || '';
    setFormData((prev) => ({
      ...prev,
      location: {
        lat: hit.lat,
        lng: hit.lng,
        address: hit.displayName,
        city: cityLabel || prev.location.city,
      },
    }));
    setLocationValidated(true);
    setLocSuggestions([]);
  };

  const addSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (!trimmed) return;
    if (formData.skillsRequired.includes(trimmed)) return;
    if (formData.skillsRequired.length >= MAX_JOB_SKILLS) {
      errorToast('Maximum skills reached', `You can select up to ${MAX_JOB_SKILLS} skills for this hire.`);
      return;
    }

    setFormData((prev) => ({
      ...prev,
      skillsRequired: [...prev.skillsRequired, trimmed],
    }));
    setSkillSearchQuery('');

    // Auto-suggest budget if first skill (skip when negotiable)
    if (
      formData.skillsRequired.length === 0 &&
      formData.budgetMin === 0 &&
      formData.budgetType !== 'negotiable'
    ) {
      const suggestion = getBudgetSuggestion([trimmed]);
      setFormData((prev) => ({
        ...prev,
        budgetMin: suggestion.avg,
        budgetMax: suggestion.avg,
      }));
    }
  };

  const addCustomSkill = () => {
    const trimmed = skillSearchQuery.trim();
    if (!trimmed) return;
    if (trimmed.length < 2) {
      errorToast('Skill too short', 'Please enter at least 2 characters.');
      return;
    }
    addSkill(trimmed);
  };

  const handleSkillKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      // If there are suggestions, add the first one, otherwise add as custom
      if (searchSuggestions.length > 0) {
        addSkill(searchSuggestions[0]);
      } else {
        addCustomSkill();
      }
    }
  };

  const removeSkill = (skill: string) => {
    setFormData((prev) => ({
      ...prev,
      skillsRequired: prev.skillsRequired.filter((s) => s !== skill),
    }));
  };

  const handleSubmit = async () => {
    if (!isValid || submitting) return;

    const normalized =
      formData.budgetType === 'fixed' ? { ...formData, budgetMax: formData.budgetMin } : formData;

    setSubmitting(true);
    try {
      await Promise.resolve(onSubmit(normalized));
      if (skipSuccessCelebration) return;
      setShowConfetti(true);
      setShowSuccessModal(true);
      successToast('Job Posted!', 'Workers can see it now!');
    } catch {
      errorToast('Post failed', 'Please try again');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSuccessClose = () => {
    setShowSuccessModal(false);
    setShowConfetti(false);
    setTimeout(() => onBack(), 300);
  };

  // Auto-close success modal
  useEffect(() => {
    if (showSuccessModal) {
      const timer = setTimeout(handleSuccessClose, 4000);
      return () => clearTimeout(timer);
    }
  }, [showSuccessModal]);

  return (
    <div
      data-presence="focused"
      data-tour="post-job-form"
      className="flex h-dvh flex-col overflow-hidden bg-bg font-body"
    >
      {/* Confetti */}
      <Confetti active={showConfetti} onComplete={() => setShowConfetti(false)} />

      {/* Success Modal */}
      <JobPostSuccessModal
        isOpen={showSuccessModal}
        jobTitle={formData.title}
        onClose={handleSuccessClose}
        onSwipe={handleSuccessClose}
      />

      {/* Header — Client / Apoy light chrome (subtle, not eye-straining) */}
      <header className="sticky top-0 z-50 shrink-0 border-b border-a20 bg-a10 px-4 pb-3 pt-safe shadow-sm">
        <div className="flex items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onBack}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-wh text-a60 shadow-sm transition-colors hover:bg-a20 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:ring-offset-a10"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <LogoBadge size={28} />
          <div className="min-w-0 flex-1">
            <h1 className="font-brand text-lg font-bold leading-tight text-d90">
              {isEditMode ? 'Edit your hire request' : 'Hire from the community'}
            </h1>
            <p className="font-body text-xs leading-snug text-i1">
              {isEditMode
                ? 'Update what you need so nearby workers can respond'
                : "You're posting as a client — tell skilled neighbors what to do."}
            </p>
          </div>
        </div>

        <Tabs.Root
          value={mode}
          onValueChange={(v) => setMode(v as 'quick' | 'full')}
          className="mt-3"
        >
          <Tabs.List className="flex gap-1 rounded-xl border border-a20/80 bg-wh/70 p-0.5">
            <Tabs.Trigger
              value="quick"
              className={cn(
                'min-h-[44px] flex-1 rounded-xl px-3 py-2 font-body text-sm font-bold transition-all',
                mode === 'quick' ? 'bg-wh text-a60 shadow-sm' : 'text-a60 hover:bg-a20/60',
              )}
            >
              Quick
            </Tabs.Trigger>
            <Tabs.Trigger
              value="full"
              className={cn(
                'min-h-[44px] flex-1 rounded-xl px-3 py-2 font-body text-sm font-bold transition-all',
                mode === 'full' ? 'bg-wh text-a60 shadow-sm' : 'text-a60 hover:bg-a20/60',
              )}
            >
              Full Details
            </Tabs.Trigger>
          </Tabs.List>
        </Tabs.Root>
      </header>

      {/* Main Content — keyboard-safe scroll */}
      <main
        className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-3.5 py-3"
        style={{ paddingBottom: footerHeight + 16 }}
        onFocusCapture={(e) => scrollFieldIntoView(e.target)}
      >
        {/* Client role cue — subtle Apoy */}
        <div className="flex items-start gap-2.5 rounded-[20px] border border-a20 bg-a10/70 px-3.5 py-2.5 shadow-sm">
          <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-a50" aria-hidden />
          <p className="font-body text-xs leading-snug text-i1">
            <span className="font-bold text-a60">Hiring mode.</span> Post what you need done.
            Nearby workers in your barangay can message you, negotiate, and take the job.
          </p>
        </div>

        {/* Emergency broadcast — Pro; alerts nearby workers in radius */}
        {!isEditMode && onOpenEmergencyComposer && (
          <section className={sectionCard}>
            <div className={sectionPad}>
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-a10 text-a60">
                  <Radio className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-brand text-sm font-bold text-i0">Emergency Job</p>
                  <p className="mt-0.5 font-body text-xs leading-snug text-i2">
                    Broadcast to nearby workers within a radius — for urgent fixes like a flat
                    tire or leaking pipe. Pro feature.
                  </p>
                </div>
              </div>

              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-a20 bg-a10/50 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={Boolean(formData.broadcastEmergency)}
                  onChange={(e) => {
                    const next = e.target.checked;
                    if (next && !canEmergencyBroadcast) {
                      onRequirePremium?.();
                      return;
                    }
                    setFormData((prev) => ({ ...prev, broadcastEmergency: next }));
                  }}
                  className="h-4 w-4 rounded border-2 border-a40 text-a50"
                />
                <span className="font-body text-sm text-i0">
                  <span className="font-bold">Broadcast to nearby workers</span>
                  <span className="mt-0.5 block text-xs text-i2">
                    Alerts workers in range as soon as you post
                  </span>
                </span>
              </label>

              {formData.broadcastEmergency && (
                <div className="space-y-2">
                  <p className="font-body text-xs font-bold uppercase tracking-wide text-i3">
                    Broadcast radius
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {([1, 3, 5] as const).map((km) => (
                      <button
                        key={km}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, broadcastRadiusKm: km }))
                        }
                        className={cn(
                          chipBase,
                          formData.broadcastRadiusKm === km
                            ? 'border-a50 bg-a20 text-a60'
                            : 'border-a20 bg-wh text-a60 hover:bg-a10',
                        )}
                      >
                        {km} km
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={onOpenEmergencyComposer}
                    className="min-h-11 w-full text-left font-body text-xs font-semibold text-a60 underline-offset-2 hover:underline"
                  >
                    Need map pin + urgency details? Open full Emergency form
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Section 1: What do you need? (Title) */}
        <section className={sectionCard}>
          <div className={sectionPad}>
            <div>
              <p className="font-brand text-sm font-bold text-i0">What do you need done?</p>
              <p className="mt-0.5 font-body text-xs text-i2">
                Write it like you would in a community group chat.
              </p>
            </div>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
              placeholder='e.g., "Fix my leaking kitchen sink"'
              maxLength={60}
              className="min-h-[44px] w-full border-0 border-b-2 border-a20 bg-transparent px-0 py-2 font-brand text-lg font-semibold text-i0 placeholder:text-i3 focus:border-a50 focus:outline-none"
            />
            <div className="flex items-center justify-between">
              <p className="font-body text-xs text-i3">
                {formData.title.length < 5 ? 'Be specific (5+ chars)' : 'Looks good'}
              </p>
              <p className="font-body text-xs font-medium text-a60">{formData.title.length}/60</p>
            </div>
          </div>
        </section>

        {/* Section 2: Skills — same picker pattern as Offer your skill */}
        <section className={sectionCard}>
          <div className={sectionPad}>
            <div>
              <p className="font-brand text-sm font-bold text-i0">Which skills should they have?</p>
              <p className="mt-0.5 font-body text-xs text-i2">
                Tap the trades that fit this hire — up to {MAX_JOB_SKILLS}. Don&apos;t see yours?
                Type it in.
              </p>
            </div>

            {formData.skillsRequired.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {formData.skillsRequired.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => removeSkill(skill)}
                    className={cn(chipBase, 'border-a50 bg-a20 text-a60')}
                  >
                    {skill}
                    <X className="ml-1 inline h-3 w-3 opacity-90" />
                  </button>
                ))}
              </div>
            )}

            {formData.skillsRequired.length < MAX_JOB_SKILLS && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 rounded-xl border border-line bg-bg px-3 py-2 transition-colors focus-within:border-a50 focus-within:ring-2 focus-within:ring-a50/20">
                  <Search className="h-4 w-4 shrink-0 text-i3" />
                  <input
                    type="text"
                    value={skillSearchQuery}
                    onChange={(e) => setSkillSearchQuery(e.target.value)}
                    onKeyDown={handleSkillKeyDown}
                    placeholder="Search or type a skill..."
                    className="min-h-[44px] flex-1 bg-transparent font-body text-base text-i0 placeholder:text-i3 focus:outline-none"
                    aria-expanded={Boolean(skillSearchQuery.trim())}
                    aria-controls="job-skill-suggestions"
                  />
                  {skillSearchQuery && searchSuggestions.length === 0 && (
                    <button
                      type="button"
                      onClick={addCustomSkill}
                      className="flex min-h-11 min-w-11 items-center justify-center gap-0.5 rounded-xl bg-a50 px-3 py-2 text-xs font-bold text-wh transition-colors hover:bg-a60"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  )}
                  {skillSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setSkillSearchQuery('')}
                      className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-line"
                      aria-label="Clear skill search"
                    >
                      <X className="h-4 w-4 text-i3" />
                    </button>
                  )}
                </div>

                {/* In-flow list — absolute + overflow-hidden parents was clipping this */}
                {skillSearchQuery.trim().length > 0 && (
                  <div
                    id="job-skill-suggestions"
                    role="listbox"
                    className="max-h-48 overflow-y-auto rounded-xl border border-d10 bg-bg shadow-md"
                  >
                    {searchSuggestions.length > 0 ? (
                      searchSuggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          role="option"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            addSkill(s);
                          }}
                          className="w-full border-b border-line px-3 py-2.5 text-left font-body text-sm text-i1 last:border-0 hover:bg-d5"
                        >
                          {s}
                        </button>
                      ))
                    ) : (
                      <p className="px-3 py-2.5 font-body text-xs text-i3">No catalog match — add it below.</p>
                    )}
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        addCustomSkill();
                      }}
                      className="flex w-full items-center gap-1.5 border-t border-a20 bg-wh px-3 py-2.5 text-left font-body text-sm font-medium text-a60 hover:bg-a10"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add &quot;{skillSearchQuery.slice(0, 28)}
                      {skillSearchQuery.length > 28 ? '...' : ''}&quot;
                    </button>
                  </div>
                )}

                {!selectedCategory && !skillSearchQuery && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-i3">
                        {showAllSkills ? 'All trades' : 'Popular trades'}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(showAllSkills ? QUICK_SKILL_CHIPS : POPULAR_SKILL_CHIPS).map((skill) => {
                          const isSelected = formData.skillsRequired.includes(skill);
                          return (
                            <button
                              key={skill}
                              type="button"
                              onClick={() => (isSelected ? removeSkill(skill) : addSkill(skill))}
                              aria-pressed={isSelected}
                              className={cn(
                                chipBase,
                                isSelected
                                  ? 'border-a50 bg-a20 text-a60'
                                  : 'border-a20 bg-a10/80 text-a60 hover:border-a40 hover:bg-a20',
                              )}
                            >
                              {isSelected && <Check className="-mt-0.5 mr-1 inline h-3 w-3" />}
                              {skill}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setShowAllSkills((v) => !v)}
                          className={cn(
                            chipBase,
                            'border-a20 bg-wh font-bold text-a60 hover:border-a40 hover:bg-a10',
                          )}
                        >
                          {showAllSkills
                            ? 'Show less'
                            : `+${QUICK_SKILL_CHIPS.length - POPULAR_SKILL_CHIPS.length} more`}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-i3">
                        Or browse by category
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {categories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setSelectedCategory(cat)}
                            className={cn(
                              chipBase,
                              'inline-flex items-center gap-1 border-a20 bg-wh text-a60 hover:border-a40 hover:bg-a10',
                            )}
                          >
                            <Search className="h-3 w-3" />
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {selectedCategory && !skillSearchQuery && (
                  <div className="space-y-2 rounded-xl border border-a20 bg-a10/40 p-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-i2">{selectedCategory}</p>
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(null)}
                        className="inline-flex min-h-11 items-center gap-1 px-1 text-xs font-semibold text-a60"
                      >
                        <ArrowLeft className="h-3 w-3" /> Back
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {categorySkills.map((skill) => {
                        const isSelected = formData.skillsRequired.includes(skill);
                        return (
                          <button
                            key={skill}
                            type="button"
                            onClick={() => (isSelected ? removeSkill(skill) : addSkill(skill))}
                            aria-pressed={isSelected}
                            className={cn(
                              chipBase,
                              isSelected
                                ? 'border-a50 bg-a20 text-a60'
                                : 'border-line bg-wh text-i1 hover:border-a40',
                            )}
                          >
                            {isSelected && <Check className="-mt-0.5 mr-1 inline h-3 w-3" />}
                            {skill}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Section 3: Location */}
        <section className={sectionCard}>
          <div className={sectionPad}>
            <div>
              <p className="font-brand text-sm font-bold text-i0">Where should they go?</p>
              <p className="mt-0.5 font-body text-xs text-i2">
                Barangay or area is enough — exact street stays private until you hire.
              </p>
            </div>
            {/* GPS Button + Address Input */}
            <div className="relative flex gap-2">
              <button
                type="button"
                onClick={handleGPSLocation}
                disabled={gpsLoading}
                aria-label={gpsLoading ? 'Getting GPS location' : 'Use current GPS location'}
                className="flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center gap-2 rounded-xl border-2 border-a40 bg-a10 px-3 py-3 text-sm font-bold text-a60 transition-colors hover:bg-a20 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-d60"
              >
                {gpsLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                ) : (
                  <Locate className="h-5 w-5" aria-hidden />
                )}
                <span className="sr-only sm:not-sr-only sm:inline">GPS</span>
              </button>
              <div className="relative flex-1">
                <input
                  type="search"
                  autoComplete="off"
                  enterKeyHint="search"
                  value={formData.location.address}
                  onChange={(e) => {
                    setLocationValidated(false);
                    setFormData((prev) => ({
                      ...prev,
                      location: { ...prev.location, address: e.target.value },
                    }));
                  }}
                  placeholder="e.g. Brgy. Lahug, Cebu City"
                  className="min-h-[48px] w-full rounded-xl border border-line bg-bg px-4 py-3 font-body text-base text-i0 placeholder:text-i3 focus:border-a50 focus:outline-none focus:ring-2 focus:ring-a50/20"
                />
              </div>
            </div>

            {/* Location Suggestions */}
            {locSuggestions.length > 0 && (
              <div className="border border-line rounded-xl divide-y divide-line max-h-40 overflow-y-auto">
                {locSuggestions.map((hit) => (
                  <button
                    key={`${hit.lat}-${hit.lng}`}
                    onClick={() => pickLocation(hit)}
                    className="w-full text-left px-4 py-3 text-base text-i0 hover:bg-d5 transition-colors min-h-[44px]"
                  >
                    {hit.displayName}
                  </button>
                ))}
              </div>
            )}

            {/* Map Preview (when validated) */}
            {locationValidated && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="rounded-xl overflow-hidden border border-line"
              >
                <LocationMapPreview
                  height={150}
                  lat={formData.location.lat}
                  lng={formData.location.lng}
                  onPositionChange={(lat, lng) => {
                    setFormData((prev) => ({
                      ...prev,
                      location: { ...prev.location, lat, lng },
                    }));
                  }}
                />
              </motion.div>
            )}

            <p className="font-body text-xs text-i3">
              {locationValidated ? (
                <span className="font-medium text-pos">{formData.location.city}</span>
              ) : (
                'Select from suggestions or use GPS'
              )}
            </p>
          </div>
        </section>

        {/* Section 4: Budget */}
        <section className={sectionCard}>
          <div className={sectionPad}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-brand text-sm font-bold text-i0">What&apos;s your budget?</p>
                <p className="mt-0.5 font-body text-xs text-i2">
                  Workers can still negotiate with you in chat.
                </p>
              </div>
              {budgetHint && (
                <span className="shrink-0 font-body text-xs font-medium text-g60">
                  {budgetHint.split('typically')[0]}
                </span>
              )}
            </div>
            <div className="space-y-4">
            {/* Budget Type Toggle */}
            <ToggleGroup.Root
              type="single"
              value={formData.budgetType}
              onValueChange={(v) =>
                v &&
                setFormData((prev) => ({
                  ...prev,
                  budgetType: v as 'fixed' | 'hourly' | 'daily' | 'negotiable',
                  ...(v === 'negotiable' ? { budgetMin: 0, budgetMax: 0 } : {}),
                }))
              }
              className="flex flex-wrap gap-1 rounded-xl bg-bg p-1"
            >
              {(['negotiable', 'fixed', 'hourly', 'daily'] as const).map((type) => (
                <ToggleGroup.Item
                  key={type}
                  value={type}
                  className={cn(
                    'flex-1 min-w-[30%] py-3 px-3 rounded-lg font-body font-semibold text-sm transition-all min-h-[44px]',
                    formData.budgetType === type
                      ? 'bg-g50 text-wh shadow-md'
                      : 'text-i2 hover:bg-g10',
                  )}
                >
                  {type === 'negotiable' && 'Negotiable'}
                  {type === 'fixed' && 'Fixed'}
                  {type === 'hourly' && 'Per Hour'}
                  {type === 'daily' && 'Per Day'}
                </ToggleGroup.Item>
              ))}
            </ToggleGroup.Root>

            {/* Budget Input */}
            {formData.budgetType === 'negotiable' ? (
              <p className="rounded-xl bg-d5 px-3 py-3 font-body text-sm text-d60">
                Budget is open — you and the worker will agree on the amount in chat.
              </p>
            ) : (
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold text-i2">₱</span>
              <input
                type="number"
                min="0"
                max="50000"
                step="50"
                value={formData.budgetMin || ''}
                onChange={(e) => {
                  const val = Math.max(0, parseInt(e.target.value) || 0);
                  setFormData((prev) => ({
                    ...prev,
                    budgetMin: val,
                    budgetMax: formData.budgetType === 'fixed' ? val : prev.budgetMax,
                  }));
                }}
                placeholder="0"
                className="flex-1 border-0 border-b-2 border-g30 bg-transparent text-center font-brand text-3xl font-extrabold text-g60 focus:border-g50 focus:outline-none"
              />
              {formData.budgetType !== 'fixed' && (
                <>
                  <span className="text-i3 font-medium">to</span>
                  <input
                    type="number"
                    min="0"
                    max="50000"
                    step="50"
                    value={formData.budgetMax || ''}
                    onChange={(e) => {
                      const val = Math.max(0, parseInt(e.target.value) || 0);
                      setFormData((prev) => ({ ...prev, budgetMax: val }));
                    }}
                    placeholder="0"
                    className="flex-1 border-0 border-b-2 border-g30 bg-transparent text-center font-brand text-3xl font-extrabold text-g60 focus:border-g50 focus:outline-none"
                  />
                </>
              )}
            </div>
            )}

            {/* Budget Suggestion */}
            {formData.skillsRequired.length > 0 &&
              formData.budgetType !== 'negotiable' &&
              formData.budgetMin === 0 && (
              <button
                onClick={() => {
                  setFormData((prev) => ({
                    ...prev,
                    budgetMin: budgetSuggestion.avg,
                    budgetMax: budgetSuggestion.avg,
                  }));
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-g30 bg-g10 px-4 py-3 text-base font-medium text-g60 transition-colors hover:bg-g30/30"
              >
                <Sparkles className="w-5 h-5" />
                Use suggested: ₱{budgetSuggestion.avg.toLocaleString()}
              </button>
            )}
            </div>
          </div>
        </section>

        {/* Optional Details (Full Mode or Accordion) */}
        {mode === 'full' && (
          <Accordion.Root
            type="multiple"
            value={accordionValue}
            onValueChange={setAccordionValue}
            className="space-y-2"
          >
            {/* Description */}
            <Accordion.Item
              value="description"
              className={sectionCard}
            >
              <Accordion.Header>
                <Accordion.Trigger className="w-full px-5 py-4 flex items-center justify-between hover:bg-d5 transition-colors group min-h-[44px]">
                  <span className="font-body text-base font-bold text-i0 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-d60" />
                    Add more details
                    <span className="text-i3 font-normal">(optional)</span>
                  </span>
                  <ChevronDown className="w-5 h-5 text-i3 transition-transform group-data-[state=open]:rotate-180" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="border-t border-line">
                <div className="p-5 space-y-4">
                  <div className="flex gap-2">
                    <textarea
                      value={formData.description}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          description: e.target.value.slice(0, DESCRIPTION_MAX_LEN),
                        }))
                      }
                      placeholder="Describe the scope, materials, access instructions..."
                      rows={4}
                      className="flex-1 px-4 py-3 bg-bg rounded-xl border border-line focus:border-a50 focus:outline-none focus:ring-2 focus:ring-a50/20 text-base text-i0 placeholder:text-i3 resize-none"
                    />
                    <MicDictationButton
                      className="shrink-0"
                      onTranscript={(t) =>
                        setFormData((prev) => ({
                          ...prev,
                          description: `${prev.description} ${t}`
                            .trim()
                            .slice(0, DESCRIPTION_MAX_LEN),
                        }))
                      }
                    />
                  </div>
                  <p className="text-sm text-i3 text-right">
                    {formData.description.length} / {DESCRIPTION_MAX_LEN}
                  </p>
                </div>
              </Accordion.Content>
            </Accordion.Item>

            {/* Timeline */}
            <Accordion.Item
              value="timeline"
              className={sectionCard}
            >
              <Accordion.Header>
                <Accordion.Trigger className="w-full px-5 py-4 flex items-center justify-between hover:bg-d5 transition-colors group min-h-[44px]">
                  <span className="font-body text-base font-bold text-i0 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-d60" />
                    When do you need this?
                    <span className="text-i3 font-normal">(optional)</span>
                  </span>
                  <ChevronDown className="w-5 h-5 text-i3 transition-transform group-data-[state=open]:rotate-180" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="border-t border-line">
                <div className="p-5 space-y-4">
                  {/* Quick Presets */}
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { label: 'ASAP', days: 0 },
                      { label: '+1 wk', days: 7 },
                      { label: '+2 wk', days: 14 },
                      { label: 'Later', days: 30 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        onClick={() => {
                          const date = new Date();
                          date.setDate(date.getDate() + preset.days);
                          setFormData((prev) => ({
                            ...prev,
                            startDate: date.toISOString().split('T')[0],
                          }));
                        }}
                        className={cn(
                          'py-3 px-2 rounded-lg text-sm font-semibold border transition-all min-h-[44px]',
                          formData.startDate ===
                            new Date(Date.now() + preset.days * 86400000)
                              .toISOString()
                              .split('T')[0]
                            ? 'bg-a20 text-a60 border-a50'
                            : 'bg-wh text-i1 border-line hover:border-a40',
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <input
                    type="date"
                    value={formData.startDate || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, startDate: e.target.value }))
                    }
                    className="min-h-[44px] w-full rounded-xl border border-line bg-bg px-4 py-3 text-base text-i0 focus:border-a50 focus:outline-none focus:ring-2 focus:ring-a50/20"
                  />

                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-i3" />
                    <input
                      type="text"
                      value={formData.duration || ''}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, duration: e.target.value }))
                      }
                      placeholder="Expected duration (e.g., 4 hours, 2 days)"
                      className="min-h-[44px] flex-1 rounded-xl border border-line bg-bg px-4 py-3 text-base text-i0 placeholder:text-i3 focus:border-a50 focus:outline-none focus:ring-2 focus:ring-a50/20"
                    />
                  </div>
                </div>
              </Accordion.Content>
            </Accordion.Item>
          </Accordion.Root>
        )}

        {mode === 'quick' && (
          <button
            type="button"
            onClick={() => setMode('full')}
            className="min-h-[44px] w-full py-2 text-center font-body text-sm font-medium text-a60 hover:underline"
          >
            + Add description, timeline & more details
          </button>
        )}
      </main>

      {/* Footer — lifts above soft keyboard; compact while typing */}
      <footer
        ref={footerRef}
        className="fixed left-0 right-0 z-20 border-t border-a20 bg-wh px-3.5 pt-3 shadow-nav"
        style={{
          bottom: keyboardInset,
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
        }}
      >
        {isValid && keyboardInset === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-2 rounded-lg border border-line bg-wh px-2.5 py-1.5 text-center"
          >
            <p className="font-body text-xs leading-snug text-i2">
              Hiring for <span className="font-bold text-a60">{formData.skillsRequired[0]}</span> in{' '}
              <span className="font-bold text-a60">{formData.location.city}</span> ·{' '}
              <span className="font-bold text-g60">
                {formData.budgetType === 'negotiable'
                  ? 'Negotiable'
                  : `₱${formData.budgetMin.toLocaleString()}`}
              </span>
            </p>
          </motion.div>
        )}

        {!isValid && keyboardInset === 0 && (
          <div
            role="status"
            aria-live="polite"
            className="mb-2 flex flex-wrap justify-center gap-x-3 gap-y-1"
          >
            {formData.title.length < 5 && (
              <span className="font-body text-xs font-medium text-neg">Title needed</span>
            )}
            {formData.skillsRequired.length === 0 && (
              <span className="font-body text-xs font-medium text-neg">Add a skill</span>
            )}
            {!locationValidated && (
              <span className="font-body text-xs font-medium text-neg">Select location</span>
            )}
            {formData.budgetType !== 'negotiable' && formData.budgetMin === 0 && (
              <span className="font-body text-xs font-medium text-neg">Set budget</span>
            )}
          </div>
        )}

        <Button
          onClick={handleSubmit}
          disabled={!isValid || submitting}
          variant="primary"
          size="lg"
          fullWidth
          loading={submitting}
        >
          {submitting
            ? isEditMode
              ? 'Updating...'
              : formData.broadcastEmergency
                ? 'Broadcasting...'
                : 'Posting...'
            : isEditMode
              ? 'Update hire request'
              : formData.broadcastEmergency
                ? 'Broadcast Emergency Job'
                : 'Post hire request to the community'}
        </Button>
        {!isEditMode && onRecommendSomeone && keyboardInset === 0 ? (
          <button
            type="button"
            onClick={onRecommendSomeone}
            className="mt-2 flex min-h-11 w-full items-center justify-center font-body text-sm font-semibold text-a60 transition-colors hover:text-a60/80 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
          >
            Or recommend someone you trust
          </button>
        ) : null}
      </footer>
    </div>
  );
};

export default PostJobScreen;
