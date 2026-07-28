/**
 * SkillOfferingWizardScreen V2 — Community-valued service offering form
 *
 * Quick vs Full Details. Full mode unlocks sections progressively.
 * Default rate is negotiable (buyer/seller can haggle).
 */

import * as Accordion from '@radix-ui/react-accordion';
import * as Tabs from '@radix-ui/react-tabs';
import * as ToggleGroup from '@radix-ui/react-toggle-group';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  Crosshair,
  DollarSign,
  Lightbulb,
  Loader2,
  MapPin,
  Plus,
  Search,
  Sparkles,
  X,
  Zap,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  getSkillSuggestions,
  SKILLS_DATABASE,
  type SkillCategory,
} from '../../constants/skillsCatalog';
import type { NominatimHit } from '../../lib/nominatimGeocode';
import { reverseGeocodePhilippines, searchPhilippinesPlaces } from '../../lib/nominatimGeocode';
import { getCurrentLocation } from '../../lib/jobPostingHelpers';
import { scrollFieldIntoView, useKeyboardInset } from '../../hooks/useKeyboardInset';
import { cn } from '../../lib/utils';
import {
  Button,
  MicDictationButton,
  useErrorToast,
  useSuccessToast,
} from '../ui';
import { LogoBadge } from '../ui/Logo';
import type { SkillOfferingDraft } from '../../lib/skillOfferingAPI';
import type { SkillOffering } from '../../types/matching';

const DESCRIPTION_MAX_LEN = 2000;
const MAX_SKILLS = 10;

/** Compact blue-collar skill chips shown by default (diverse, community-useful). */
// The 10 most-tapped trades — shown first so the picker isn't a wall of chips.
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

// Full quick-pick list covering trades, home, personal care, and services —
// deliberately broad so any blue-collar worker sees themselves here.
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

interface SkillOfferingWizardScreenV2Props {
  onBack: () => void;
  onSubmit: (data: SkillOfferingDraft) => Promise<void>;
  initialOffering?: SkillOffering | null;
  onPublished?: () => void;
}

export interface ServiceFormData {
  title: string;
  skills: string[];
  description: string;
  rateType: 'hourly' | 'fixed' | 'daily' | 'negotiable';
  rateMin: number;
  rateMax: number;
  serviceAreas: string[];
  // Optional fields (Full Mode)
  experienceLevel?: 'beginner' | 'intermediate' | 'expert';
  completedJobs?: number;
  whatsIncluded?: string;
  availability?: {
    days: string[];
    hours: string;
  };
  portfolioPhotos?: string[];
  emergencyService?: boolean;
  scopeLimitations?: string;
}

