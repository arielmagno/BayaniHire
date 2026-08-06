/**
 * EditProfileModal — worker vs hirer fields, Php daily rate, map preview, tag inputs.
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  ChevronDown,
  Copy,
  Crosshair,
  Loader,
  MapPin,
  Save,
  X,
  User,
  Sparkles,
  Phone,
  Plus,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PlaceSuggestion } from '../../lib/phLocationSearch';
import { reverseGeocodePhilippines, searchPhilippinePlaces } from '../../lib/phLocationSearch';
import { getCurrentLocation, reverseGeocode } from '../../lib/jobPostingHelpers';
import type { NominatimHit } from '../../lib/nominatimGeocode';
import { searchPhilippinesPlaces as nominatimSearch } from '../../lib/nominatimGeocode';
import { updateUserProfile, getPrivateContact, NameLockedError } from '../../lib/userAPI';
import { isNameLockedFields } from '../../lib/idNameMatch';
import {
  resolveClientBio,
  resolveClientTagline,
  resolveSeekingSkills,
  resolveWorkerBio,
  resolveWorkerTagline,
} from '../../lib/roleProfileIntro';
import { SkillRate, UserProfile } from '../../types/matching';
import { cn } from '../../lib/utils';
import { useTranslation } from '../../context/TranslationContext';
import { Avatar } from '../ui/Avatar';
import { PhotoUploadModal } from './PhotoUploadModal';
import { useErrorToast, useSuccessToast } from '../ui';
import { BrandScreenHeader } from '../ui/BrandScreenHeader';
import { LocationMapPreview } from '../ui/LocationMapPreview';
import { ALL_SKILLS } from '../../constants/skillsCatalog';
import { publishSharedSkillLabel } from '../../lib/sharedSkills';

export type EditProfileSectionKey = 'intro' | 'location' | 'skills' | 'contact';
export type EditProfileFocusField = 'phone' | 'payment' | 'address';

export interface EditProfileFormProps {
  /** When omitted or true, form is active (page always mounts active). */
  isOpen?: boolean;
  onClose: () => void;
  user: UserProfile;
  onSave: (updatedUser: Partial<UserProfile>) => void;
  /** Full-screen focused page (preferred) vs legacy modal sheet. */
  presentation?: 'modal' | 'page';
  /** Open a specific accordion section (e.g. from profile strength). */
  initialSection?: EditProfileSectionKey;
  /** Scroll/focus a field inside the contact section. */
  focusField?: EditProfileFocusField;
  /** Force Worker / Client edit tab when dual-role. */
  initialRoleTab?: 'worker' | 'employer';
}

/** @deprecated Prefer EditProfileScreen; kept for any residual modal mounts. */
export type EditProfileModalProps = EditProfileFormProps;

type ProfileEditTab = 'worker' | 'employer';

type SectionKey = EditProfileSectionKey;

const PRO_SKILL_CAP = 999;
const FREE_SKILL_CAP = 3;

function isProAccount(user: UserProfile): boolean {
  const premiumTier = user.premiumTier?.toLowerCase();
  const subscriptionStatus = user.subscriptionStatus?.toLowerCase();
  return (
    premiumTier === 'pro' ||
    premiumTier === 'premier' ||
    subscriptionStatus === 'pro' ||
    subscriptionStatus === 'premium' ||
    subscriptionStatus === 'active'
  );
}

