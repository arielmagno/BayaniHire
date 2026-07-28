/**
 * ProfileSetupWizard — 3-Step Onboarding (REVAMP 2026)
 *
 * Step 1: Photo + Full Name  (quick identity)
 * Step 2: Skills            (what you offer — expanded categories)
 * Step 3: Location          (location-aware: auto-suggest + GPS detect)
 *
 * Bio, rate, service areas → deferred to in-app profile editing nudges.
 * "Laktawan" skip link available at bottom to defer the entire setup.
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle,
  ChevronDown,
  Loader2,
  MapPin,
  Navigation,
  Plus,
  Search,
  User,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { reverseGeocodePhilippines, searchPhilippinePlaces } from '../../lib/phLocationSearch';
import { ALL_SKILLS } from '../../constants/skillsCatalog';
import { defaultAvailabilityCalendar, applyToggleToCalendar } from '../../lib/availabilityTodaySync';
import { uploadProfilePhoto } from '../../lib/userAPI';
import { LocationMapPreview } from '../ui/LocationMapPreview';
import type { AccountType, SkillRate, UserProfile } from '../../types/matching';
import { cn } from '../../lib/utils';
import { publishSharedSkillLabel } from '../../lib/sharedSkills';
import { LogoBadge } from '../ui/Logo';

interface ProfileSetupWizardProps {
  accountType: AccountType | 'both';
  userId: string;
  initialName?: string;
  initialEmail?: string;
  initialPhotoURL?: string;
  premiumTier?: string;
  subscriptionStatus?: string;
  onComplete: (profileData: Partial<UserProfile>) => Promise<void>;
  onDeferSetup?: () => Promise<void>;
  onBackToRoleSelection?: () => void;
}

type Step = 'identity' | 'skills' | 'location';
const STEPS: Step[] = ['identity', 'skills', 'location'];

const STEP_LABELS: Record<Step, string> = {
  identity: 'You',
  skills: 'Skills',
  location: 'Location',
};

// ─── Skill grid — categorised ─────────────────────────────────────────────────
const PRESET_SKILLS = ALL_SKILLS.slice(0, 60);
const FREE_SKILL_LIMIT = 3;

// ─── Component ────────────────────────────────────────────────────────────────
export const ProfileSetupWizard: React.FC<ProfileSetupWizardProps> = ({
  accountType,
  userId,
  initialName = '',
  initialEmail = '',
  initialPhotoURL,
  premiumTier = '',
  subscriptionStatus = '',
  onComplete,
  onDeferSetup,
  onBackToRoleSelection,
}) => {
  const [step, setStep] = useState<Step>('identity');
  const [loading, setLoading] = useState(false);
  const [deferLoading, setDeferLoading] = useState(false);

  // Step 1: Identity
  const [photoURL, setPhotoURL] = useState(initialPhotoURL || '');
  const [name, setName] = useState(initialName);
  const [professionalHeadline, setProfessionalHeadline] = useState('');
  const [contactEmail, setContactEmail] = useState(initialEmail);
  const [contactPhone, setContactPhone] = useState('');
  const [languages, setLanguages] = useState<string[]>(['Tagalog', 'English']);
  const [availableNow, setAvailableNow] = useState(true);

  const isClient = accountType === 'hiring-manager';
  const premiumTierNormalized = premiumTier.toLowerCase();
  const subscriptionStatusNormalized = subscriptionStatus.toLowerCase();
  const proAccount =
    premiumTierNormalized === 'pro' ||
    premiumTierNormalized === 'premier' ||
    subscriptionStatusNormalized === 'pro' ||
    subscriptionStatusNormalized === 'premium' ||
    subscriptionStatusNormalized === 'active';
  const skillLimit = proAccount ? 999 : FREE_SKILL_LIMIT;

  // Step 2: Skills
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [skillsWithRates, setSkillsWithRates] = useState<SkillRate[]>([]);
  const [expandedSkillRows, setExpandedSkillRows] = useState<string[]>([]);
  const [skillSearch, setSkillSearch] = useState('');
  const [skillDropdownOpen, setSkillDropdownOpen] = useState(false);
  const [projectDescription, setProjectDescription] = useState('');

  // Step 3: Location
  const [location, setLocation] = useState({ city: '', lat: 10.3157, lng: 123.8854 });
  const [locationQuery, setLocationQuery] = useState('');
  const [locationSuggestions, setLocationSuggestions] = useState<
    { label: string; lat: number; lng: number }[]
  >([]);
  const [locationSearching, setLocationSearching] = useState(false);
  const [geoDetecting, setGeoDetecting] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const stepIndex = STEPS.indexOf(step);
  const progress = ((stepIndex + 1) / STEPS.length) * 100;
  const blurTimerRef = useRef<number | null>(null);
  const reverseTimerRef = useRef<number | null>(null);

  // ── Location auto-suggest ────────────────────────────────────────────────
  useEffect(() => {
    const q = locationQuery.trim();
    if (q.length < 2) {
      setLocationSuggestions([]);
      return;
    }
    const t = window.setTimeout(async () => {
      setLocationSearching(true);
      const rows = await searchPhilippinePlaces(q);
      setLocationSuggestions(rows);
      setLocationSearching(false);
      setShowSuggestions(rows.length > 0);
    }, 360);
    return () => clearTimeout(t);
  }, [locationQuery]);

  useEffect(() => {
    return () => {
      if (reverseTimerRef.current) window.clearTimeout(reverseTimerRef.current);
    };
  }, []);

  // ── Geo-detect current location ─────────────────────────────────────────
  const detectCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setGeoDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setLocation((prev) => ({ ...prev, lat, lng }));
        if (reverseTimerRef.current) window.clearTimeout(reverseTimerRef.current);
        reverseTimerRef.current = window.setTimeout(async () => {
          try {
            const label = await reverseGeocodePhilippines(lat, lng);
            if (label) {
              setLocation({ city: label, lat, lng });
              setLocationQuery(label);
            }
          } finally {
            setGeoDetecting(false);
          }
        }, 300);
      },
      () => setGeoDetecting(false),
      { timeout: 8000, maximumAge: 30000 },
    );
  };

  // ── Navigation ────────────────────────────────────────────────────────────
  const canProceed = (): boolean => {
    if (step === 'identity') {
      return (
        name.trim().length >= 2 &&
        professionalHeadline.trim().length >= 3 &&
        contactEmail.trim().length >= 5 &&
        contactEmail.includes('@')
      );
    }
    if (step === 'skills') {
      const skillsValid = selectedSkills.length >= 1 && selectedSkills.length <= skillLimit;
      if (isClient) {
        return skillsValid && projectDescription.trim().length > 0;
      } else {
        return (
          skillsValid &&
          skillsWithRates.length > 0 &&
          skillsWithRates.every(
            (entry) =>
              entry.name.trim().length > 0 &&
              // Negotiable skills don't need a number — price is agreed in chat
              (entry.rateUnit === 'negotiable' ||
                (typeof entry.rate === 'number' && entry.rate > 0)) &&
              entry.yearsOfExperience >= 0,
          )
        );
      }
    }
    if (step === 'location') return location.city.trim().length > 0;
    return false;
  };

  const handleNext = () => {
    const nextIndex = stepIndex + 1;
    if (nextIndex < STEPS.length) {
      setStep(STEPS[nextIndex]);
    } else {
      void handleComplete();
    }
  };

  const handleBack = () => {
    const prevIndex = stepIndex - 1;
    if (prevIndex >= 0) setStep(STEPS[prevIndex]);
  };

  const handleComplete = async () => {
    setLoading(true);
    try {
      const cleanSkillRates = skillsWithRates
        .map((entry) => ({
          name: entry.name.trim(),
          rate: Math.max(0, Math.round(entry.rate || 0)),
          rateUnit: entry.rateUnit,
          yearsOfExperience: Math.max(0, Math.round(entry.yearsOfExperience || 0)),
        }))
        .filter((entry) => entry.name.length > 0);

      const derivedDailyRate = cleanSkillRates.find((entry) => entry.rateUnit === 'day')?.rate;
      const derivedHourlyRate = cleanSkillRates.find((entry) => entry.rateUnit === 'hr')?.rate;
      const derivedYears = cleanSkillRates.length
        ? Math.max(...cleanSkillRates.map((entry) => entry.yearsOfExperience))
        : 0;

      const profileData: Partial<UserProfile> = {
        id: userId,
        name: name.trim(),
        tagline: professionalHeadline.trim(),
        email: contactEmail.trim() || undefined,
        phone: contactPhone.trim() || undefined,
        photoURL: photoURL || undefined,
        skills: selectedSkills,
        skillsWithRates: isClient ? undefined : cleanSkillRates,
        languages: languages.length > 0 ? languages : undefined,
        isAvailable: isClient ? undefined : availableNow,
        availability: isClient
          ? undefined
          : {
              availableNow,
            },
        availabilityCalendar: isClient
          ? undefined
          : applyToggleToCalendar(defaultAvailabilityCalendar(), availableNow),
        location: {
          lat: location.lat,
          lng: location.lng,
          city: location.city.trim() || undefined,
          address: location.city.trim() || undefined,
        },
        accountType: accountType === 'both' ? 'freelancer' : accountType,
        type: accountType === 'both' ? 'both' : accountType === 'hiring-manager' ? 'client' : 'worker',
        createdAt: new Date(),
        profileSetupDeferred: false,
        ...(isClient
          ? { bio: projectDescription.trim() }
          : {
              dailyRate: derivedDailyRate,
              hourlyRate: derivedHourlyRate,
              yearsOfExperience: derivedYears,
            }),
      };

      if (!isClient) {
        const catalogSet = new Set(ALL_SKILLS.map((skill) => skill.toLowerCase()));
        const customSkills = cleanSkillRates
          .map((entry) => entry.name.toLowerCase())
          .filter((skill) => !catalogSet.has(skill));
        await Promise.all(
          customSkills.map((skill) => publishSharedSkillLabel(skill, userId).catch(() => undefined)),
        );
      }

      await onComplete(profileData);
    } catch {
      // Error is surfaced via toast in parent
    } finally {
      setLoading(false);
    }
  };

  const handleDefer = async () => {
    if (!onDeferSetup) return;
    setDeferLoading(true);
    try {
      await onDeferSetup();
    } finally {
      setDeferLoading(false);
    }
  };

  // ── Skill helpers ─────────────────────────────────────────────────────────
  // Accordion behaviour: adding a skill opens ONLY that skill's pricing
  // section and collapses the rest, so the form never becomes a wall of
  // expanded panels as workers add more skills.
  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) => {
      if (prev.includes(skill)) {
        setSkillsWithRates((rows) => rows.filter((row) => row.name !== skill));
        setExpandedSkillRows((rows) => rows.filter((name) => name !== skill));
        return prev.filter((s) => s !== skill);
      }
      if (prev.length >= skillLimit) return prev;
      setSkillsWithRates((rows) => [
        ...rows,
        { name: skill, rate: 0, rateUnit: 'negotiable', yearsOfExperience: 0 },
      ]);
      setExpandedSkillRows([skill]);
      return [...prev, skill];
    });
  };

  const addSkillFromSearch = (skill: string) => {
    const t = skill.trim();
    if (t && !selectedSkills.includes(t)) {
      if (selectedSkills.length >= skillLimit) return;
      setSelectedSkills((prev) => [...prev, t]);
      setSkillsWithRates((rows) => [
        ...rows,
        { name: t, rate: 0, rateUnit: 'negotiable', yearsOfExperience: 0 },
      ]);
      setExpandedSkillRows([t]);
    }
    setSkillSearch('');
    setSkillDropdownOpen(false);
  };

  // Exclusive accordion: opening one pricing section collapses the others.
  const toggleExpandedSkillRow = (skill: string) => {
    setExpandedSkillRows((rows) => (rows.includes(skill) ? [] : [skill]));
  };

  const filteredPresets = skillSearch.trim()
    ? ALL_SKILLS.filter((s) => s.toLowerCase().includes(skillSearch.toLowerCase())).slice(0, 80)
    : PRESET_SKILLS;

  return (
    <div data-presence="focused" className="min-h-screen bg-wh flex flex-col font-body">
      {/* ── Header progress bar ────────────────────────────────────── */}
      <div className="bg-wh border-b border-line px-5 pb-4 flex-shrink-0 pt-safe">
        <div className="flex items-center justify-between mb-3">
          {stepIndex > 0 ? (
            <button
              type="button"
              onClick={handleBack}
              className="w-11 h-11 rounded-full bg-bg border border-line flex items-center justify-center hover:bg-d5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
              aria-label="Go back"
            >
              <ArrowLeft size={18} className="text-i0" />
            </button>
          ) : onBackToRoleSelection ? (
            <button
              type="button"
              onClick={onBackToRoleSelection}
              className="w-11 h-11 rounded-full bg-bg border border-line flex items-center justify-center hover:bg-d5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
              aria-label="Back to Role Selection"
            >
              <ArrowLeft size={18} className="text-i0" />
            </button>
          ) : (
            <LogoBadge size={36} />
          )}

          <div className="flex items-center gap-2">
            {STEPS.map((s, i) => {
              const done = i < stepIndex;
              const active = s === step;
              return (
                <div key={s} className="flex items-center gap-1">
                  <div
                    className={cn(
                      'flex items-center justify-center rounded-full font-body font-bold text-xs transition-all',
                      done
                        ? 'w-6 h-6 bg-d60 text-wh'
                        : active
                          ? 'w-7 h-7 bg-d60 text-wh ring-4 ring-d10'
                          : 'w-6 h-6 bg-line text-i3',
                    )}
                  >
                    {done ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : i + 1}
                  </div>
                  {active && (
                    <span className="font-body font-bold text-xs text-d60">
                      {STEP_LABELS[s]}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <LogoBadge size={32} className="opacity-0" />
        </div>

        {/* Progress bar */}
        <div className="w-full h-1.5 bg-line rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4, ease: [0.34, 1.26, 0.64, 1] }}
            className="h-full bg-d60 rounded-full"
          />
        </div>
      </div>

      {/* ── Step content ──────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 32 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -32 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="p-5"
          >
            {step === 'identity' && (
              <IdentityStep
                userId={userId}
                photoURL={photoURL}
                setPhotoURL={setPhotoURL}
                name={name}
                setName={setName}
                professionalHeadline={professionalHeadline}
                setProfessionalHeadline={setProfessionalHeadline}
                contactEmail={contactEmail}
                setContactEmail={setContactEmail}
                contactPhone={contactPhone}
                setContactPhone={setContactPhone}
                languages={languages}
                setLanguages={setLanguages}
                availableNow={availableNow}
                setAvailableNow={setAvailableNow}
                isClient={isClient}
              />
            )}

            {step === 'skills' && (
              <SkillsStep
                selectedSkills={selectedSkills}
                toggleSkill={toggleSkill}
                addSkillFromSearch={addSkillFromSearch}
                skillSearch={skillSearch}
                setSkillSearch={setSkillSearch}
                skillDropdownOpen={skillDropdownOpen}
                setSkillDropdownOpen={setSkillDropdownOpen}
                filteredPresets={filteredPresets}
                isClient={isClient}
                skillsWithRates={skillsWithRates}
                setSkillsWithRates={setSkillsWithRates}
                expandedSkillRows={expandedSkillRows}
                toggleExpandedSkillRow={toggleExpandedSkillRow}
                skillLimit={skillLimit}
                projectDescription={projectDescription}
                setProjectDescription={setProjectDescription}
              />
            )}

            {step === 'location' && (
              <LocationStep
                locationQuery={locationQuery}
                setLocationQuery={setLocationQuery}
                location={location}
                setLocation={setLocation}
                locationSuggestions={locationSuggestions}
                locationSearching={locationSearching}
                showSuggestions={showSuggestions}
                setShowSuggestions={setShowSuggestions}
                geoDetecting={geoDetecting}
                detectCurrentLocation={detectCurrentLocation}
                blurTimerRef={blurTimerRef}
                reverseTimerRef={reverseTimerRef}
                isClient={isClient}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* ── Footer actions ────────────────────────────────────────────── */}
      <div
        className="px-5 py-4 bg-wh border-t border-line space-y-3 flex-shrink-0"
        style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          onClick={handleNext}
          disabled={!canProceed() || loading}
          className={cn(
            'w-full flex items-center justify-center gap-2 rounded-2xl py-4 font-body font-bold text-base transition-all',
            canProceed() && !loading
              ? 'bg-a50 text-wh shadow-apoy active:scale-[0.98] hover:bg-a60'
              : 'bg-line text-i3 cursor-not-allowed',
          )}
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Saving...</span>
            </>
          ) : stepIndex === STEPS.length - 1 ? (
            <>
              <span>Finish Setup</span>
              <CheckCircle size={20} strokeWidth={2.5} />
            </>
          ) : (
            <>
              <span>Continue</span>
              <ArrowRight size={20} strokeWidth={2.5} />
            </>
          )}
        </button>

        {onDeferSetup && (
          <button
            type="button"
            onClick={() => void handleDefer()}
            disabled={deferLoading || loading}
            className="min-h-11 w-full text-center font-body text-sm text-i2 hover:text-d60 transition-colors py-2 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
          >
            {deferLoading ? 'Opening...' : 'Skip for now — finish in profile later'}
          </button>
        )}
      </div>
    </div>
  );
};

// ─── Step 1: Identity (Photo + Name) ─────────────────────────────────────────
const LANGUAGE_OPTIONS = ['Tagalog', 'English', 'Cebuano', 'Bisaya', 'Ilocano', 'Hiligaynon'] as const;

const IdentityStep: React.FC<{
  userId: string;
  photoURL: string;
  setPhotoURL: (url: string) => void;
  name: string;
  setName: (v: string) => void;
  professionalHeadline: string;
  setProfessionalHeadline: (v: string) => void;
  contactEmail: string;
  setContactEmail: (v: string) => void;
  contactPhone: string;
  setContactPhone: (v: string) => void;
  languages: string[];
  setLanguages: React.Dispatch<React.SetStateAction<string[]>>;
  availableNow: boolean;
  setAvailableNow: (v: boolean) => void;
  isClient: boolean;
}> = ({
  userId,
  photoURL,
  setPhotoURL,
  name,
  setName,
  professionalHeadline,
  setProfessionalHeadline,
  contactEmail,
  setContactEmail,
  contactPhone,
  setContactPhone,
  languages,
  setLanguages,
  availableNow,
  setAvailableNow,
  isClient,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const onPick = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file?.type.startsWith('image/')) return;
    setUploading(true);
    try {
      const url = await uploadProfilePhoto(userId, file);
      setPhotoURL(url);
    } catch {
      // silent — user can skip photo
    } finally {
      setUploading(false);
    }
  };

  const toggleLanguage = (lang: string) => {
    setLanguages((prev) =>
      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang],
    );
  };

  return (
    <div className="max-w-md mx-auto">
      <motion.h1
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="font-brand font-extrabold text-[clamp(1.85rem,7vw,2.8rem)] leading-[1.05] tracking-tight text-i0 mb-2"
      >
        {isClient ? 'Let workers know who you are' : 'Show your skilled side'}
      </motion.h1>
      <p className="font-body text-base text-i2 mb-8 leading-relaxed max-w-[34ch]">
        {isClient
          ? 'Photo, name, and what you need help with — workers respond faster to real faces.'
          : 'Photo, name, and a clear trade headline help neighbors match you for the right job.'}
      </p>

      {/* Photo circle */}
      <div className="flex flex-col items-center mb-8">
        <div className="relative mb-4">
          {photoURL ? (
            <img
              src={photoURL}
              alt=""
              className="w-32 h-32 rounded-full object-cover border-4 border-d60 shadow-lg"
            />
          ) : (
            <div className="w-32 h-32 rounded-full bg-d5 border-4 border-dashed border-d60/50 flex items-center justify-center shadow-inner">
              <User size={48} strokeWidth={1.5} className="text-d60/60" />
            </div>
          )}
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="absolute bottom-0 right-0 w-11 h-11 bg-d60 rounded-full flex items-center justify-center border-2 border-wh shadow-card disabled:opacity-60 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
            aria-label="Choose photo"
          >
            {uploading ? (
              <Loader2 className="w-5 h-5 text-wh animate-spin" />
            ) : (
              <Camera size={20} strokeWidth={2.5} className="text-wh" />
            )}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void onPick(e.target.files)}
          />
        </div>
        <p className="font-body text-xs text-i3 text-center">
          {photoURL ? 'Photo added' : 'Optional — you can skip this'}
        </p>
      </div>

      <div>
        <label className="block font-body text-sm font-bold text-i0 mb-2">Full name *</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Maria Santos"
          autoComplete="name"
          className="w-full px-4 py-4 bg-wh border-2 border-line rounded-2xl font-body text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none shadow-sm transition-colors"
        />
      </div>
      <div className="mt-4">
        <label className="block font-body text-sm font-bold text-i0 mb-2">
          {isClient ? 'What are you hiring for? *' : 'Professional headline *'}
        </label>
        <input
          type="text"
          value={professionalHeadline}
          onChange={(e) => setProfessionalHeadline(e.target.value)}
          placeholder={
            isClient
              ? 'e.g. Home renovation · Quezon City'
              : 'e.g. Master electrician · Quezon City'
          }
          className="w-full px-4 py-4 bg-wh border-2 border-line rounded-2xl font-body text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none shadow-sm transition-colors"
        />
        <p className="mt-1.5 font-body text-xs text-i3">
          {isClient
            ? 'Shown on your profile so workers know the kind of work you post.'
            : 'Appears on your match card — lead with your trade and area.'}
        </p>
      </div>
      <div className="mt-4">
        <label className="block font-body text-sm font-bold text-i0 mb-2">Email address *</label>
        <input
          type="email"
          value={contactEmail}
          onChange={(e) => setContactEmail(e.target.value)}
          placeholder="e.g. juan@email.com"
          autoComplete="email"
          className="w-full px-4 py-4 bg-wh border-2 border-line rounded-2xl font-body text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none shadow-sm transition-colors"
        />
      </div>
      <div className="mt-4">
        <label className="block font-body text-sm font-bold text-i0 mb-2">
          Mobile number <span className="font-normal text-i3">(private until you agree)</span>
        </label>
        <input
          type="tel"
          value={contactPhone}
          onChange={(e) => setContactPhone(e.target.value)}
          placeholder="e.g. 0917 123 4567"
          autoComplete="tel"
          className="w-full px-4 py-4 bg-wh border-2 border-line rounded-2xl font-body text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none shadow-sm transition-colors"
        />
      </div>

      <div className="mt-5">
        <label className="block font-body text-sm font-bold text-i0 mb-2">Languages you speak</label>
        <div className="flex flex-wrap gap-2">
          {LANGUAGE_OPTIONS.map((lang) => {
            const on = languages.includes(lang);
            return (
              <button
                key={lang}
                type="button"
                onClick={() => toggleLanguage(lang)}
                className={cn(
                  'min-h-11 rounded-full border-2 px-3.5 font-body text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60',
                  on
                    ? 'border-d60 bg-d5 text-d60'
                    : 'border-line bg-wh text-i2 hover:border-d30',
                )}
              >
                {lang}
              </button>
            );
          })}
        </div>
      </div>

      {!isClient ? (
        <button
          type="button"
          onClick={() => setAvailableNow(!availableNow)}
          className={cn(
            'mt-5 flex w-full items-center justify-between gap-3 rounded-[20px] border-2 px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60',
            availableNow ? 'border-pos/40 bg-pos-bg' : 'border-line bg-bg',
          )}
        >
          <div>
            <p className="font-body text-sm font-bold text-i0">Available for work now</p>
            <p className="mt-0.5 font-body text-xs text-i2">
              Show on your card so nearby clients can find you faster.
            </p>
          </div>
          <span
            className={cn(
              'relative h-7 w-12 shrink-0 rounded-full transition-colors',
              availableNow ? 'bg-pos' : 'bg-line',
            )}
            aria-hidden
          >
            <span
              className={cn(
                'absolute top-0.5 h-6 w-6 rounded-full bg-wh shadow-sm transition-transform',
                availableNow ? 'left-5' : 'left-0.5',
              )}
            />
          </span>
        </button>
      ) : null}
    </div>
  );
};