export const SkillOfferingWizardScreenV2: React.FC<SkillOfferingWizardScreenV2Props> = ({
  onBack,
  onSubmit,
  initialOffering = null,
  onPublished,
}) => {
  const { user } = useAuth();
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  // Form mode
  const [mode, setMode] = useState<'quick' | 'full'>('quick');

  // Form state
  const [formData, setFormData] = useState<ServiceFormData>({
    title: '',
    skills: [],
    description: '',
    rateType: 'negotiable',
    rateMin: 0,
    rateMax: 0,
    serviceAreas: [],
    // Optional
    experienceLevel: undefined,
    completedJobs: undefined,
    whatsIncluded: '',
    availability: undefined,
    portfolioPhotos: [],
    emergencyService: false,
    scopeLimitations: '',
  });

  // Full Details: which core section is currently open. Single-open accordion —
  // only the field you're working on is expanded; nothing auto-jumps and every
  // section is freely reachable at any time.
  const [fullOpen, setFullOpen] = useState<string>('title');
  const [showAllSkills, setShowAllSkills] = useState(false);

  // Fixed footer height is variable (Quick Summary card + wrapped validation
  // hints appear/disappear as the form fills in), so the scroll container's
  // bottom padding must track it — a static value would clip content behind
  // the footer whenever it grows taller than expected.
  const footerRef = useRef<HTMLDivElement>(null);
  const [footerHeight, setFooterHeight] = useState(160);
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

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [skillSearchQuery, setSkillSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<SkillCategory | null>(null);
  const [locationQuery, setLocationQuery] = useState('');
  const [locationHits, setLocationHits] = useState<NominatimHit[]>([]);
  const [locationSearching, setLocationSearching] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);

  // Skill suggestions
  const skillSuggestions = useMemo(() => {
    return getSkillSuggestions(skillSearchQuery).slice(0, 8);
  }, [skillSearchQuery]);

  const categories = useMemo(() => Object.keys(SKILLS_DATABASE) as SkillCategory[], []);
  const categorySkills = useMemo(() => {
    if (!selectedCategory) return [];
    return SKILLS_DATABASE[selectedCategory] || [];
  }, [selectedCategory]);

  // Initialize form from existing offering
  useEffect(() => {
    if (!initialOffering) return;
    setFormData({
      title: initialOffering.title || '',
      skills: initialOffering.skills || [],
      description: initialOffering.description || '',
      rateType: initialOffering.isNegotiable
        ? 'negotiable'
        : initialOffering.rateType || 'negotiable',
      rateMin: initialOffering.rateMin || 0,
      rateMax: initialOffering.rateMax || 0,
      serviceAreas: initialOffering.serviceArea
        ? initialOffering.serviceArea
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      experienceLevel: undefined,
      completedJobs: undefined,
      whatsIncluded: '',
      availability: undefined,
      portfolioPhotos: [],
      emergencyService: false,
      scopeLimitations: '',
    });
  }, [initialOffering]);

  // Location search
  useEffect(() => {
    if (locationQuery.length < 3) {
      setLocationHits([]);
      return;
    }
    setLocationSearching(true);
    const timer = setTimeout(() => {
      searchPhilippinesPlaces(locationQuery)
        .then(setLocationHits)
        .catch(console.error)
        .finally(() => setLocationSearching(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [locationQuery]);

  // Handlers
  const addSkill = (skill: string) => {
    const trimmedSkill = skill.trim();
    if (!trimmedSkill) return;
    if (formData.skills.includes(trimmedSkill)) return;
    if (formData.skills.length >= MAX_SKILLS) {
      errorToast('Maximum skills reached', `You can select up to ${MAX_SKILLS} skills.`);
      return;
    }
    setFormData((prev) => ({ ...prev, skills: [...prev.skills, trimmedSkill] }));
    setSkillSearchQuery('');
    setSelectedCategory(null);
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
      if (skillSuggestions.length > 0) {
        addSkill(skillSuggestions[0]);
      } else {
        addCustomSkill();
      }
    }
  };

  const removeSkill = (skill: string) => {
    setFormData((prev) => ({ ...prev, skills: prev.skills.filter((s) => s !== skill) }));
  };

  const selectLocation = (hit: NominatimHit) => {
    const city = hit.city || 'Unknown';
    if (!formData.serviceAreas.includes(city)) {
      setFormData((prev) => ({ ...prev, serviceAreas: [...prev.serviceAreas, city] }));
    }
    setLocationQuery('');
    setLocationHits([]);
    setShowLocationDropdown(false);
  };

  const detectCurrentLocation = async () => {
    setDetectingLocation(true);
    try {
      const coords = await getCurrentLocation();
      if (!coords) {
        errorToast('Location unavailable', 'Could not detect your location. Please enable location services.');
        return;
      }
      const displayName = await reverseGeocodePhilippines(coords.lat, coords.lng);
      // Extract city name from display name
      const cityMatch = displayName.match(/^([^,]+)/);
      const city = cityMatch ? cityMatch[1].trim() : displayName;
      
      if (!formData.serviceAreas.includes(city)) {
        setFormData((prev) => ({ ...prev, serviceAreas: [...prev.serviceAreas, city] }));
        successToast('Location added', `Added ${city} to your service areas.`);
      } else {
        errorToast('Already added', `${city} is already in your service areas.`);
      }
    } catch (error) {
      console.error('Error detecting location:', error);
      errorToast('Location error', 'Failed to detect your location.');
    } finally {
      setDetectingLocation(false);
    }
  };

  const removeLocation = (city: string) => {
    setFormData((prev) => ({ ...prev, serviceAreas: prev.serviceAreas.filter((c) => c !== city) }));
  };

  // Validation — negotiable means buyer & seller can haggle (no fixed min required)
  const sectionDone = useMemo(
    () => ({
      title: formData.title.trim().length >= 5,
      skills: formData.skills.length > 0,
      story: formData.description.trim().length >= 20,
      rate: formData.rateType === 'negotiable' || formData.rateMin > 0,
      area: formData.serviceAreas.length > 0,
    }),
    [formData],
  );

  const isValid = useMemo(
    () =>
      sectionDone.title &&
      sectionDone.skills &&
      sectionDone.story &&
      sectionDone.rate &&
      sectionDone.area,
    [sectionDone],
  );


  // Submit
  const handleSubmit = async () => {
    if (!isValid) {
      errorToast('Incomplete form', 'Please fill in all required fields.');
      return;
    }
    if (!user) {
      errorToast('Not authenticated', 'Please sign in to continue.');
      return;
    }

    setSubmitting(true);
    try {
      const draft: SkillOfferingDraft = {
        title: formData.title.trim(),
        skills: formData.skills,
        description: formData.description.trim(),
        rateType: formData.rateType,
        rateMin: formData.rateMin,
        rateMax: formData.rateMax || formData.rateMin,
        serviceArea: formData.serviceAreas.join(', ') || undefined,
        isNegotiable: formData.rateType === 'negotiable',
      };

      await onSubmit(draft);
      onPublished?.();
      successToast(
        initialOffering ? 'Service updated' : 'Service posted!',
        initialOffering
          ? 'Your service offering has been updated.'
          : 'Clients can now find and inquire about your service.',
      );
      onBack();
    } catch (e) {
      console.error(e);
      errorToast('Failed to save', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const sectionCard = 'rounded-[28px] border border-d10 bg-wh premium-shadow';
  const sectionPad = 'px-3.5 py-3 space-y-2.5';
  const inputCls =
    'w-full px-3 py-2.5 text-base font-body text-i0 bg-bg border border-line rounded-xl focus:border-d60 focus:outline-none placeholder:text-i3 transition-colors min-h-[44px]';
  const chipBase =
    'min-h-[44px] rounded-xl border px-2.5 py-1 text-xs font-semibold transition-colors';

  const titleSection = (
    <div className={cn(mode === 'quick' ? sectionCard : '', mode === 'quick' ? sectionPad : 'px-3.5 pb-3 space-y-2.5')}>
      {mode === 'quick' && (
        <div>
          <p className="text-sm font-brand font-bold text-i0">What do you do?</p>
          <p className="text-xs text-i2 font-body mt-0.5">
            One clear line about your work — a plumber, a cleaner, a driver, a beautician. Say it
            the way a neighbor would.
          </p>
        </div>
      )}
      <input
        type="text"
        value={formData.title}
        onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value.slice(0, 120) }))}
        placeholder='e.g. "Reliable home electrician for condo & house repairs"'
        className={inputCls}
      />
      <div className="flex justify-between items-center">
        <p className="text-xs text-i3">{formData.title.length}/120</p>
        {sectionDone.title && (
          <p className="text-xs text-pos font-medium flex items-center gap-1">
            <Check className="w-3.5 h-3.5" /> Great start
          </p>
        )}
      </div>
    </div>
  );

  const skillsSection = (
    <div className={cn(mode === 'quick' ? sectionCard : '', mode === 'quick' ? sectionPad : 'px-3.5 pb-3 space-y-2.5')}>
      {mode === 'quick' && (
        <div>
          <p className="text-sm font-brand font-bold text-i0">What can you do?</p>
          <p className="text-xs text-i2 font-body mt-0.5">
            Tap the trades that fit you — up to {MAX_SKILLS}. Don&apos;t see yours? Type it in.
          </p>
        </div>
      )}

      {formData.skills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {formData.skills.map((skill) => (
            <button
              key={skill}
              type="button"
              onClick={() => removeSkill(skill)}
              className={cn(chipBase, 'bg-d60 text-wh border-d60')}
            >
              {skill}
              <X className="w-3 h-3 inline ml-1 opacity-90" />
            </button>
          ))}
        </div>
      )}

      {formData.skills.length < MAX_SKILLS && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 px-3 py-2 bg-bg border border-line rounded-xl focus-within:border-d60 focus-within:ring-2 focus-within:ring-d60/20 transition-colors">
            <Search className="w-4 h-4 text-i3 shrink-0" />
            <input
              type="text"
              value={skillSearchQuery}
              onChange={(e) => setSkillSearchQuery(e.target.value)}
              onKeyDown={handleSkillKeyDown}
              placeholder="Search or type your own skill..."
              className="min-h-[44px] flex-1 bg-transparent font-body text-base text-i0 placeholder:text-i3 focus:outline-none"
              aria-expanded={Boolean(skillSearchQuery.trim())}
              aria-controls="offer-skill-suggestions"
            />
            {skillSearchQuery && skillSuggestions.length === 0 && (
              <button
                type="button"
                onClick={addCustomSkill}
                className="flex min-h-11 min-w-11 items-center justify-center gap-0.5 rounded-xl bg-d60 px-3 py-2 text-xs font-bold text-wh transition-colors hover:bg-d70"
              >
                <Plus className="w-3.5 h-3.5" />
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
                <X className="w-4 h-4 text-i3" />
              </button>
            )}
          </div>

          {skillSearchQuery.trim().length > 0 && (
            <div
              id="offer-skill-suggestions"
              role="listbox"
              className="max-h-48 overflow-y-auto rounded-xl border border-d10 bg-bg shadow-md"
            >
              {skillSuggestions.length > 0 ? (
                skillSuggestions.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    role="option"
                    onClick={() => addSkill(skill)}
                    className="w-full px-3 py-2.5 text-left text-sm font-body text-i1 hover:bg-d5 border-b border-line last:border-0"
                  >
                    {skill}
                  </button>
                ))
              ) : (
                <p className="px-3 py-2.5 font-body text-xs text-i3">No catalog match — add it below.</p>
              )}
              <button
                type="button"
                onClick={addCustomSkill}
                className="w-full px-3 py-2.5 text-left text-sm font-body text-d60 hover:bg-d5 border-t border-d10 bg-wh flex items-center gap-1.5 font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                Add &quot;{skillSearchQuery.slice(0, 28)}
                {skillSearchQuery.length > 28 ? '...' : ''}&quot;
              </button>
            </div>
          )}

          {!selectedCategory && !skillSearchQuery && (
            <div className="space-y-3">
              {/* Popular first — the rest is one tap away, so no wall of chips */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-i3">
                  {showAllSkills ? 'All trades' : 'Popular trades'}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(showAllSkills ? QUICK_SKILL_CHIPS : POPULAR_SKILL_CHIPS).map((skill) => {
                    const isSelected = formData.skills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => (isSelected ? removeSkill(skill) : addSkill(skill))}
                        aria-pressed={isSelected}
                        className={cn(
                          chipBase,
                          isSelected
                            ? 'bg-d60 text-wh border-d60'
                            : 'bg-bg text-i1 border-line hover:border-d50 hover:bg-d5/40',
                        )}
                      >
                        {isSelected && <Check className="w-3 h-3 inline mr-1 -mt-0.5" />}
                        {skill}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setShowAllSkills((v) => !v)}
                    className={cn(chipBase, 'bg-wh text-d60 border-line font-bold')}
                  >
                    {showAllSkills ? 'Show less' : `+${QUICK_SKILL_CHIPS.length - POPULAR_SKILL_CHIPS.length} more`}
                  </button>
                </div>
              </div>

              {/* Category browse — tidy, consistent pills (no dashed mismatch) */}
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
                      className={cn(chipBase, 'bg-wh text-d70 border-d10 hover:border-d50 hover:bg-d5/40 inline-flex items-center gap-1')}
                    >
                      <Search className="w-3 h-3" />
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {selectedCategory && (
            <div className="p-2.5 bg-d5/40 rounded-xl border border-d10 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-i2">{selectedCategory}</p>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(null)}
                  className="inline-flex min-h-11 items-center gap-1 px-1 text-xs font-semibold text-d60"
                >
                  <ArrowLeft className="w-3 h-3" /> Back
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {categorySkills.map((skill) => {
                  const isSelected = formData.skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => (isSelected ? removeSkill(skill) : addSkill(skill))}
                      aria-pressed={isSelected}
                      className={cn(
                        chipBase,
                        isSelected
                          ? 'bg-d60 text-wh border-d60'
                          : 'bg-wh text-i1 border-line hover:border-d50',
                      )}
                    >
                      {isSelected && <Check className="w-3 h-3 inline mr-1 -mt-0.5" />}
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
  );

  const storySection = (
    <div className={cn(mode === 'quick' ? sectionCard : '', mode === 'quick' ? sectionPad : 'px-3.5 pb-3 space-y-2.5')}>
      {mode === 'quick' && (
        <div>
          <p className="text-sm font-brand font-bold text-i0">Why should someone hire you?</p>
          <p className="text-xs text-i2 font-body mt-0.5">
            Speak plainly — what you do well, how you help, and what people can expect.
          </p>
        </div>
      )}
      <div className="relative">
        <textarea
          value={formData.description}
          onChange={(e) =>
            setFormData((prev) => ({
              ...prev,
              description: e.target.value.slice(0, DESCRIPTION_MAX_LEN),
            }))
          }
          rows={4}
          placeholder="e.g. I've fixed aircons in homes around our barangay for years. I bring my own tools, explain the work clearly, and leave the place clean. Happy to discuss the job before we agree on a fair price."
          className={cn(inputCls, 'resize-none')}
        />
        <div className="flex items-center justify-between mt-1.5">
          <p className="text-xs text-i3">
            {formData.description.length}/{DESCRIPTION_MAX_LEN} · min 20
          </p>
          <MicDictationButton
            onTranscript={(text) =>
              setFormData((prev) => ({
                ...prev,
                description: `${prev.description.trim()}${prev.description.trim() ? ' ' : ''}${text}`.slice(
                  0,
                  DESCRIPTION_MAX_LEN,
                ),
              }))
            }
          />
        </div>
      </div>
    </div>
  );

  const rateSection = (
    <div className={cn(mode === 'quick' ? sectionCard : '', mode === 'quick' ? sectionPad : 'px-3.5 pb-3 space-y-2.5')}>
      {mode === 'quick' && (
        <div>
          <p className="text-sm font-brand font-bold text-i0">Your rate</p>
          <p className="text-xs text-i2 font-body mt-0.5">
            Default is negotiable — you and the client can agree on a fair price together.
          </p>
        </div>
      )}

      <ToggleGroup.Root
        type="single"
        value={formData.rateType}
        onValueChange={(value) => {
          if (value) setFormData((prev) => ({ ...prev, rateType: value as typeof prev.rateType }));
        }}
        className="grid grid-cols-2 gap-1.5"
      >
        {(
          [
            ['negotiable', 'Negotiable'],
            ['hourly', 'Per Hour'],
            ['daily', 'Per Day'],
            ['fixed', 'Fixed Rate'],
          ] as const
        ).map(([type, label]) => (
          <ToggleGroup.Item
            key={type}
            value={type}
            className={cn(
              'min-h-[44px] rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all',
              formData.rateType === type
                ? 'border-g50 bg-g50 text-wh shadow-sm'
                : 'border-line bg-wh text-i2 hover:bg-g10',
            )}
          >
            {label}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>

      {formData.rateType === 'negotiable' ? (
        <p className="rounded-xl border border-g30 bg-g10 px-3 py-2 text-xs text-i2">
          Clients can message you to discuss the scope and settle on a price that works for both of you.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-bold text-i2 mb-1">Min (₱)</label>
            <div className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-bg px-3 py-2 focus-within:border-g50">
              <span className="text-sm font-bold text-g60">₱</span>
              <input
                type="number"
                inputMode="numeric"
                value={formData.rateMin || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, rateMin: Number(e.target.value) }))}
                placeholder="500"
                className="flex-1 bg-transparent text-base font-brand font-bold text-i0 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-i2 mb-1">Max (₱)</label>
            <div className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-bg px-3 py-2 focus-within:border-g50">
              <span className="text-sm font-bold text-g60">₱</span>
              <input
                type="number"
                inputMode="numeric"
                value={formData.rateMax || ''}
                onChange={(e) => setFormData((prev) => ({ ...prev, rateMax: Number(e.target.value) }))}
                placeholder="1000"
                className="flex-1 bg-transparent text-base font-brand font-bold text-i0 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const areaSection = (
    <div className={cn(mode === 'quick' ? sectionCard : '', mode === 'quick' ? sectionPad : 'px-3.5 pb-3 space-y-2.5')}>
      {mode === 'quick' && (
        <div>
          <p className="text-sm font-brand font-bold text-i0">Where can you help?</p>
          <p className="text-xs text-i2 font-body mt-0.5">Add areas you can serve so nearby people can find you.</p>
        </div>
      )}

      {formData.serviceAreas.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {formData.serviceAreas.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => removeLocation(city)}
              className={cn(chipBase, 'bg-d60 text-wh border-d60')}
            >
              <MapPin className="w-3 h-3 inline mr-0.5" />
              {city}
              <X className="w-3 h-3 inline ml-1" />
            </button>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <div className="relative">
          <div className="flex items-center gap-2 px-3 py-2 bg-bg border border-line rounded-xl focus-within:border-d60">
            <Search className="w-4 h-4 text-i3 shrink-0" />
            <input
              type="text"
              value={locationQuery}
              onChange={(e) => {
                setLocationQuery(e.target.value);
                setShowLocationDropdown(true);
              }}
              onFocus={() => setShowLocationDropdown(true)}
              onBlur={() => setTimeout(() => setShowLocationDropdown(false), 200)}
              placeholder="Search cities or barangays..."
              className="min-h-[44px] flex-1 bg-transparent font-body text-base text-i0 placeholder:text-i3 focus:outline-none"
            />
            {locationSearching && <Loader2 className="w-4 h-4 text-i3 animate-spin" />}
          </div>

          {showLocationDropdown && locationHits.length > 0 && (
            <div className="absolute top-full left-0 right-0 z-30 mt-1 bg-wh border border-line rounded-xl shadow-xl overflow-hidden max-h-44 overflow-y-auto">
              {locationHits.map((hit) => {
                const city = hit.city || 'Unknown';
                return (
                  <button
                    key={hit.displayName}
                    type="button"
                    onClick={() => selectLocation(hit)}
                    className="w-full px-3 py-2.5 text-left text-sm font-body text-i1 hover:bg-d5 border-b border-line last:border-0"
                  >
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-d60" />
                      <span className="font-medium">{city}</span>
                    </div>
                    <p className="text-xs text-i3 mt-0.5 truncate">{hit.displayName}</p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={detectCurrentLocation}
          disabled={detectingLocation}
          aria-label={detectingLocation ? 'Detecting current location' : 'Use my current location'}
          className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-d10 bg-d5 px-3 py-2 text-xs font-bold text-d60 transition-colors hover:bg-d10 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-d60"
        >
          {detectingLocation ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Detecting...
            </>
          ) : (
            <>
              <Crosshair className="w-4 h-4" />
              Use my current location
            </>
          )}
        </button>
      </div>
    </div>
  );

  const fullSectionMeta: Record<
    'title' | 'skills' | 'story' | 'rate' | 'area',
    { label: string; hint: string; icon: React.ReactNode; done: boolean }
  > = {
    title: {
      label: 'What do you do?',
      hint: 'One clear line about your work',
      icon: <Sparkles className="w-4 h-4 text-d60" />,
      done: sectionDone.title,
    },
    skills: {
      label: 'What can you do?',
      hint: 'Tap the trades that fit you',
      icon: <Zap className="w-4 h-4 text-d60" />,
      done: sectionDone.skills,
    },
    story: {
      label: 'Why hire you?',
      hint: 'A short, honest pitch',
      icon: <Briefcase className="w-4 h-4 text-g50" />,
      done: sectionDone.story,
    },
    rate: {
      label: 'Your rate',
      hint: 'Negotiable by default — haggle freely',
      icon: <DollarSign className="w-4 h-4 text-g50" />,
      done: sectionDone.rate,
    },
    area: {
      label: 'Where you serve',
      hint: 'Areas you can travel to',
      icon: <MapPin className="w-4 h-4 text-d60" />,
      done: sectionDone.area,
    },
  };

  const renderFullCore = (key: keyof typeof fullSectionMeta, body: React.ReactNode) => {
    const meta = fullSectionMeta[key];
    return (
      <Accordion.Item value={key} className={sectionCard}>
        <Accordion.Trigger className="w-full px-3.5 py-2.5 flex items-center justify-between text-left transition-colors group min-h-[44px] hover:bg-bg/60 data-[state=open]:bg-bg/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors',
                meta.done ? 'bg-pos-bg border-pos/30' : 'bg-bg border-line',
              )}
            >
              {meta.done ? <Check className="w-4 h-4 text-pos" /> : meta.icon}
            </div>
            <div className="min-w-0">
              <span className="font-brand text-sm font-bold text-i0 truncate block">
                {meta.label}
              </span>
              <p className="text-[11px] text-i2 font-body truncate">{meta.hint}</p>
            </div>
          </div>
          <ChevronDown className="w-4 h-4 text-i3 shrink-0 transition-transform group-data-[state=open]:rotate-180" />
        </Accordion.Trigger>
        <Accordion.Content className="data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
          {body}
        </Accordion.Content>
      </Accordion.Item>
    );
  };

  return (
    <div data-presence="focused" data-tour="offer-skill-form" className="flex h-dvh flex-col overflow-hidden bg-bg font-body">
      <header className="sticky top-0 z-50 shrink-0 bg-d70 px-4 pb-3 pt-safe shadow-md">
        <div className="flex items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onBack}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-d90 transition-colors hover:bg-d60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:ring-offset-d70"
            aria-label="Go back"
          >
            <ArrowLeft className="w-4 h-4 text-wh" />
          </button>
          <LogoBadge size={28} variant="white" />
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-brand font-bold text-wh leading-tight">
              {initialOffering ? 'Update your service' : 'Sell Service'}
            </h1>
            <p className="text-xs text-wh/85 font-body leading-snug">
              {initialOffering
                ? 'Keep your offering clear and up to date'
                : "You're selling as a worker — let neighbors find and hire you."}
            </p>
          </div>
        </div>

        <Tabs.Root value={mode} onValueChange={(v) => setMode(v as 'quick' | 'full')} className="mt-3">
          <Tabs.List className="flex gap-1 rounded-xl bg-d90 p-0.5">
            <Tabs.Trigger
              value="quick"
              className={cn(
                'min-h-[44px] flex-1 rounded-xl px-3 py-2 font-body text-sm font-bold transition-all',
                mode === 'quick' ? 'bg-wh text-d60 shadow-sm' : 'text-wh/85 hover:bg-d60',
              )}
            >
              Quick
            </Tabs.Trigger>
            <Tabs.Trigger
              value="full"
              className={cn(
                'min-h-[44px] flex-1 rounded-xl px-3 py-2 font-body text-sm font-bold transition-all',
                mode === 'full' ? 'bg-wh text-d60 shadow-sm' : 'text-wh/85 hover:bg-d60',
              )}
            >
              Full Details
            </Tabs.Trigger>
          </Tabs.List>
        </Tabs.Root>
      </header>

      <main
        className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-3.5 py-3"
        style={{ paddingBottom: footerHeight + 16 }}
        onFocusCapture={(e) => scrollFieldIntoView(e.target)}
      >
        {mode === 'quick' ? (
          <>
            {titleSection}
            {skillsSection}
            {storySection}
            {rateSection}
            {areaSection}
            <button
              type="button"
              onClick={() => setMode('full')}
              className="min-h-[44px] w-full py-2 text-center text-sm font-medium text-d60 hover:underline"
            >
              + Add more details (experience, availability…)
            </button>
          </>
        ) : (
          <>
            <Accordion.Root
              type="single"
              collapsible
              value={fullOpen}
              onValueChange={setFullOpen}
              className="space-y-2"
            >
              {renderFullCore('title', titleSection)}
              {renderFullCore('skills', skillsSection)}
              {renderFullCore('story', storySection)}
              {renderFullCore('rate', rateSection)}
              {renderFullCore('area', areaSection)}
            </Accordion.Root>

            <Accordion.Root type="single" collapsible className="space-y-2 pt-1">
              <p className="text-xs font-bold text-i3 px-0.5 pt-1">Optional extras (recommended)</p>
                <Accordion.Item value="experience" className={sectionCard}>
                  <Accordion.Trigger className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-bg/50 transition-colors group min-h-[44px]">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-d60" />
                      <span className="font-brand text-sm font-bold text-i0">Experience</span>
                    </div>
                    <ChevronDown className="w-4 h-4 text-i3 transition-transform group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                  <Accordion.Content className="px-3.5 pb-3 space-y-2.5 data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['beginner', 'intermediate', 'expert'] as const).map((level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, experienceLevel: level }))}
                          className={cn(
                            'min-h-[44px] rounded-xl border px-2 py-2 text-xs font-medium transition-all',
                            formData.experienceLevel === level
                              ? 'bg-d60 text-wh border-d60'
                              : 'text-i2 hover:bg-d5 border-line',
                          )}
                        >
                          {level.charAt(0).toUpperCase() + level.slice(1)}
                        </button>
                      ))}
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-i2 mb-1">Completed jobs (optional)</label>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={formData.completedJobs || ''}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, completedJobs: Number(e.target.value) }))
                        }
                        placeholder="e.g. 50"
                        className={inputCls}
                      />
                    </div>
                  </Accordion.Content>
                </Accordion.Item>

                <Accordion.Item value="included" className={sectionCard}>
                  <Accordion.Trigger className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-bg/50 transition-colors group min-h-[44px]">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-g50" />
                      <span className="font-brand text-sm font-bold text-i0">What&apos;s included</span>
                    </div>
                    <ChevronDown className="w-4 h-4 text-i3 transition-transform group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                  <Accordion.Content className="px-3.5 pb-3 space-y-2 data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                    <textarea
                      value={formData.whatsIncluded}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, whatsIncluded: e.target.value.slice(0, 500) }))
                      }
                      rows={2}
                      placeholder="Tools, materials, warranty, cleanup…"
                      className={cn(inputCls, 'resize-none')}
                    />
                  </Accordion.Content>
                </Accordion.Item>

                <Accordion.Item value="availability" className={sectionCard}>
                  <Accordion.Trigger className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-bg/50 transition-colors group min-h-[44px]">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-d60" />
                      <span className="font-brand text-sm font-bold text-i0">Availability</span>
                    </div>
                    <ChevronDown className="w-4 h-4 text-i3 transition-transform group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                  <Accordion.Content className="px-3.5 pb-3 space-y-2.5 data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                    <input
                      type="text"
                      value={formData.availability?.hours || ''}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          availability: { days: prev.availability?.days || [], hours: e.target.value },
                        }))
                      }
                      placeholder="e.g. 8am – 6pm"
                      className={inputCls}
                    />
                    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-a20 bg-a10/70 p-2.5">
                      <input
                        type="checkbox"
                        checked={formData.emergencyService}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, emergencyService: e.target.checked }))
                        }
                        className="h-4 w-4 rounded border-2 border-a40 text-a50"
                      />
                      <span className="text-sm font-body text-i0">
                        <span className="font-bold">Emergency jobs OK</span>
                        <span className="block text-xs text-i2">I can take urgent requests</span>
                      </span>
                    </label>
                  </Accordion.Content>
                </Accordion.Item>

                <Accordion.Item value="limitations" className={sectionCard}>
                  <Accordion.Trigger className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-bg/50 transition-colors group min-h-[44px]">
                    <div className="flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-neg" />
                      <span className="font-brand text-sm font-bold text-i0">What I don&apos;t do</span>
                    </div>
                    <ChevronDown className="w-4 h-4 text-i3 transition-transform group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                  <Accordion.Content className="px-3.5 pb-3 data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                    <textarea
                      value={formData.scopeLimitations}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          scopeLimitations: e.target.value.slice(0, 300),
                        }))
                      }
                      rows={2}
                      placeholder="e.g. No industrial units, no weekend jobs"
                      className={cn(inputCls, 'resize-none')}
                    />
                  </Accordion.Content>
                </Accordion.Item>
              </Accordion.Root>
          </>
        )}
      </main>

      <div
        ref={footerRef}
        className="fixed left-0 right-0 z-20 border-t border-d10 bg-wh px-3.5 pt-3 shadow-nav"
        style={{
          bottom: keyboardInset,
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
        }}
      >
        {formData.title && formData.skills.length > 0 && keyboardInset === 0 && (
          <div className="mb-2 px-2.5 py-1.5 bg-wh rounded-lg border border-line text-center">
            <p className="text-xs text-i2 font-body leading-snug">
              <span className="font-bold text-d60">{formData.title}</span>
              {formData.serviceAreas[0] ? (
                <>
                  {' '}
                  · <span className="font-bold text-d60">{formData.serviceAreas[0]}</span>
                </>
              ) : null}
              {formData.rateType === 'negotiable' ? (
                <>
                  {' '}
                  · <span className="font-bold text-g60">Negotiable</span>
                </>
              ) : formData.rateMin > 0 ? (
                <>
                  {' '}
                  · from <span className="font-bold text-g60">₱{formData.rateMin.toLocaleString()}</span>
                </>
              ) : null}
            </p>
          </div>
        )}

        {!isValid && keyboardInset === 0 && (
          <div
            role="status"
            aria-live="polite"
            className="mb-2 flex flex-wrap justify-center gap-x-3 gap-y-1"
          >
            {!sectionDone.title && (
              <span className="font-body text-xs font-medium text-neg">Name your service</span>
            )}
            {!sectionDone.skills && (
              <span className="font-body text-xs font-medium text-neg">Add a skill</span>
            )}
            {!sectionDone.story && (
              <span className="font-body text-xs font-medium text-neg">Share why hire you (20+ chars)</span>
            )}
            {!sectionDone.rate && (
              <span className="font-body text-xs font-medium text-neg">Set your rate</span>
            )}
            {!sectionDone.area && (
              <span className="font-body text-xs font-medium text-neg">Add a service area</span>
            )}
          </div>
        )}

        <Button
          onClick={handleSubmit}
          disabled={!isValid || submitting}
          variant="secondary"
          size="lg"
          fullWidth
          loading={submitting}
        >
          {submitting
            ? 'Posting...'
            : initialOffering
              ? 'Save changes'
              : 'Share my skill with the community'}
        </Button>
      </div>
    </div>
  );
};