function EditCollapsibleSection(props: {
  sectionKey: SectionKey;
  title: string;
  summary?: string;
  open: boolean;
  onToggle: () => void;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { sectionKey, title, summary, open, onToggle, icon, children } = props;
  return (
    <div
      className={cn(
        'rounded-[28px] border transition-all duration-200',
        open ? 'border-d30 bg-d5/20 shadow-xs' : 'border-line bg-bg/20'
      )}
    >
      <button
        type="button"
        id={`edit-section-${sectionKey}`}
        onClick={onToggle}
        className="flex w-full items-start justify-between gap-3.5 px-4.5 py-4 text-left transition-colors hover:bg-d5/10 cursor-pointer rounded-t-[28px]"
        aria-expanded={open}
      >
        <div className="flex gap-3 min-w-0 flex-1">
          {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
          <div className="min-w-0 flex-1">
            <h3
              className={cn(
                'font-brand font-bold text-[17px] leading-tight transition-colors duration-200',
                open ? 'text-d70' : 'text-i0'
              )}
            >
              {title}
            </h3>
            {summary ? (
              <p className="mt-1 font-body text-sm leading-relaxed text-i2">{summary}</p>
            ) : null}
          </div>
        </div>
        <ChevronDown
          className={cn(
            'mt-0.5 h-5 w-5 shrink-0 transition-transform duration-200',
            open ? 'rotate-180 text-d70' : 'text-i3'
          )}
          aria-hidden
        />
      </button>
      <div
        className={cn(
          'grid transition-[grid-template-rows] duration-250 ease-out motion-reduce:transition-none',
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
        )}
      >
        <div className={cn('min-h-0', open ? 'overflow-visible' : 'overflow-hidden')}>
          <div className="space-y-4 border-t border-line/50 px-4.5 pb-5 pt-4 bg-wh/45">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Brand-aligned inline Add control — sits inside the field, never overflows. */
function FieldWithAddButton(props: {
  value: string;
  onChange: (value: string) => void;
  onAdd: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  busy?: boolean;
  'aria-label'?: string;
}) {
  const {
    value,
    onChange,
    onAdd,
    onFocus,
    onBlur,
    onKeyDown,
    placeholder,
    autoComplete,
    disabled,
    busy,
  } = props;
  return (
    <div className="relative">
      <input
        type="text"
        value={value}
        disabled={disabled}
        autoComplete={autoComplete}
        aria-label={props['aria-label']}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onFocus}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        className="h-12 w-full rounded-xl border border-line bg-wh pl-4 pr-[5.75rem] font-body text-base text-i0 shadow-xs transition-all placeholder:text-i3 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 disabled:bg-bg/60 disabled:text-i3"
        placeholder={placeholder}
      />
      {busy ? (
        <div className="pointer-events-none absolute right-[5.25rem] top-1/2 -translate-y-1/2">
          <Loader className="h-4 w-4 animate-spin text-d60" aria-hidden />
        </div>
      ) : null}
      <button
        type="button"
        onClick={onAdd}
        disabled={disabled}
        className="absolute right-1.5 top-1/2 inline-flex h-9 min-h-9 -translate-y-1/2 items-center gap-1 rounded-xl bg-d60 px-3 font-body text-sm font-bold text-wh transition-colors hover:bg-d70 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 disabled:opacity-50"
      >
        <Plus className="h-4 w-4" aria-hidden />
        Add
      </button>
    </div>
  );
}

export const EditProfileModal: React.FC<EditProfileFormProps> = ({
  isOpen = true,
  onClose,
  user,
  onSave,
  presentation = 'modal',
  initialSection,
  focusField,
  initialRoleTab,
}) => {
  const { t } = useTranslation();
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoURL, setPhotoURL] = useState<string>(user.photoURL ?? '');
  const isPage = presentation === 'page';
  const isActive = isPage || isOpen;

  // Keep the local avatar preview in sync with the profile when (re)opened.
  useEffect(() => {
    if (isActive) setPhotoURL(user.photoURL ?? '');
  }, [isActive, user.photoURL]);

  const nameLocked = isNameLockedFields({
    nameEditCount: user.nameEditCount,
    nameLockedAt: user.nameLockedAt ?? null,
  });

  const onlyWorker =
    user.accountType === 'freelancer' && user.type !== 'both';
  const onlyEmployer = user.accountType === 'hiring-manager' && user.type !== 'both';
  const dual = user.type === 'both';
  const initialProfileType: ProfileEditTab = (() => {
    if (onlyEmployer) return 'employer';
    if (onlyWorker) return 'worker';
    if (initialRoleTab === 'employer' || initialRoleTab === 'worker') return initialRoleTab;
    return 'worker';
  })();

  const [profileType, setProfileType] = useState<ProfileEditTab>(() =>
    initialProfileType,
  );

  const makeInitialSkillRates = useCallback(
    (targetUser: UserProfile): SkillRate[] => {
      const rows = targetUser.skillsWithRates?.filter(
        (entry) =>
          entry &&
          entry.name?.trim() &&
          (entry.rateUnit === 'negotiable'
            ? true
            : typeof entry.rate === 'number' &&
              entry.rate > 0 &&
              (entry.rateUnit === 'hr' ||
                entry.rateUnit === 'day' ||
                entry.rateUnit === 'project')),
      );

      if (rows && rows.length > 0) {
        return rows.map((entry) => ({
          name: entry.name.trim(),
          rate: Math.max(0, Math.round(entry.rate)),
          rateUnit: entry.rateUnit,
          yearsOfExperience: Math.max(0, Math.round(entry.yearsOfExperience || 0)),
        }));
      }

      const baseSkills = targetUser.skills ?? [];
      return baseSkills.map((name) => {
        const numeric = Math.max(
          0,
          Math.round(targetUser.dailyRate || targetUser.hourlyRate || 0),
        );
        // Default to negotiable unless the user already set a positive rate.
        if (numeric > 0) {
          return {
            name,
            rate: numeric,
            rateUnit: (targetUser.dailyRate ? 'day' : 'hr') as SkillRate['rateUnit'],
            yearsOfExperience: Math.max(0, Math.round(targetUser.yearsOfExperience || 0)),
          };
        }
        return {
          name,
          rate: 0,
          rateUnit: 'negotiable' as const,
          yearsOfExperience: Math.max(0, Math.round(targetUser.yearsOfExperience || 0)),
        };
      });
    },
    [],
  );

  const [formData, setFormData] = useState({
    name: user.name || '',
    workerTagline: resolveWorkerTagline(user),
    workerBio: resolveWorkerBio(user),
    clientTagline: resolveClientTagline(user),
    clientBio: resolveClientBio(user),
    yearsOfExperience: user.yearsOfExperience || 0,
    dailyRate: user.dailyRate || user.hourlyRate || 0,
    skills: [...(user.skills || [])],
    skillsWithRates: makeInitialSkillRates(user),
    seekingSkills: resolveSeekingSkills(user),
    languages: [...(user.languages || [])],
    serviceAreas: [...(user.serviceAreas || [])],
    email: user.email || '',
    phone: user.phone || '',
    preferredPaymentMethod: (user.preferredPaymentMethod || 'gcash') as
      | 'gcash'
      | 'cash'
      | 'bank'
      | 'maya',
    contactAddress: user.contactAddress || '',
    locationCity: user.location?.city || '',
    mapLat: user.location?.lat ?? 10.3157,
    mapLng: user.location?.lng ?? 123.8854,
  });

  const [sectionOpen, setSectionOpen] = useState<Record<SectionKey, boolean>>(() => {
    const focus = initialSection ?? 'intro';
    return {
      intro: focus === 'intro',
      location: focus === 'location',
      skills: focus === 'skills',
      contact: focus === 'contact',
    };
  });

  const [areaInput, setAreaInput] = useState('');
  const [skillInput, setSkillInput] = useState('');
  const [showSkillInput, setShowSkillInput] = useState(false);
  const [langInput, setLangInput] = useState('');
  const [skillLookup, setSkillLookup] = useState('');
  const [showSkillLookup, setShowSkillLookup] = useState(false);
  const [expandedSkills, setExpandedSkills] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [skillSaveError, setSkillSaveError] = useState<string | null>(null);
  const wasOpenRef = useRef(false);

  const proAccount = isProAccount(user);
  const skillLimit = proAccount ? PRO_SKILL_CAP : FREE_SKILL_CAP;

  const [locationSuggestions, setLocationSuggestions] = useState<PlaceSuggestion[]>([]);
  const [locationSuggestBusy, setLocationSuggestBusy] = useState(false);
  const [locationFieldFocused, setLocationFieldFocused] = useState(false);
  const [reverseGeocodeBusy, setReverseGeocodeBusy] = useState(false);
  const [areaSuggestions, setAreaSuggestions] = useState<PlaceSuggestion[]>([]);
  const [areaSuggestBusy, setAreaSuggestBusy] = useState(false);
  const [areaFieldFocused, setAreaFieldFocused] = useState(false);
  const [meetupSuggestions, setMeetupSuggestions] = useState<NominatimHit[]>([]);
  const [meetupSuggestBusy, setMeetupSuggestBusy] = useState(false);
  const [meetupFieldFocused, setMeetupFieldFocused] = useState(false);
  const [detectingMeetupLocation, setDetectingMeetupLocation] = useState(false);

  useEffect(() => {
    if (!isActive) return;
    if (!initialSection && !focusField && !initialRoleTab) return;

    if (initialRoleTab === 'employer' || initialRoleTab === 'worker') {
      if (!onlyWorker && !onlyEmployer) setProfileType(initialRoleTab);
    }

    if (initialSection) {
      setSectionOpen({
        intro: initialSection === 'intro',
        location: initialSection === 'location',
        skills: initialSection === 'skills',
        contact: initialSection === 'contact',
      });
    }

    let highlightTimer: number | undefined;
    let highlighted: HTMLElement | undefined;
    const timer = window.setTimeout(() => {
      const targetId = focusField
        ? `edit-field-${focusField}`
        : initialSection
          ? `edit-section-${initialSection}`
          : null;
      if (!targetId) return;
      const el = document.getElementById(targetId);
      if (!el) return;
      // Center a specific field; align a whole section to the top.
      el.scrollIntoView({ behavior: 'smooth', block: focusField ? 'center' : 'start' });
      // Gentle pulse so the user sees exactly which field to complete.
      el.classList.remove('field-focus-highlight');
      // Reflow so re-navigating to the same field restarts the animation.
      void el.offsetWidth;
      el.classList.add('field-focus-highlight');
      highlighted = el;
      highlightTimer = window.setTimeout(() => {
        el.classList.remove('field-focus-highlight');
      }, 2400);
    }, 280);
    return () => {
      window.clearTimeout(timer);
      if (highlightTimer) window.clearTimeout(highlightTimer);
      highlighted?.classList.remove('field-focus-highlight');
    };
  }, [
    isActive,
    initialSection,
    focusField,
    initialRoleTab,
    onlyWorker,
    onlyEmployer,
  ]);

  useEffect(() => {
    if (!isActive) {
      wasOpenRef.current = false;
      return;
    }
    if (wasOpenRef.current) return;
    wasOpenRef.current = true;

    setProfileType(initialProfileType);
    setFormData({
      name: user.name || '',
      workerTagline: resolveWorkerTagline(user),
      workerBio: resolveWorkerBio(user),
      clientTagline: resolveClientTagline(user),
      clientBio: resolveClientBio(user),
      yearsOfExperience: user.yearsOfExperience || 0,
      dailyRate: user.dailyRate || user.hourlyRate || 0,
      skills: [...(user.skills || [])],
      skillsWithRates: makeInitialSkillRates(user),
      seekingSkills: resolveSeekingSkills(user),
      languages: [...(user.languages || [])],
      serviceAreas: [...(user.serviceAreas || [])],
      email: user.email || '',
      phone: user.phone || '',
      preferredPaymentMethod: (user.preferredPaymentMethod || 'gcash') as
        | 'gcash'
        | 'cash'
        | 'bank'
        | 'maya',
      contactAddress: user.contactAddress || '',
      locationCity: user.location?.city || '',
      mapLat: user.location?.lat ?? 10.3157,
      mapLng: user.location?.lng ?? 123.8854,
    });
    setAreaInput('');
    setSkillInput('');
    setLangInput('');
    setSkillLookup('');
    setShowSkillLookup(false);
    setExpandedSkills((makeInitialSkillRates(user).slice(0, 1).map((entry) => entry.name)));
    setSkillSaveError(null);
    setLocationSuggestions([]);
    setLocationFieldFocused(false);
    setAreaSuggestions([]);
    setAreaFieldFocused(false);
    setSectionOpen({
      intro: (initialSection ?? 'intro') === 'intro',
      location: initialSection === 'location',
      skills: initialSection === 'skills' || (!initialSection && initialProfileType === 'worker'),
      contact: initialSection === 'contact',
    });
  }, [isActive, user.id, user.tagline, user.workerTagline, user.clientTagline, user.bio, user.workerBio, user.clientBio, initialProfileType, initialSection, makeInitialSkillRates]);

  // Contact PII (email/phone) lives in the owner-only private subdoc (P0-1), not
  // on the user object. Load it into the form once the modal opens.
  useEffect(() => {
    if (!isActive || !user.id) return;
    let alive = true;
    getPrivateContact(user.id).then((c) => {
      if (!alive || !c) return;
      setFormData((prev) => ({
        ...prev,
        email: c.email ?? prev.email,
        phone: c.phone ?? prev.phone,
        contactAddress: c.contactAddress ?? prev.contactAddress,
      }));
    });
    return () => {
      alive = false;
    };
  }, [isActive, user.id]);

  useEffect(() => {
    const q = formData.locationCity.trim();
    if (!locationFieldFocused || q.length < 2) {
      setLocationSuggestions([]);
      return;
    }

    const id = window.setTimeout(async () => {
      setLocationSuggestBusy(true);
      try {
        const rows = await searchPhilippinePlaces(q);
        setLocationSuggestions(rows);
      } catch {
        setLocationSuggestions([]);
      } finally {
        setLocationSuggestBusy(false);
      }
    }, 320);

    return () => window.clearTimeout(id);
  }, [formData.locationCity, locationFieldFocused]);

  useEffect(() => {
    const q = areaInput.trim();
    if (!areaFieldFocused || q.length < 2 || formData.serviceAreas.length >= 3) {
      setAreaSuggestions([]);
      return;
    }

    const id = window.setTimeout(async () => {
      setAreaSuggestBusy(true);
      try {
        const rows = await searchPhilippinePlaces(q);
        setAreaSuggestions(rows);
      } catch {
        setAreaSuggestions([]);
      } finally {
        setAreaSuggestBusy(false);
      }
    }, 280);

    return () => window.clearTimeout(id);
  }, [areaInput, areaFieldFocused, formData.serviceAreas.length]);

  const handleChange = useCallback(<K extends keyof typeof formData>(field: K, value: (typeof formData)[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  useEffect(() => {
    const q = (formData.contactAddress || '').trim();
    if (!meetupFieldFocused || q.length < 2) {
      setMeetupSuggestions([]);
      return;
    }

    const id = window.setTimeout(async () => {
      setMeetupSuggestBusy(true);
      try {
        const results = await nominatimSearch(q);
        setMeetupSuggestions(results);
      } catch {
        setMeetupSuggestions([]);
      } finally {
        setMeetupSuggestBusy(false);
      }
    }, 300);

    return () => window.clearTimeout(id);
  }, [formData.contactAddress, meetupFieldFocused]);

  const detectMeetupLocation = async () => {
    setDetectingMeetupLocation(true);
    try {
      const coords = await getCurrentLocation();
      if (!coords) {
        errorToast('Location denied', 'Please enable location access in your browser.');
        return;
      }
      const result = await reverseGeocode(coords.lat, coords.lng);
      if (!result) {
        errorToast('Location failed', 'Unable to get address from coordinates. Please enter manually.');
        return;
      }
      handleChange('contactAddress', result.address);
      setMeetupFieldFocused(false);
      setMeetupSuggestions([]);
      successToast('Location detected', 'Your current location has been set as the meetup point.');
    } catch (error) {
      console.error('Location detection failed:', error);
      errorToast('Location failed', 'Unable to detect your location. Please enter manually.');
    } finally {
      setDetectingMeetupLocation(false);
    }
  };

  const skillLookupOptions = useMemo(() => {
    const q = skillLookup.trim().toLowerCase();
    if (!q) return ALL_SKILLS.slice(0, 12);
    return ALL_SKILLS.filter((skill) => skill.toLowerCase().includes(q)).slice(0, 12);
  }, [skillLookup]);

  const skillInputOptions = useMemo(() => {
    const q = skillInput.trim().toLowerCase();
    if (!q) return ALL_SKILLS.slice(0, 12);
    return ALL_SKILLS.filter((skill) => skill.toLowerCase().includes(q)).slice(0, 12);
  }, [skillInput]);

  const addSkillRate = (nameInput: string) => {
    const name = nameInput.trim();
    if (!name) return;
    if (formData.skillsWithRates.some((entry) => entry.name.toLowerCase() === name.toLowerCase())) {
      setSkillLookup('');
      setShowSkillLookup(false);
      return;
    }
    if (formData.skillsWithRates.length >= skillLimit) {
      setSkillSaveError(
        proAccount
          ? 'Maximum skills reached for this account.'
          : 'Free accounts can add up to 3 skills. Upgrade to Pro for unlimited skills.',
      );
      return;
    }
    setSkillSaveError(null);
    handleChange('skillsWithRates', [
      ...formData.skillsWithRates,
      { name, rate: 0, rateUnit: 'negotiable', yearsOfExperience: 0 },
    ]);
    setExpandedSkills((prev) => (prev.includes(name) ? prev : [...prev, name]));
    setSkillLookup('');
    setShowSkillLookup(false);
  };

  const updateSkillRateAt = (idx: number, patch: Partial<SkillRate>) => {
    handleChange(
      'skillsWithRates',
      formData.skillsWithRates.map((entry, i) => (i === idx ? { ...entry, ...patch } : entry)),
    );
  };

  const removeSkillRateAt = (idx: number) => {
    setSkillSaveError(null);
    const removedName = formData.skillsWithRates[idx]?.name;
    handleChange(
      'skillsWithRates',
      formData.skillsWithRates.filter((_, i) => i !== idx),
    );
    if (removedName) {
      setExpandedSkills((prev) => prev.filter((name) => name !== removedName));
    }
  };

  const toggleExpandedSkill = (skillName: string) => {
    setExpandedSkills((prev) =>
      prev.includes(skillName) ? prev.filter((name) => name !== skillName) : [...prev, skillName],
    );
  };

  const applyPlaceSuggestion = (s: PlaceSuggestion) => {
    setFormData((prev) => ({
      ...prev,
      locationCity: s.label,
      mapLat: s.lat,
      mapLng: s.lng,
    }));
    setLocationSuggestions([]);
    setLocationFieldFocused(false);
  };

  const handleMapPositionChange = async (lat: number, lng: number) => {
    setFormData((prev) => ({ ...prev, mapLat: lat, mapLng: lng }));
    setLocationSuggestions([]);
    setReverseGeocodeBusy(true);
    try {
      const label = await reverseGeocodePhilippines(lat, lng);
      if (label) {
        setFormData((prev) => ({ ...prev, mapLat: lat, mapLng: lng, locationCity: label }));
      }
    } catch {
      /* non-fatal */
    } finally {
      setReverseGeocodeBusy(false);
    }
  };

  const toggleSection = (key: SectionKey) => {
    setSectionOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    const isWorkerTab = profileType === 'worker';
    const professionalHeadline = (
      isWorkerTab ? formData.workerTagline : formData.clientTagline
    ).trim();
    if (!professionalHeadline) {
      errorToast(
        isWorkerTab ? 'Worker headline required' : 'Client headline required',
        isWorkerTab
          ? 'Add a professional headline for your worker profile.'
          : 'Add a headline for your hiring profile (what you hire for).',
      );
      setSectionOpen((prev) => ({ ...prev, intro: true }));
      return;
    }

    setIsSaving(true);
    try {
      const location = {
        lat: formData.mapLat,
        lng: formData.mapLng,
        city: formData.locationCity.trim() || undefined,
        address: formData.locationCity.trim() || user.location?.address,
      };

      const workerTagline = formData.workerTagline.trim();
      const workerBio = formData.workerBio.trim();
      const clientTagline = formData.clientTagline.trim();
      const clientBio = formData.clientBio.trim();

      let payload: Partial<UserProfile> = {
        name: nameLocked ? user.name : formData.name,
        email: formData.email.trim() || undefined,
        phone: formData.phone.trim() || undefined,
        location,
        workerTagline: workerTagline || undefined,
        workerBio: workerBio || undefined,
        clientTagline: clientTagline || undefined,
        clientBio: clientBio || undefined,
      };

      if (profileType === 'worker') {
        const cleanedSkillRates = formData.skillsWithRates
          .map((entry) => ({
            name: entry.name.trim(),
            rate: Math.max(0, Math.round(Number(entry.rate) || 0)),
            rateUnit: entry.rateUnit,
            yearsOfExperience: Math.max(0, Math.round(Number(entry.yearsOfExperience) || 0)),
          }))
          .filter((entry) => entry.name.length > 0);

        if (cleanedSkillRates.length === 0) {
          errorToast('Add at least 1 skill', 'Please add at least one skill with rate details.');
          setSectionOpen((prev) => ({ ...prev, skills: true }));
          setIsSaving(false);
          return;
        }

        if (cleanedSkillRates.length > skillLimit) {
          errorToast(
            'Skill limit reached',
            proAccount
              ? 'Reduce skills and try again.'
              : 'Free accounts can add up to 3 skills. Upgrade to Pro for unlimited skills.',
          );
          setSectionOpen((prev) => ({ ...prev, skills: true }));
          setIsSaving(false);
          return;
        }

        if (
          cleanedSkillRates.some(
            (entry) => entry.rateUnit !== 'negotiable' && entry.rate <= 0,
          )
        ) {
          errorToast(
            'Incomplete rates',
            'Set a rate greater than zero, or mark the skill as Negotiable.',
          );
          setSectionOpen((prev) => ({ ...prev, skills: true }));
          setIsSaving(false);
          return;
        }

        if (formData.serviceAreas.length > 3) {
          errorToast('Too many cities', 'Keep serviceable areas to 3 cities or fewer.');
          setSectionOpen((prev) => ({ ...prev, skills: true }));
          setIsSaving(false);
          return;
        }

        const derivedDailyRate = cleanedSkillRates.find((entry) => entry.rateUnit === 'day')?.rate;
        const derivedHourlyRate = cleanedSkillRates.find((entry) => entry.rateUnit === 'hr')?.rate;
        const derivedYearsOfExperience = Math.max(
          ...cleanedSkillRates.map((entry) => entry.yearsOfExperience),
        );

        payload = {
          ...payload,
          // Legacy mirrors for older consumers — worker story when saving Offer mode
          tagline: workerTagline || undefined,
          bio: workerBio || undefined,
          yearsOfExperience: derivedYearsOfExperience,
          dailyRate: derivedDailyRate,
          hourlyRate: derivedHourlyRate,
          skills: cleanedSkillRates.map((entry) => entry.name),
          skillsWithRates: cleanedSkillRates,
          languages: formData.languages,
          serviceAreas: formData.serviceAreas,
        };
      } else {
        payload = {
          ...payload,
          seekingSkills: formData.seekingSkills,
          preferredPaymentMethod: formData.preferredPaymentMethod,
          contactAddress: formData.contactAddress.trim() || undefined,
        };
        // Single-role clients: keep legacy mirrors in sync with client intro
        if (!dual) {
          payload.tagline = clientTagline || undefined;
          payload.bio = clientBio || undefined;
        }
      }

      await updateUserProfile(user.id, payload);

      if (profileType === 'worker') {
        const selectedSet = new Set(
          formData.skillsWithRates.map((entry) => entry.name.trim().toLowerCase()).filter(Boolean),
        );
        const knownSet = new Set(ALL_SKILLS.map((skill) => skill.toLowerCase()));
        const customSkills = [...selectedSet].filter((skill) => !knownSet.has(skill));
        await Promise.all(
          customSkills.map((skill) => publishSharedSkillLabel(skill, user.id).catch(() => undefined)),
        );
      }

      successToast('Profile saved', 'Synced to your profile successfully.');
      onSave(payload);
      onClose();
    } catch (error) {
      console.error('Error updating profile:', error);
      if (error instanceof NameLockedError) {
        errorToast(t('editProfile.nameLockedTitle'), t('editProfile.nameLockedBody'));
      } else {
        errorToast('Save failed', 'Please try again.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (!isActive) return null;

  const addTag = (
    list: string[],
    value: string,
    field: 'serviceAreas' | 'skills' | 'languages' | 'seekingSkills',
  ) => {
    const t = value.trim();
    if (!t || list.includes(t)) return;
    handleChange(field, [...list, t]);
  };

  const removeTag = (
    list: string[],
    item: string,
    field: 'serviceAreas' | 'skills' | 'languages' | 'seekingSkills',
  ) => {
    handleChange(
      field,
      list.filter((x) => x !== item),
    );
  };

  const addServiceableArea = (value: string) => {
    const next = value.trim();
    if (!next) return;
    if (formData.serviceAreas.some((area) => area.toLowerCase() === next.toLowerCase())) {
      setAreaInput('');
      setAreaSuggestions([]);
      setAreaFieldFocused(false);
      return;
    }
    if (formData.serviceAreas.length >= 3) {
      errorToast('3-city limit reached', 'You can add up to 3 serviceable cities.');
      return;
    }
    handleChange('serviceAreas', [...formData.serviceAreas, next]);
    setAreaInput('');
    setAreaSuggestions([]);
    setAreaFieldFocused(false);
  };

  const header = isPage ? (
    <BrandScreenHeader subtitle="Edit profile" onBack={onClose} />
  ) : (
    <div className="flex items-center justify-between px-6 py-4 border-b border-line">
      <h2 className="font-brand text-2xl font-bold text-i0">Edit Profile</h2>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close edit profile"
        className="w-11 h-11 flex items-center justify-center hover:bg-bg rounded-full transition-colors cursor-pointer"
      >
        <X className="w-5 h-5 text-i2" />
      </button>
    </div>
  );

  const panelClassName = isPage
    ? 'flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-bg font-body text-i0'
    : 'fixed inset-x-4 top-1/2 z-50 flex max-h-[85vh] w-auto -translate-y-1/2 flex-col overflow-hidden rounded-modal bg-wh font-body text-i0 shadow-toast md:inset-x-auto md:left-1/2 md:w-full md:max-w-2xl md:-translate-x-1/2';

  const panel = (
          <div data-presence="focused" className={panelClassName}>
            {header}

            {dual ? (
              <div className="px-6 pt-4 pb-2">
                <label className="block text-sm font-body font-semibold text-i0 mb-2.5">
                  Select Profile View
                </label>
                <div className="relative flex p-1 bg-i0/5 rounded-full border border-line/20 h-[44px] shrink-0">
                  {/* Sliding active highlight background */}
                  <div className="absolute inset-y-1 left-1 right-1 pointer-events-none flex" aria-hidden>
                    <motion.div
                      className="h-full bg-d60 rounded-full shadow-md"
                      style={{ width: '50%' }}
                      initial={false}
                      animate={{ x: `${(profileType === 'worker' ? 0 : 1) * 100}%` }}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setProfileType('worker')}
                    className={cn(
                      'relative z-10 flex-1 flex items-center justify-center py-2.5 rounded-full font-brand font-bold text-sm transition-colors duration-200 cursor-pointer h-full min-h-0',
                      profileType === 'worker' ? 'text-wh' : 'text-i2 hover:text-d60'
                    )}
                  >
                    Worker
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfileType('employer')}
                    className={cn(
                      'relative z-10 flex-1 flex items-center justify-center py-2.5 rounded-full font-brand font-bold text-sm transition-colors duration-200 cursor-pointer h-full min-h-0',
                      profileType === 'employer' ? 'text-wh' : 'text-i2 hover:text-d60'
                    )}
                  >
                    Hirer
                  </button>
                </div>
              </div>
            ) : null}

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <div className="flex flex-col items-center gap-2.5 pb-1">
                <button
                  type="button"
                  onClick={() => setPhotoModalOpen(true)}
                  aria-label={t('editProfile.changePhoto')}
                  className="relative rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                >
                  <Avatar src={photoURL || undefined} name={user.name} size={92} />
                  <span className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-wh bg-d60 text-wh shadow-sm">
                    <Camera className="h-4 w-4" aria-hidden />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoModalOpen(true)}
                  className="min-h-9 font-body text-sm font-bold text-d60 active:opacity-70"
                >
                  {t('editProfile.changePhoto')}
                </button>
              </div>

              <EditCollapsibleSection
                sectionKey="intro"
                icon={<User className="w-5 h-5 text-d60 shrink-0" />}
                title={
                  profileType === 'worker' ? 'Name & Worker Intro' : 'Name & Client Intro'
                }
                summary={
                  profileType === 'worker'
                    ? 'Shown on your worker profile: name, offer headline, and worker bio.'
                    : 'Shown on your client profile: name, hiring headline, and client bio.'
                }
                open={sectionOpen.intro}
                onToggle={() => toggleSection('intro')}
              >
                <div>
                  <label className="mb-2 block font-body text-sm font-semibold text-i0">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    disabled={nameLocked}
                    readOnly={nameLocked}
                    aria-readonly={nameLocked}
                    className={cn(
                      'h-12 w-full rounded-xl border border-line bg-wh pl-4.5 pr-4 font-body text-base text-i0 shadow-xs transition-all placeholder:text-i3 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60',
                      nameLocked && 'cursor-not-allowed bg-d5/40 text-i1',
                    )}
                  />
                  <p className="mt-2 font-body text-sm leading-relaxed text-i2">
                    {nameLocked
                      ? t('editProfile.nameLockedHint')
                      : t('editProfile.nameOnceHint')}
                  </p>
                </div>

                {dual ? (
                  <div className="rounded-xl border border-line bg-bg px-3.5 py-3">
                    <p className="font-body text-xs leading-relaxed text-i2">
                      Worker and client intros are separate so hirers don’t see your worker bio (and
                      vice versa). You can copy from the other role when it helps.
                    </p>
                    {(profileType === 'worker'
                      ? formData.clientTagline.trim() || formData.clientBio.trim()
                      : formData.workerTagline.trim() || formData.workerBio.trim()) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (profileType === 'worker') {
                            setFormData((prev) => ({
                              ...prev,
                              workerTagline: prev.clientTagline,
                              workerBio: prev.clientBio,
                            }));
                            successToast(
                              'Copied from Client',
                              'Worker headline and bio updated from your client intro.',
                            );
                          } else {
                            setFormData((prev) => ({
                              ...prev,
                              clientTagline: prev.workerTagline,
                              clientBio: prev.workerBio,
                            }));
                            successToast(
                              'Copied from Worker',
                              'Client headline and bio updated from your worker intro.',
                            );
                          }
                        }}
                        className="mt-2.5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-d30 bg-wh px-3.5 py-2 font-body text-sm font-bold text-d60 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                      >
                        <Copy className="h-4 w-4" aria-hidden />
                        {profileType === 'worker'
                          ? 'Copy from Client intro'
                          : 'Copy from Worker intro'}
                      </button>
                    )}
                  </div>
                ) : null}

                <div>
                  <label className="mb-2 block font-body text-sm font-semibold text-i0">
                    {profileType === 'worker'
                      ? 'Professional Headline *'
                      : 'Hiring Headline *'}
                  </label>
                  <input
                    type="text"
                    value={
                      profileType === 'worker'
                        ? formData.workerTagline
                        : formData.clientTagline
                    }
                    onChange={(e) =>
                      handleChange(
                        profileType === 'worker' ? 'workerTagline' : 'clientTagline',
                        e.target.value,
                      )
                    }
                    className="h-12 w-full rounded-xl border border-line bg-wh pl-4.5 pr-4 font-body text-base text-i0 shadow-xs transition-all placeholder:text-i3 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60"
                    placeholder={
                      profileType === 'worker'
                        ? 'e.g. Painter and Finishing Specialist'
                        : 'e.g. Looking for home cleaning help'
                    }
                  />
                </div>
                <div>
                  <label className="mb-2 block font-body text-sm font-semibold text-i0">
                    {profileType === 'worker' ? 'Worker Bio (About)' : 'Client Bio (About)'}
                  </label>
                  <textarea
                    value={profileType === 'worker' ? formData.workerBio : formData.clientBio}
                    onChange={(e) =>
                      handleChange(
                        profileType === 'worker' ? 'workerBio' : 'clientBio',
                        e.target.value,
                      )
                    }
                    rows={4}
                    className="w-full resize-none rounded-xl border border-line bg-wh p-4 font-body text-base text-i0 shadow-xs transition-all placeholder:text-i3 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60"
                    placeholder={
                      profileType === 'worker'
                        ? 'Write a brief intro about your skills and experience…'
                        : 'Write a brief intro about what you hire for and how you work with people…'
                    }
                  />
                </div>
              </EditCollapsibleSection>

              <EditCollapsibleSection
                sectionKey="skills"
                icon={<Sparkles className="w-5 h-5 text-d60 shrink-0" />}
                title={profileType === 'worker' ? 'Skills, Rates & Coverage' : 'Skills Needed'}
                summary={
                  profileType === 'worker'
                    ? 'Choose your skills here and set the rate, unit, and experience for each one.'
                    : 'Skills you are looking for or offering.'
                }
                open={sectionOpen.skills}
                onToggle={() => toggleSection('skills')}
              >
                {profileType === 'worker' ? (
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-brand text-lg font-bold text-i0">Your service lineup</p>
                        <p className="mt-1 text-sm leading-relaxed text-i2">
                          Add up to {skillLimit === PRO_SKILL_CAP ? 'unlimited' : skillLimit}{' '}
                          skills. Each one can have its own price, unit, and years of experience.
                        </p>
                      </div>
                      <span className="rounded-full bg-d70 px-3 py-2 text-sm font-bold text-wh min-h-[36px]">
                        {formData.skillsWithRates.length}/{skillLimit}
                      </span>
                    </div>

                    <div className="relative mt-4">
                      <FieldWithAddButton
                        value={skillLookup}
                        onChange={(v) => {
                          setSkillLookup(v);
                          setShowSkillLookup(true);
                        }}
                        onFocus={() => setShowSkillLookup(true)}
                        onBlur={() => window.setTimeout(() => setShowSkillLookup(false), 160)}
                        onAdd={() => addSkillRate(skillLookup)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addSkillRate(skillLookup);
                          }
                        }}
                        placeholder="Search the skills catalog or add your own"
                        aria-label="Add skill"
                      />
                      {showSkillLookup && (
                        <div className="absolute z-20 mt-1 w-full max-h-52 overflow-auto rounded-xl border border-line bg-wh shadow-lg">
                          {skillLookupOptions.map((skill) => (
                            <button
                              key={skill}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => addSkillRate(skill)}
                              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm text-i0 hover:bg-d5"
                            >
                              <span>{skill}</span>
                              <span className="text-sm text-i2">Catalog</span>
                            </button>
                          ))}
                          {skillLookup.trim().length > 1 &&
                            !skillLookupOptions.some(
                              (skill) => skill.toLowerCase() === skillLookup.trim().toLowerCase(),
                            ) && (
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => addSkillRate(skillLookup)}
                                className="w-full border-t border-line px-4 py-3 text-left text-sm font-semibold text-d60 hover:bg-d5"
                              >
                                Add custom skill: {skillLookup.trim()}
                              </button>
                            )}
                        </div>
                      )}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-i2">
                      Free accounts can add up to 3 skills. Pro accounts can add unlimited skills.
                      New custom skills are saved globally only when you save this profile.
                    </p>
                    {skillSaveError && (
                      <p className="mt-2 text-sm font-body text-neg">{skillSaveError}</p>
                    )}
                    <div className="mt-4 space-y-3 border-t border-line/60 pt-4">
                      {formData.skillsWithRates.map((entry, idx) => (
                        <div
                          key={`${entry.name}-${idx}`}
                          className="overflow-hidden rounded-2xl border border-line bg-wh"
                        >
                          <button
                            type="button"
                            onClick={() => toggleExpandedSkill(entry.name)}
                            className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors hover:bg-d5/40"
                            aria-expanded={expandedSkills.includes(entry.name)}
                          >
                            <div className="min-w-0">
                              <p className="font-brand text-[15px] font-bold leading-tight text-i0">
                                {entry.name}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                {entry.rateUnit === 'negotiable' ? (
                                  <span className="rounded-full bg-g50 px-2.5 py-1 text-xs font-bold text-wh">
                                    Negotiable
                                  </span>
                                ) : (
                                  <>
                                    <span className="rounded-full bg-d70 px-2.5 py-1 text-xs font-bold text-wh">
                                      PHP {entry.rate > 0 ? entry.rate.toLocaleString() : '0'}
                                    </span>
                                    <span className="rounded-full border border-line/70 bg-bg px-2.5 py-1 text-xs font-medium text-i2">
                                      per{' '}
                                      {entry.rateUnit === 'hr'
                                        ? 'hour'
                                        : entry.rateUnit === 'day'
                                          ? 'day'
                                          : 'project'}
                                    </span>
                                  </>
                                )}
                                <span className="rounded-full border border-line/70 bg-bg px-2.5 py-1 text-xs font-medium text-i2">
                                  {entry.yearsOfExperience || 0} years
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeSkillRateAt(idx);
                                }}
                                className="inline-flex h-7.5 w-7.5 items-center justify-center rounded-full border border-line text-i2 transition-colors hover:bg-d5"
                                aria-label={`Remove ${entry.name}`}
                              >
                                ×
                              </button>
                              <ChevronDown
                                className={cn(
                                  'h-4.5 w-4.5 shrink-0 text-i3 transition-transform duration-200',
                                  expandedSkills.includes(entry.name) ? 'rotate-180 text-d70' : ''
                                )}
                              />
                            </div>
                          </button>
                          <div
                            className={cn(
                              'grid transition-[grid-template-rows] duration-200 ease-out',
                              expandedSkills.includes(entry.name)
                                ? 'grid-rows-[1fr]'
                                : 'grid-rows-[0fr]'
                            )}
                          >
                            <div className="min-h-0 overflow-hidden">
                              <div className="grid grid-cols-1 gap-2.5 border-t border-line/60 px-3.5 pb-3.5 pt-2.5">
                                <div>
                                  <label className="mb-1.5 block text-sm font-bold uppercase tracking-wide text-i2">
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
                                        updateSkillRateAt(idx, {
                                          rate: Math.max(0, parseInt(e.target.value, 10) || 0),
                                        })
                                      }
                                      className="h-12 w-full rounded-2xl border border-line bg-wh pl-14 pr-4 text-base text-i0 shadow-xs"
                                      placeholder="0"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label className="mb-1.5 block text-sm font-bold uppercase tracking-wide text-i2">
                                    Unit
                                  </label>
                                  <div className="grid grid-cols-2 gap-2 rounded-2xl bg-bg/70 p-1">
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
                                          updateSkillRateAt(idx, {
                                            rateUnit: unit as SkillRate['rateUnit'],
                                          })
                                        }
                                        className={cn(
                                          'rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors min-h-[44px]',
                                          entry.rateUnit === unit
                                            ? 'bg-d60 text-wh shadow-sm'
                                            : 'bg-transparent text-i2 hover:bg-wh',
                                        )}
                                      >
                                        {label}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <div>
                                  <label className="mb-1.5 block text-sm font-bold uppercase tracking-wide text-i2">
                                    Experience
                                  </label>
                                  <div className="relative">
                                    <input
                                      type="number"
                                      min={0}
                                      value={entry.yearsOfExperience || ''}
                                      onChange={(e) =>
                                        updateSkillRateAt(idx, {
                                          yearsOfExperience: Math.max(
                                            0,
                                            parseInt(e.target.value, 10) || 0,
                                          ),
                                        })
                                      }
                                      className="h-12 w-full rounded-2xl border border-line bg-wh px-4 pr-16 text-base text-i0 shadow-xs"
                                      placeholder="0"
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
                  </div>
                ) : (
                  <div>
                    <label className="mb-2 block font-body text-sm font-semibold text-i0">
                      Skills needed
                    </label>
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      {formData.seekingSkills.map((s) => (
                        <span
                          key={s}
                          className="flex min-h-11 items-center gap-1.5 rounded-full border border-d30/45 bg-d5 px-4 py-2.5 font-body text-sm font-bold text-d70 shadow-xs transition-colors hover:bg-d10"
                        >
                          {s}
                          <button
                            type="button"
                            onClick={() => removeTag(formData.seekingSkills, s, 'seekingSkills')}
                            className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-sm font-semibold text-d70 transition-colors hover:bg-d60 hover:text-wh"
                            aria-label={`Remove ${s}`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="relative">
                      <FieldWithAddButton
                        value={skillInput}
                        onChange={(v) => {
                          setSkillInput(v);
                          setShowSkillInput(true);
                        }}
                        onFocus={() => setShowSkillInput(true)}
                        onBlur={() => window.setTimeout(() => setShowSkillInput(false), 180)}
                        onAdd={() => {
                          addTag(formData.seekingSkills, skillInput, 'seekingSkills');
                          setSkillInput('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addTag(formData.seekingSkills, skillInput, 'seekingSkills');
                            setSkillInput('');
                          }
                        }}
                        placeholder="Search the skills catalog or add your own"
                        aria-label="Add skill needed"
                      />
                      {showSkillInput && skillInputOptions.length > 0 && (
                        <div className="absolute z-20 mt-1 max-h-52 w-full overflow-auto rounded-xl border border-line bg-wh shadow-lg">
                          {skillInputOptions.map((skill) => (
                            <button
                              key={skill}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                addTag(formData.seekingSkills, skill, 'seekingSkills');
                                setSkillInput('');
                                setShowSkillInput(false);
                              }}
                              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm text-i0 hover:bg-d5"
                            >
                              <span>{skill}</span>
                              <span className="text-sm text-i2">Catalog</span>
                            </button>
                          ))}
                          {skillInput.trim().length > 1 &&
                            !skillInputOptions.some(
                              (skill) => skill.toLowerCase() === skillInput.trim().toLowerCase(),
                            ) && (
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  addTag(formData.seekingSkills, skillInput, 'seekingSkills');
                                  setSkillInput('');
                                  setShowSkillInput(false);
                                }}
                                className="w-full border-t border-line px-4 py-3 text-left text-sm font-semibold text-d60 hover:bg-d5"
                              >
                                Add custom skill: {skillInput.trim()}
                              </button>
                            )}
                        </div>
                      )}
                    </div>
                    <p className="mt-2 font-body text-xs text-i2">
                      Type and press Enter (or tap Add). These stay separate from your worker skills.
                    </p>
                  </div>
                )}

                {profileType === 'worker' && (
                  <>
                    <div className="mt-5 border-t border-line/60 pt-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <label className="block text-sm font-body font-semibold text-i0">
                            Serviceable Areas
                          </label>
                          <p className="mt-1 text-sm leading-relaxed text-i2">
                            Location-aware coverage, limited to up to 3 cities.
                          </p>
                        </div>
                        <span className="rounded-full bg-bg px-3 py-2 text-sm font-semibold text-i2 min-h-[36px]">
                          {formData.serviceAreas.length}/3
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {formData.serviceAreas.map((s) => (
                          <span
                            key={s}
                            className="px-3 py-1 bg-d5 border border-d30/45 text-d70 rounded-full text-xs font-body font-bold flex items-center gap-1.5 shadow-xs transition-colors hover:bg-d10"
                          >
                            {s}
                            <button
                              type="button"
                              onClick={() => removeTag(formData.serviceAreas, s, 'serviceAreas')}
                              className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-d60 hover:text-wh text-d70 transition-colors cursor-pointer text-sm font-semibold"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="relative mt-3">
                        <FieldWithAddButton
                          value={areaInput}
                          onChange={setAreaInput}
                          onFocus={() => setAreaFieldFocused(true)}
                          onBlur={() => window.setTimeout(() => setAreaFieldFocused(false), 160)}
                          onAdd={() => addServiceableArea(areaInput)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addServiceableArea(areaInput);
                            }
                          }}
                          disabled={formData.serviceAreas.length >= 3}
                          busy={areaSuggestBusy}
                          placeholder={
                            formData.serviceAreas.length >= 3
                              ? 'Maximum of 3 cities added'
                              : 'Search city or municipality'
                          }
                          aria-label="Add serviceable area"
                        />
                        {areaFieldFocused && areaSuggestions.length > 0 && formData.serviceAreas.length < 3 && (
                          <div className="absolute z-20 mt-1 max-h-52 w-full overflow-auto rounded-xl border border-line bg-wh shadow-lg">
                            {areaSuggestions
                              .filter(
                                (suggestion) =>
                                  !formData.serviceAreas.some(
                                    (area) =>
                                      area.toLowerCase() === suggestion.label.trim().toLowerCase(),
                                  ),
                              )
                              .slice(0, 8)
                              .map((suggestion) => (
                                <button
                                  key={`${suggestion.lat},${suggestion.lng}-${suggestion.label}`}
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => addServiceableArea(suggestion.label)}
                                  className="flex w-full items-center gap-2.5 px-4 py-3 text-left text-sm text-i0 hover:bg-d5"
                                >
                                  <MapPin className="h-4 w-4 shrink-0 text-d60" />
                                  <span>{suggestion.label}</span>
                                </button>
                              ))}
                          </div>
                        )}
                      </div>
                      <p className="mt-2 font-body text-xs text-i2">
                        Choose the cities you can actively serve.
                      </p>
                    </div>

                    <div className="mt-4 border-t border-line/60 pt-4">
                      <label className="mb-2 block font-body text-sm font-semibold text-i0">
                        Languages
                      </label>
                      <div className="mb-3 flex flex-wrap gap-1.5">
                        {formData.languages.map((s) => (
                          <span
                            key={s}
                            className="flex min-h-11 items-center gap-1.5 rounded-full border border-d30/45 bg-d5 px-4 py-2.5 font-body text-sm font-bold text-d70 shadow-xs transition-colors hover:bg-d10"
                          >
                            {s}
                            <button
                              type="button"
                              onClick={() => removeTag(formData.languages, s, 'languages')}
                              className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-sm font-semibold text-d70 transition-colors hover:bg-d60 hover:text-wh"
                              aria-label={`Remove ${s}`}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                      <FieldWithAddButton
                        value={langInput}
                        onChange={setLangInput}
                        onAdd={() => {
                          addTag(formData.languages, langInput, 'languages');
                          setLangInput('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addTag(formData.languages, langInput, 'languages');
                            setLangInput('');
                          }
                        }}
                        placeholder="Type language name…"
                        aria-label="Add language"
                      />
                      <p className="mt-2 font-body text-xs text-i2">
                        Type and press Enter (or tap Add).
                      </p>
                    </div>
                  </>
                )}
              </EditCollapsibleSection>

              {/*
                Location is a single shared field (formData.locationCity), so it's
                shown for BOTH roles — the client "Service city" completion step
                deep-links here, and hiding it in employer mode broke that scroll/
                highlight for dual-role users.
              */}
              {(
                <EditCollapsibleSection
                  sectionKey="location"
                  icon={<MapPin className="w-5 h-5 text-d60 shrink-0" />}
                  title="Profile Location"
                  summary="Search by city name or drag the map pin to set coordinates."
                  open={sectionOpen.location}
                  onToggle={() => toggleSection('location')}
                >
                  <div className="relative">
                    <label className="flex items-center gap-2 font-body font-semibold text-i0 mb-2 text-sm">
                      <MapPin className="h-4 w-4 text-d60" aria-hidden />
                      City / Area
                    </label>
                    <input
                      type="text"
                      autoComplete="off"
                      value={formData.locationCity}
                      onChange={(e) => handleChange('locationCity', e.target.value)}
                      onFocus={() => setLocationFieldFocused(true)}
                      onBlur={() => window.setTimeout(() => setLocationFieldFocused(false), 180)}
                      className="w-full pl-4.5 pr-4 h-12 border border-line rounded-2xl font-body text-base text-i0 bg-wh shadow-xs focus:ring-4 focus:ring-d60/15 focus:border-d60 transition-all placeholder:text-i3"
                      placeholder="e.g., Cebu City (suggestions show as you type)"
                    />
                    {(locationSuggestBusy || locationSuggestions.length > 0) &&
                      locationFieldFocused && (
                        <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-48 overflow-auto rounded-modal border border-line bg-wh shadow-toast">
                          {locationSuggestBusy ? (
                            <div className="flex items-center gap-2 px-3 py-2.5 font-body text-sm text-i2">
                              <Loader className="h-4 w-4 animate-spin text-d60" />
                              Searching...
                            </div>
                          ) : (
                            <ul className="py-1">
                              {locationSuggestions.map((s) => (
                                <li key={`${s.lat},${s.lng}-${s.label}`}>
                                  <button
                                    type="button"
                                    className="w-full px-4 py-2.5 text-left font-body text-sm text-i0 hover:bg-d5 transition-colors cursor-pointer"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => applyPlaceSuggestion(s)}
                                  >
                                    {s.label}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                  </div>

                  <div className="relative">
                    {reverseGeocodeBusy ? (
                      <div className="mb-2 flex items-center gap-2 font-body text-sm text-i2">
                        <Loader className="h-4 w-4 animate-spin text-d60" />
                        Fetching place name from pin...
                      </div>
                    ) : null}
                    <LocationMapPreview
                      lat={formData.mapLat}
                      lng={formData.mapLng}
                      height={220}
                      onPositionChange={(lat, lng) => void handleMapPositionChange(lat, lng)}
                    />
                  </div>
                </EditCollapsibleSection>
              )}

              <EditCollapsibleSection
                sectionKey="contact"
                icon={<Phone className="w-5 h-5 text-d60 shrink-0" />}
                title="Personal Contact"
                summary="Email and mobile stay private until you mutually match."
                open={sectionOpen.contact}
                onToggle={() => toggleSection('contact')}
              >
                <div>
                  <label className="block text-sm font-body font-semibold text-i0 mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    className="w-full pl-4.5 pr-4 h-12 border border-line rounded-2xl font-body text-base text-i0 bg-wh shadow-xs focus:ring-4 focus:ring-d60/15 focus:border-d60 transition-all placeholder:text-i3"
                    placeholder="e.g. juan.delacruz@email.com"
                  />
                </div>
                <div id="edit-field-phone">
                  <label className="block text-sm font-body font-semibold text-i0 mb-2">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    className="w-full pl-4.5 pr-4 h-12 border border-line rounded-2xl font-body text-base text-i0 bg-wh shadow-xs focus:ring-4 focus:ring-d60/15 focus:border-d60 transition-all placeholder:text-i3"
                    placeholder="e.g. +639123456789"
                  />
                </div>
                {profileType === 'employer' && !onlyWorker && (
                  <>
                    <div id="edit-field-payment">
                      <label className="block text-sm font-body font-semibold text-i0 mb-2">
                        Preferred Payment Method
                      </label>
                      <select
                        value={formData.preferredPaymentMethod}
                        onChange={(e) =>
                          handleChange(
                            'preferredPaymentMethod',
                            e.target.value as (typeof formData)['preferredPaymentMethod'],
                          )
                        }
                        className="w-full px-4.5 h-12 border border-line rounded-2xl font-body text-base text-i0 bg-wh shadow-xs focus:ring-4 focus:ring-d60/15 focus:border-d60 transition-all cursor-pointer"
                      >
                        <option value="gcash">GCash</option>
                        <option value="cash">Cash</option>
                        <option value="bank">Bank transfer</option>
                        <option value="maya">Maya</option>
                      </select>
                    </div>
                    <div id="edit-field-address" className="relative">
                      <label className="block text-sm font-body font-semibold text-i0 mb-2">
                        Meet-up location / address (optional)
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={formData.contactAddress || ''}
                          onChange={(e) => handleChange('contactAddress', e.target.value)}
                          onFocus={() => setMeetupFieldFocused(true)}
                          onBlur={() => window.setTimeout(() => setMeetupFieldFocused(false), 180)}
                          className="w-full pl-4.5 pr-24 h-12 border border-line rounded-2xl font-body text-base text-i0 bg-wh shadow-xs focus:ring-4 focus:ring-d60/15 focus:border-d60 transition-all placeholder:text-i3"
                          placeholder="e.g., Barangay Lahug, Cebu City"
                        />
                        <button
                          type="button"
                          onClick={detectMeetupLocation}
                          disabled={detectingMeetupLocation}
                          className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-xl bg-d5 hover:bg-d10 text-d70 transition-colors disabled:opacity-50 min-h-[44px]"
                          title="Detect current location"
                        >
                          {detectingMeetupLocation ? (
                            <Loader className="w-4 h-4 animate-spin" />
                          ) : (
                            <Crosshair className="w-4 h-4" />
                          )}
                        </button>
                        {meetupSuggestBusy && !detectingMeetupLocation ? (
                          <div className="pointer-events-none absolute right-16 top-1/2 -translate-y-1/2">
                            <Loader className="h-4 w-4 animate-spin text-d60" />
                          </div>
                        ) : null}
                        {meetupFieldFocused && meetupSuggestions.length > 0 && (
                          <div className="absolute z-20 mt-1 w-full max-h-52 overflow-auto rounded-2xl border border-line bg-wh shadow-lg">
                            {meetupSuggestions.map((hit, idx) => (
                              <button
                                key={`${hit.lat}-${hit.lng}-${idx}`}
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  handleChange('contactAddress', hit.displayName || 'Unknown');
                                  setMeetupFieldFocused(false);
                                  setMeetupSuggestions([]);
                                }}
                                className="flex w-full items-start gap-3 border-b border-line/30 px-4 py-3 text-left transition-colors hover:bg-d5/40 last:border-0"
                              >
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-d60" />
                                <div className="min-w-0">
                                  <p className="font-body text-sm font-semibold text-i0 leading-snug">
                                    {hit.displayName.split(',')[0] || 'Unknown'}
                                  </p>
                                  <p className="mt-0.5 font-body text-xs text-i2 leading-snug">
                                    {hit.displayName || 'No address'}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </EditCollapsibleSection>
            </div>

            <div className="flex gap-3 border-t border-line bg-wh px-6 py-4 pb-safe">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-12 bg-wh border border-line text-i1 font-body font-semibold text-base rounded-2xl hover:bg-bg/50 transition-colors cursor-pointer"
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={isSaving}
                className={cn(
                  'flex-1 h-12 text-wh font-brand font-bold text-base rounded-2xl hover:shadow-lg transition-all flex items-center justify-center gap-2 active:scale-[0.98] shadow-md disabled:opacity-50 cursor-pointer border-2',
                  isPage
                    ? 'border-a50 bg-a50'
                    : 'border-d60 bg-d60',
                )}
              >
                {isSaving ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save
                  </>
                )}
              </button>
            </div>
          </div>
  );

  const photoModal = (
    <PhotoUploadModal
      isOpen={photoModalOpen}
      userId={user.id}
      onClose={() => setPhotoModalOpen(false)}
      onPhotoUploaded={(url) => {
        setPhotoURL(url);
        setPhotoModalOpen(false);
      }}
    />
  );

  if (isPage) {
    return (
      <div className="fixed inset-0 z-40 flex h-dvh flex-col bg-bg">
        {panel}
        {photoModal}
      </div>
    );
  }

  return (
    <AnimatePresence>
      {isOpen ? (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-i0"
          />
          {panel}
          {photoModal}
        </>
      ) : null}
    </AnimatePresence>
  );
};