// ─── Step 2: Skills ───────────────────────────────────────────────────────────
const SkillsStep: React.FC<{
  selectedSkills: string[];
  toggleSkill: (skill: string) => void;
  addSkillFromSearch: (skill: string) => void;
  skillSearch: string;
  setSkillSearch: (v: string) => void;
  skillDropdownOpen: boolean;
  setSkillDropdownOpen: (v: boolean) => void;
  filteredPresets: string[];
  isClient: boolean;
  skillsWithRates: SkillRate[];
  setSkillsWithRates: React.Dispatch<React.SetStateAction<SkillRate[]>>;
  expandedSkillRows: string[];
  toggleExpandedSkillRow: (skill: string) => void;
  skillLimit: number;
  projectDescription: string;
  setProjectDescription: (v: string) => void;
}> = ({
  selectedSkills,
  toggleSkill,
  addSkillFromSearch,
  skillSearch,
  setSkillSearch,
  skillDropdownOpen,
  setSkillDropdownOpen,
  filteredPresets,
  isClient,
  skillsWithRates,
  setSkillsWithRates,
  expandedSkillRows,
  toggleExpandedSkillRow,
  skillLimit,
  projectDescription,
  setProjectDescription,
}) => (
  <div className="max-w-md mx-auto">
    <motion.h1
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="font-brand font-extrabold text-[clamp(1.85rem,7vw,2.8rem)] leading-[1.05] tracking-tight text-i0 mb-2"
    >
      {isClient ? 'What do you need?' : 'What can you do?'}
    </motion.h1>
    <p className="font-body text-base text-i2 mb-5 leading-relaxed">
      {isClient
        ? 'Select the skills you\'re looking for — even just one to continue.'
        : 'Select your skills — even just one to continue.'}
    </p>

    <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-brand text-lg font-bold text-i0">
            {isClient ? 'Skills you need' : 'Your service lineup'}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-i2">
            {isClient
              ? 'Pick the work you need help with so we can match you faster.'
              : 'Add your skills here and set a different rate and unit for each one.'}
          </p>
        </div>
        <span className="rounded-full bg-d70 px-3 py-1 text-xs font-bold text-wh">
          {selectedSkills.length}/{skillLimit}
        </span>
      </div>

      {selectedSkills.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {selectedSkills.map((skill) => (
            <motion.span
              key={skill}
              layout
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="inline-flex items-center gap-1.5 rounded-full bg-d60 px-3 py-1.5 text-sm font-semibold text-wh"
            >
              {skill}
              <button
                type="button"
                onClick={() => toggleSkill(skill)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full hover:bg-d70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                aria-label={`Remove ${skill}`}
              >
                <X className="w-3.5 h-3.5" strokeWidth={3} />
              </button>
            </motion.span>
          ))}
        </div>
      )}

      <div className="relative mt-4">
        <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-wh px-3 py-3 focus-within:border-d60 transition-colors">
          <Search className="w-4 h-4 text-i3 flex-shrink-0" />
          <input
            type="text"
            value={skillSearch}
            onChange={(e) => {
              setSkillSearch(e.target.value);
              setSkillDropdownOpen(true);
            }}
            onFocus={() => setSkillDropdownOpen(true)}
            onBlur={() => setTimeout(() => setSkillDropdownOpen(false), 200)}
            placeholder="Search the catalog or add your own skill"
            className="flex-1 bg-transparent font-body text-[16px] text-i0 outline-none placeholder:text-i3"
          />
          {skillSearch && (
            <button
              type="button"
              onClick={() => {
                setSkillSearch('');
                setSkillDropdownOpen(false);
              }}
              aria-label="Clear"
            >
              <X className="w-4 h-4 text-i3" />
            </button>
          )}
        </div>
        {skillDropdownOpen && skillSearch.trim().length > 0 && (
          <div className="absolute top-[calc(100%+4px)] left-0 right-0 z-[130] overflow-hidden rounded-2xl border border-line/60 bg-wh shadow-xl pointer-events-auto">
            {filteredPresets.slice(0, 8).map((s) => (
              <button
                key={s}
                type="button"
                onMouseDown={() => addSkillFromSearch(s)}
                className="flex w-full items-center justify-between gap-3 border-b border-line/30 px-4 py-3 text-left text-sm text-i1 transition-colors hover:bg-d5 last:border-b-0"
              >
                <span>{s}</span>
                <span className="text-xs text-i3">Catalog</span>
              </button>
            ))}
            {!ALL_SKILLS.some((s) => s.toLowerCase() === skillSearch.trim().toLowerCase()) &&
              skillSearch.trim().length > 1 &&
              !selectedSkills.includes(skillSearch.trim()) && (
                <button
                  type="button"
                  onMouseDown={() => addSkillFromSearch(skillSearch)}
                  className="flex w-full items-center gap-2.5 border-t border-line/40 px-4 py-3 text-left text-sm font-semibold text-d60 transition-colors hover:bg-d5/80"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  Add "{skillSearch.trim()}" as a new skill
                </button>
              )}
          </div>
        )}
      </div>

      <div className="mt-4 border-t border-line/70 pt-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold text-i0">
            {skillSearch.trim().length > 0 ? 'Quick picks' : 'Popular in the catalog'}
          </p>
          <span className="text-xs text-i3">Tap to add</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {filteredPresets.slice(0, 8).map((skill) => {
            const isSelected = selectedSkills.includes(skill);
            return (
              <button
                key={skill}
                type="button"
                onClick={() => toggleSkill(skill)}
                className={cn(
                  'min-h-11 rounded-full border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60',
                  isSelected
                    ? 'border-d60 bg-d60 text-wh'
                    : 'border-line bg-wh text-i1 hover:border-d30 hover:bg-d5/60',
                )}
              >
                {skill}
              </button>
            );
          })}
          {filteredPresets.length === 0 && (
            <p className="py-2 text-sm text-i3">
              No matches yet. Add the skill from the field above.
            </p>
          )}
        </div>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-i2">
        Free accounts can add up to 3 skills. Pro accounts can add unlimited skills. New custom
        skills are saved globally only when you finish signup.
      </p>

      {!isClient && (
        <div className="mt-5 space-y-3 border-t border-line pt-5">
          {skillsWithRates.map((entry, idx) => (
            <div key={`${entry.name}-${idx}`} className="overflow-hidden rounded-2xl border border-line bg-wh">
              <button
                type="button"
                onClick={() => toggleExpandedSkillRow(entry.name)}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-d5/40"
                aria-expanded={expandedSkillRows.includes(entry.name)}
              >
                <div className="min-w-0">
                  <p className="font-brand text-[15px] font-bold leading-tight text-i0">
                    {entry.name}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {entry.rateUnit === 'negotiable' ? (
                      <span className="rounded-full bg-g50 px-2 py-0.5 text-[11px] font-bold text-wh">
                        Negotiable
                      </span>
                    ) : (
                      <>
                        <span className="rounded-full bg-d70 px-2 py-0.5 text-[11px] font-bold text-wh">
                          PHP {entry.rate > 0 ? entry.rate.toLocaleString() : '0'}
                        </span>
                        <span className="rounded-full border border-line/70 bg-bg px-2 py-0.5 text-[11px] font-medium text-i3">
                          per{' '}
                          {entry.rateUnit === 'hr'
                            ? 'hour'
                            : entry.rateUnit === 'day'
                              ? 'day'
                              : 'project'}
                        </span>
                      </>
                    )}
                    <span className="rounded-full border border-line/70 bg-bg px-2 py-0.5 text-[11px] font-medium text-i3">
                      {entry.yearsOfExperience || 0} years
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSkill(entry.name);
                    }}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-i2 transition-colors hover:bg-wh focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                    aria-label={`Remove ${entry.name}`}
                  >
                    ×
                  </button>
                  <ChevronDown
                    className={cn(
                      'h-4.5 w-4.5 shrink-0 text-i3 transition-transform duration-200',
                      expandedSkillRows.includes(entry.name) ? 'rotate-180 text-d70' : '',
                    )}
                  />
                </div>
              </button>
              <div
                className={cn(
                  'grid transition-[grid-template-rows] duration-200 ease-out',
                  expandedSkillRows.includes(entry.name) ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                )}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="grid grid-cols-1 gap-2.5 border-t border-line/60 px-3.5 pb-3.5 pt-2.5">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-i3">
                        Pricing
                      </label>
                      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line bg-wh p-1">
                        {([
                          ['day', 'Per day'],
                          ['hr', 'Per hour'],
                          ['project', 'Per project'],
                          ['negotiable', 'Negotiable'],
                        ] as const).map(([unit, label]) => (
                          <button
                            key={unit}
                            type="button"
                            onClick={() =>
                              setSkillsWithRates((rows) =>
                                rows.map((row, i) =>
                                  i === idx
                                    ? { ...row, rateUnit: unit as SkillRate['rateUnit'] }
                                    : row,
                                ),
                              )
                            }
                            className={cn(
                              'min-h-11 rounded-xl px-2 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60',
                              entry.rateUnit === unit
                                ? 'bg-d60 text-wh shadow-sm'
                                : 'bg-transparent text-i2 hover:bg-bg',
                            )}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {entry.rateUnit !== 'negotiable' && (
                      <div>
                        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-i3">
                          Rate
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-d70">
                            PHP
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={entry.rate || ''}
                            onChange={(e) =>
                              setSkillsWithRates((rows) =>
                                rows.map((row, i) =>
                                  i === idx
                                    ? { ...row, rate: Math.max(0, parseInt(e.target.value, 10) || 0) }
                                    : row,
                                ),
                              )
                            }
                            placeholder="0"
                            className="h-12 w-full rounded-2xl border border-line bg-wh pl-14 pr-4 text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-i3">
                        Experience
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min={0}
                          value={entry.yearsOfExperience || ''}
                          onChange={(e) =>
                            setSkillsWithRates((rows) =>
                              rows.map((row, i) =>
                                i === idx
                                  ? {
                                      ...row,
                                      yearsOfExperience: Math.max(
                                        0,
                                        parseInt(e.target.value, 10) || 0,
                                      ),
                                    }
                                  : row,
                              ),
                            )
                          }
                          placeholder="0"
                          className="h-12 w-full rounded-2xl border border-line bg-wh px-4 pr-16 text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-i3">
                          years
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>

    {/* Project Description Section for Clients */}
    {isClient && (
      <div className="mt-6 border-t border-line pt-6">
        <label className="block font-body text-sm font-bold text-i0 mb-2">
          Briefly describe your project or what you need *
        </label>
        <textarea
          value={projectDescription}
          onChange={(e) => setProjectDescription(e.target.value)}
          placeholder="e.g. Need a painter for exterior house walls. Lunch provided..."
          rows={3}
          maxLength={300}
          className="w-full px-4 py-3 bg-wh border-2 border-line rounded-2xl font-body text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none shadow-sm transition-colors resize-none"
        />
        <div className="flex justify-between mt-1 px-1">
          <span className="text-xs text-i3">Min. 1 character</span>
          <span className="text-xs text-i3">{projectDescription.length}/300</span>
        </div>
      </div>
    )}
  </div>
);

// ─── Step 3: Location ─────────────────────────────────────────────────────────
const LocationStep: React.FC<{
  locationQuery: string;
  setLocationQuery: (v: string) => void;
  location: { city: string; lat: number; lng: number };
  setLocation: React.Dispatch<React.SetStateAction<{ city: string; lat: number; lng: number }>>;
  locationSuggestions: { label: string; lat: number; lng: number }[];
  locationSearching: boolean;
  showSuggestions: boolean;
  setShowSuggestions: (v: boolean) => void;
  geoDetecting: boolean;
  detectCurrentLocation: () => void;
  blurTimerRef: React.MutableRefObject<number | null>;
  reverseTimerRef: React.MutableRefObject<number | null>;
  isClient: boolean;
}> = ({
  locationQuery,
  setLocationQuery,
  location,
  setLocation,
  locationSuggestions,
  locationSearching,
  showSuggestions,
  setShowSuggestions,
  geoDetecting,
  detectCurrentLocation,
  blurTimerRef,
  reverseTimerRef,
  isClient,
}) => {
  const selectPlace = (place: { label: string; lat: number; lng: number }) => {
    if (reverseTimerRef.current) window.clearTimeout(reverseTimerRef.current);
    setLocation({ city: place.label, lat: place.lat, lng: place.lng });
    setLocationQuery(place.label);
    setShowSuggestions(false);
  };

  const applyMapCoords = async (lat: number, lng: number) => {
    setLocation((prev) => ({ ...prev, lat, lng }));
    if (reverseTimerRef.current) window.clearTimeout(reverseTimerRef.current);
    reverseTimerRef.current = window.setTimeout(async () => {
      try {
        const { reverseGeocodePhilippines } = await import('../../lib/phLocationSearch');
        const label = await reverseGeocodePhilippines(lat, lng);
        if (label) {
          setLocation({ city: label, lat, lng });
          setLocationQuery(label);
        }
      } catch {/* silent */}
    }, 420);
  };

  return (
    <div className="max-w-md mx-auto">
      <motion.h1
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="font-brand font-extrabold text-[clamp(1.85rem,7vw,2.8rem)] leading-[1.05] tracking-tight text-i0 mb-2"
      >
        {isClient ? 'Where is your project located?' : 'Where are you based?'}
      </motion.h1>
      <p className="font-body text-base text-i2 mb-5 leading-relaxed max-w-[32ch]">
        {isClient
          ? 'Enter the job location so nearby workers can find you.'
          : 'Use auto-suggest or tap the GPS button to set your location.'}
      </p>

      {/* Detect GPS button */}
      <button
        type="button"
        onClick={detectCurrentLocation}
        disabled={geoDetecting}
        className={cn(
          'w-full flex items-center justify-center gap-2.5 py-3.5 mb-4 rounded-2xl font-body font-bold text-sm border-2 transition-all active:scale-[0.98]',
          geoDetecting
            ? 'border-d30 bg-d5 text-d60'
            : location.city
              ? 'border-d60 bg-d5 text-d60'
              : 'border-line bg-wh text-i1 hover:border-d30',
        )}
      >
        {geoDetecting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Detecting location...</span>
          </>
        ) : location.city ? (
          <>
            <Navigation className="w-4 h-4" />
            <span>Update my GPS location</span>
          </>
        ) : (
          <>
            <Navigation className="w-4 h-4" />
            <span>Use my current location</span>
          </>
        )}
      </button>

      {/* Search input */}
      <div className="relative mb-4">
        <label className="block font-body text-sm font-bold text-i0 mb-2">
          Or type your location *
        </label>
        <div className="relative">
          <div
            className={cn(
              'flex items-center gap-2.5 bg-wh border-2 rounded-2xl px-4 py-3.5 transition-colors',
              showSuggestions ? 'border-d60' : 'border-line',
            )}
          >
            <MapPin className="w-4 h-4 text-i3 flex-shrink-0" />
            <input
              type="text"
              value={locationQuery}
              onChange={(e) => {
                setLocationQuery(e.target.value);
                setLocation((prev) => ({ ...prev, city: e.target.value }));
              }}
              onFocus={() => {
                if (blurTimerRef.current) window.clearTimeout(blurTimerRef.current);
                if (locationSuggestions.length > 0) setShowSuggestions(true);
              }}
              onBlur={() => {
                blurTimerRef.current = window.setTimeout(() => setShowSuggestions(false), 200);
              }}
              placeholder="e.g. Cebu City, Davao, Manila..."
              autoComplete="off"
              className="flex-1 bg-transparent font-body text-[16px] text-i0 outline-none placeholder:text-i3"
            />
            {locationSearching && (
              <Loader2 className="w-4 h-4 text-d60 animate-spin flex-shrink-0" />
            )}
            {location.city && !locationSearching && (
              <Check className="w-4 h-4 text-pos flex-shrink-0" strokeWidth={3} />
            )}
          </div>

          {/* Suggestions dropdown */}
          {showSuggestions && locationSuggestions.length > 0 && (
            <ul className="absolute z-30 left-0 right-0 top-full mt-1 bg-wh border-2 border-d30 rounded-2xl shadow-xl overflow-hidden max-h-52 overflow-y-auto">
              {locationSuggestions.map((s, i) => (
                <li key={`${s.label}-${i}`}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => selectPlace(s)}
                    className="w-full text-left px-4 py-3 font-body text-sm text-i0 hover:bg-d5 border-b border-line last:border-b-0 flex items-center gap-2"
                  >
                    <MapPin className="w-3.5 h-3.5 text-d60 flex-shrink-0" />
                    {s.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {locationQuery.trim().length >= 2 && !locationSearching && locationSuggestions.length === 0 && (
          <p className="font-body text-xs text-i3 mt-1.5">
            No results — try a different spelling or drag the pin on the map.
          </p>
        )}
      </div>

      {/* Map preview */}
      <LocationMapPreview
        lat={location.lat}
        lng={location.lng}
        height={220}
        onPositionChange={(lat, lng) => void applyMapCoords(lat, lng)}
      />

      {location.city && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 flex items-center gap-2 bg-pos/10 border border-pos/30 rounded-xl px-3 py-2"
        >
          <Check className="w-4 h-4 text-pos flex-shrink-0" strokeWidth={3} />
          <p className="font-body text-sm text-pos font-semibold truncate">{location.city}</p>
        </motion.div>
      )}
    </div>
  );
};

export default ProfileSetupWizard;
