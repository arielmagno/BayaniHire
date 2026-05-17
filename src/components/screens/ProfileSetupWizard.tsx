/**
 * ProfileSetupWizard — onboarding for community workers & hirers (no corporate company step).
 */

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Camera, CheckCircle, User } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type { AccountType, UserProfile } from '../../types/matching';
import { reverseGeocodePhilippines, searchPhilippinePlaces, type PlaceSuggestion } from '../../lib/phLocationSearch';
import { uploadProfilePhoto } from '../../lib/userAPI';
import { fetchSkillTagsFromFirestore } from '../../lib/skillTaxonomy';
import { LocationMapPreview } from '../ui/LocationMapPreview';

interface ProfileSetupWizardProps {
  accountType: AccountType | 'both';
  userId: string;
  initialName?: string;
  initialEmail?: string;
  initialPhotoURL?: string;
  onComplete: (profileData: Partial<UserProfile>) => Promise<void>;
  onDeferSetup?: () => Promise<void>;
}

type Step =
  | 'photo'
  | 'basic'
  | 'location'
  | 'skills'
  | 'serviceAreas'
  | 'rate'
  | 'employerContact';

export const ProfileSetupWizard: React.FC<ProfileSetupWizardProps> = ({
  accountType,
  userId,
  initialName = '',
  initialPhotoURL,
  onComplete,
  onDeferSetup,
}) => {
  const [currentStep, setCurrentStep] = useState<Step>('photo');
  const [loading, setLoading] = useState(false);
  const [deferLoading, setDeferLoading] = useState(false);

  const [photoURL, setPhotoURL] = useState(initialPhotoURL || '');
  const [name, setName] = useState(initialName);
  const [tagline, setTagline] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState({
    city: '',
    lat: 10.3157,
    lng: 123.8854,
  });
  const [skills, setSkills] = useState<string[]>([]);
  const [serviceAreas, setServiceAreas] = useState<string[]>([]);
  const [dailyRateMode, setDailyRateMode] = useState<'fixed' | 'flexible'>('fixed');
  const [dailyRate, setDailyRate] = useState('');
  const [dailyRateMax, setDailyRateMax] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('');
  const [employerPhone, setEmployerPhone] = useState('');
  const [employerPayment, setEmployerPayment] = useState<'gcash' | 'cash' | 'bank' | 'maya'>(
    'gcash',
  );
  const [employerMeetArea, setEmployerMeetArea] = useState('');

  const isWorker = accountType === 'freelancer' || accountType === 'both';
  const isEmployer = accountType === 'hiring-manager' || accountType === 'both';

  const getStepFlow = (): Step[] => {
    const base: Step[] = ['photo', 'basic', 'location'];
    if (isWorker && isEmployer) {
      return [...base, 'skills', 'rate', 'employerContact'];
    }
    if (isWorker) {
      return [...base, 'skills', 'rate'];
    }
    return [...base, 'employerContact'];
  };

  const steps = getStepFlow();
  const currentStepIndex = steps.indexOf(currentStep);
  const progress = ((currentStepIndex + 1) / steps.length) * 100;

  const handleNext = () => {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < steps.length) {
      setCurrentStep(steps[nextIndex]);
    } else {
      void handleComplete();
    }
  };

  const handleBack = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setCurrentStep(steps[prevIndex]);
    }
  };

  const handleDeferToApp = async () => {
    if (!onDeferSetup) return;
    setDeferLoading(true);
    try {
      await onDeferSetup();
    } finally {
      setDeferLoading(false);
    }
  };

  const handleComplete = async () => {
    setLoading(true);
    try {
      const profileData: Partial<UserProfile> = {
        id: userId,
        name,
        photoURL: photoURL || undefined,
        bio,
        tagline: tagline.trim() || undefined,
        location: {
          lat: location.lat,
          lng: location.lng,
          city: location.city.trim() || undefined,
          address: location.city.trim() || undefined,
        },
        accountType: accountType === 'both' ? 'freelancer' : accountType,
        createdAt: new Date(),
        profileSetupDeferred: false,
      };

      if (accountType === 'both') {
        profileData.type = 'both';
      } else if (accountType === 'hiring-manager') {
        profileData.type = 'client';
      } else {
        profileData.type = 'worker';
      }

      if (isWorker) {
        profileData.skills = skills;
        profileData.serviceAreas = serviceAreas.length ? serviceAreas : undefined;
        profileData.dailyRateMode = dailyRateMode;
        if (dailyRateMode === 'fixed') {
          profileData.dailyRate = dailyRate.trim() ? parseFloat(dailyRate) : undefined;
        } else {
          profileData.dailyRate = dailyRate.trim() ? parseFloat(dailyRate) : undefined;
          profileData.dailyRateMax = dailyRateMax.trim() ? parseFloat(dailyRateMax) : undefined;
        }
        profileData.yearsOfExperience = yearsOfExperience ? parseInt(yearsOfExperience, 10) : undefined;
      }

      if (isEmployer) {
        profileData.phone = employerPhone.trim() || undefined;
        profileData.preferredPaymentMethod = employerPayment;
        profileData.contactAddress = employerMeetArea.trim() || undefined;
      }

      await onComplete(profileData);
    } catch (error) {
      console.error('Profile setup failed:', error);
      alert('Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const canProceed = (): boolean => {
    switch (currentStep) {
      case 'photo':
        return true;
      case 'basic':
        return name.trim().length > 0 && bio.trim().length >= 20;
      case 'location':
        return location.city.trim().length > 0;
      case 'skills':
        return skills.length >= 1;
      case 'rate':
        if (dailyRateMode === 'fixed') {
          return dailyRate.trim().length > 0 && parseFloat(dailyRate) > 0;
        }
        {
          const lo = parseFloat(dailyRate);
          const hi = parseFloat(dailyRateMax);
          return Number.isFinite(lo) && Number.isFinite(hi) && lo > 0 && hi > lo;
        }
      case 'employerContact':
        return employerPhone.trim().length >= 10;
      default:
        return false;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-d5/40 via-bg to-bg flex flex-col">
      <div className="bg-gradient-to-br from-d5 via-wh to-g10/30 border-b border-line px-6 py-5">
        <div className="flex items-center justify-between mb-3">
          {currentStepIndex > 0 ? (
            <button
              type="button"
              onClick={handleBack}
              className="w-9 h-9 rounded-full bg-wh border border-line hover:bg-d5 flex items-center justify-center transition-colors shadow-sm"
            >
              <ArrowLeft size={18} className="text-i0" />
            </button>
          ) : (
            <div className="w-9" />
          )}
          <h1 className="font-brand font-extrabold text-[clamp(1.15rem,3.5vw,1.35rem)] text-i0 tracking-tight">
            Setup profile
          </h1>
          <div className="w-9" />
        </div>
        <div className="w-full h-2 bg-bg rounded-full overflow-hidden border border-line/80">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.35, ease: [0.34, 1.26, 0.64, 1] }}
            className="h-full bg-gradient-to-r from-d60 to-d50 rounded-full"
          />
        </div>
        <p className="text-center font-body text-xs font-semibold text-i2 mt-2.5">
          Hakbang {currentStepIndex + 1} / {steps.length}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="p-6"
          >
            {currentStep === 'photo' && (
              <PhotoStep userId={userId} photoURL={photoURL} setPhotoURL={setPhotoURL} />
            )}
            {currentStep === 'basic' && (
              <BasicInfoStep
                name={name}
                setName={setName}
                tagline={tagline}
                setTagline={setTagline}
                bio={bio}
                setBio={setBio}
              />
            )}
            {currentStep === 'location' && (
              <LocationStep
                location={location}
                setLocation={setLocation}
                serviceAreas={serviceAreas}
                setServiceAreas={setServiceAreas}
              />
            )}
            {currentStep === 'skills' && <SkillsStep skills={skills} setSkills={setSkills} />}
            {currentStep === 'rate' && (
              <RateStep
                dailyRateMode={dailyRateMode}
                setDailyRateMode={setDailyRateMode}
                dailyRate={dailyRate}
                setDailyRate={setDailyRate}
                dailyRateMax={dailyRateMax}
                setDailyRateMax={setDailyRateMax}
                yearsOfExperience={yearsOfExperience}
                setYearsOfExperience={setYearsOfExperience}
              />
            )}
            {currentStep === 'employerContact' && (
              <EmployerContactStep
                phone={employerPhone}
                setPhone={setEmployerPhone}
                payment={employerPayment}
                setPayment={setEmployerPayment}
                meetArea={employerMeetArea}
                setMeetArea={setEmployerMeetArea}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="p-6 bg-wh border-t border-line space-y-3">
        <button
          type="button"
          onClick={handleNext}
          disabled={!canProceed() || loading}
          className="w-full bg-a50 hover:bg-a60 disabled:bg-i3 disabled:cursor-not-allowed text-wh font-body font-bold text-base rounded-2xl py-4 flex items-center justify-center gap-2 shadow-lg transition-colors"
        >
          {loading ? (
            <>
              <div className="w-5 h-5 border-2 border-wh/30 border-t-wh rounded-full animate-spin" />
              <span>Sine-save...</span>
            </>
          ) : currentStepIndex === steps.length - 1 ? (
            <>
              <span>Tapusin ang setup</span>
              <CheckCircle size={20} strokeWidth={2.5} />
            </>
          ) : (
            <>
              <span>Magpatuloy</span>
              <ArrowRight size={20} strokeWidth={2.5} />
            </>
          )}
        </button>

        {onDeferSetup ? (
          <button
            type="button"
            onClick={() => void handleDeferToApp()}
            disabled={deferLoading || loading}
            className="w-full text-center font-body text-sm text-d60 hover:text-d70 font-semibold transition-colors disabled:opacity-50 py-2"
          >
            {deferLoading ? 'Binubuksan ang app…' : 'Tumuloy sa app · laktawan muna ang setup'}
          </button>
        ) : null}
      </div>
    </div>
  );
};

const PhotoStep: React.FC<{
  userId: string;
  photoURL: string;
  setPhotoURL: (url: string) => void;
}> = ({ userId, photoURL, setPhotoURL }) => {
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
      alert('Di na-upload ang litrato. Subukan muli.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto">
      <motion.p
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="font-brand font-extrabold text-[clamp(1.75rem,6vw,2.75rem)] leading-[1.05] tracking-tight text-i0 mb-3"
      >
        Lagi kang handang mangilala
      </motion.p>
      <p className="font-body text-base text-i2 mb-10 leading-relaxed max-w-[28ch]">
        Mag-upload ng larawan — mas mabilis makilala ng komunidad kapag may mukha.
      </p>
      <div className="flex flex-col items-center">
        <div className="relative mb-8">
          {photoURL ? (
            <img
              src={photoURL}
              alt=""
              className="w-40 h-40 rounded-full object-cover border-4 border-d60 shadow-lg ring-4 ring-g10/60"
            />
          ) : (
            <motion.div
              layout
              className="w-40 h-40 rounded-full bg-gradient-to-br from-d10 via-wh to-a10 flex items-center justify-center border-4 border-dashed border-d60 shadow-inner"
            >
              <User size={56} strokeWidth={1.5} className="text-d60" />
            </motion.div>
          )}
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="absolute bottom-0 right-0 w-12 h-12 bg-a50 hover:bg-a60 rounded-full flex items-center justify-center shadow-xl border-2 border-wh disabled:opacity-60 transition-colors"
            aria-label="Pumili ng larawan"
          >
            {uploading ? (
              <div className="w-5 h-5 border-2 border-wh/30 border-t-wh rounded-full animate-spin" />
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
        <p className="font-body text-sm text-i3 text-center max-w-xs">
          Mga suportadong file: JPG, PNG, WebP. Opsyonal ito — puwede kang magpatuloy at magdagdag mamaya.
        </p>
      </div>
    </div>
  );
};

const BasicInfoStep: React.FC<{
  name: string;
  setName: (value: string) => void;
  tagline: string;
  setTagline: (value: string) => void;
  bio: string;
  setBio: (value: string) => void;
}> = ({ name, setName, tagline, setTagline, bio, setBio }) => (
  <div className="max-w-lg mx-auto">
    <h2 className="font-brand font-extrabold text-[clamp(1.65rem,5.5vw,2.35rem)] leading-tight text-i0 mb-3">
      Kilalanin ka namin
    </h2>
    <p className="font-body text-base text-i2 mb-9 leading-relaxed">
      Ilarawan ang sarili — komyunidad ito, hindi korporasyon.
    </p>
    <div className="space-y-6">
      <div>
        <label className="block font-body text-sm font-bold text-i0 mb-2">Buong pangalan *</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Hal. Maria Santos"
          className="w-full px-4 py-3.5 bg-wh border-2 border-line rounded-2xl font-body text-base text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none shadow-sm"
        />
      </div>
      <div>
        <label className="block font-body text-sm font-bold text-i0 mb-2">Tagline (opsyonal)</label>
        <input
          type="text"
          value={tagline}
          onChange={(e) => setTagline(e.target.value)}
          placeholder="Maikling banat — hal. Maingat na plomero sa Cebu"
          className="w-full px-4 py-3.5 bg-wh border-2 border-line rounded-2xl font-body text-base text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none shadow-sm"
        />
      </div>
      <div>
        <label className="block font-body text-sm font-bold text-i0 mb-2">Tungkol sa iyo (min 20) *</label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Ano ang inaalok mo o hinahanap mo? Paano ka makakatulong?"
          rows={5}
          className="w-full px-4 py-3.5 bg-wh border-2 border-line rounded-2xl font-body text-base text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none resize-none shadow-sm"
        />
        <p className="font-body text-xs text-i3 mt-1">{bio.length}/20 minimum</p>
      </div>
    </div>
  </div>
);

const LocationStep: React.FC<{
  location: { city: string; lat: number; lng: number };
  setLocation: React.Dispatch<React.SetStateAction<{ city: string; lat: number; lng: number }>>;
  serviceAreas: string[];
  setServiceAreas: React.Dispatch<React.SetStateAction<string[]>>;
}> = ({ location, setLocation, serviceAreas, setServiceAreas }) => {
  const [query, setQuery] = useState(location.city);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [reverseBusy, setReverseBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [areaInput, setAreaInput] = useState('');
  const blurTimer = useRef<number | null>(null);
  const reverseTimer = useRef<number | null>(null);

  useEffect(() => {
    setQuery(location.city);
  }, [location.city]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }

    const t = window.setTimeout(() => {
      void (async () => {
        setSearching(true);
        const rows = await searchPhilippinePlaces(q);
        setSuggestions(rows);
        setSearching(false);
        setOpen(rows.length > 0);
      })();
    }, 380);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    return () => {
      if (reverseTimer.current) window.clearTimeout(reverseTimer.current);
    };
  }, []);

  const addServiceArea = () => {
    const t = areaInput.trim();
    if (t && !serviceAreas.includes(t)) {
      setServiceAreas([...serviceAreas, t]);
    }
    setAreaInput('');
  };

  const removeServiceArea = (x: string) => setServiceAreas(serviceAreas.filter((y) => y !== x));

  const applyMapCoordinates = (lat: number, lng: number) => {
    setLocation((prev) => ({ ...prev, lat, lng }));
    if (reverseTimer.current) window.clearTimeout(reverseTimer.current);
    setReverseBusy(true);
    reverseTimer.current = window.setTimeout(() => {
      void (async () => {
        try {
          const label = await reverseGeocodePhilippines(lat, lng);
          const resolved =
            label?.trim() ||
            'Hindi mahanap ang address — pumili mula sa hanap sa itaas o i-drag ang pin sa lokal na landmark.';
          setLocation((prev) => ({ ...prev, lat, lng, city: resolved }));
          setQuery(resolved);
        } finally {
          setReverseBusy(false);
        }
      })();
    }, 420);
  };

  const selectPlace = (place: PlaceSuggestion) => {
    if (reverseTimer.current) window.clearTimeout(reverseTimer.current);
    const cityPrimary = place.label.split(',')[0]?.trim() || place.label;
    setReverseBusy(false);
    setLocation({
      city: place.label.trim() || cityPrimary,
      lat: place.lat,
      lng: place.lng,
    });
    setQuery(place.label.trim() || cityPrimary);
    setOpen(false);
  };

  return (
    <div className="max-w-lg mx-auto">
      <h2 className="font-brand font-extrabold text-[clamp(1.65rem,5.5vw,2.35rem)] leading-tight tracking-tight text-i0 mb-3">
        Saang lugar ka?
      </h2>
      <p className="font-body text-base text-i2 mb-6 leading-relaxed">
        Hanap sa listahan — awtomatikong sumasama ang pin sa mapa. Kung i-drag o i-tap mo ang pin, awtomatik
        rin ang teksto batay sa pin.
      </p>
      <div className="space-y-4 relative">
        <div>
          <label className="block font-body text-sm font-bold text-i0 mb-2">
            Lungsod / lugar *
          </label>
          <input
            type="text"
            value={query}
            autoComplete="off"
            onChange={(e) => {
              const v = e.target.value;
              setQuery(v);
              setLocation((prev) => ({ ...prev, city: v }));
            }}
            onFocus={() => {
              if (blurTimer.current) window.clearTimeout(blurTimer.current);
              if (suggestions.length > 0) setOpen(true);
            }}
            onBlur={() => {
              blurTimer.current = window.setTimeout(() => setOpen(false), 180);
            }}
            placeholder="Hal. Cebu City · may auto-complete"
            className="w-full px-4 py-3.5 bg-wh border-2 border-line rounded-2xl font-body text-base text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none shadow-sm"
          />
          {reverseBusy ? (
            <p className="text-xs text-d60 font-body font-semibold mt-1">Kinukuha ang lugar sa mapa...</p>
          ) : searching ? (
            <p className="text-xs text-i3 font-body mt-1">Naghahanap...</p>
          ) : (
            suggestions.length === 0 &&
            query.trim().length >= 2 && (
              <p className="text-xs text-i3 font-body mt-1">Walang tugma — subukan ang ibang spelling.</p>
            )
          )}
          {open && suggestions.length > 0 ? (
            <ul className="absolute z-30 left-0 right-0 mt-2 max-h-56 overflow-y-auto bg-wh border-2 border-line rounded-xl shadow-xl">
              {suggestions.map((s, idx) => (
                <li key={`${s.label}-${idx}`}>
                  <button
                    type="button"
                    className="w-full text-left px-4 py-3 text-sm font-body text-i0 hover:bg-d5 border-b border-line last:border-b-0"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => selectPlace(s)}
                  >
                    {s.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <LocationMapPreview
          lat={location.lat}
          lng={location.lng}
          height={240}
          onPositionChange={applyMapCoordinates}
        />

        <div className="border-t border-line pt-5 mt-2">
          <h3 className="font-body text-sm font-bold text-i0 mb-1">
            Mga lugar na pinaglilingkuran <span className="text-i3 font-semibold">(opsyonal)</span>
          </h3>
          <p className="font-body text-xs text-i2 mb-3 leading-relaxed">
            Hal. siyudad, munisipyo, o mga karatig-lugar kung saan ka open magtrabaho.
          </p>
          {serviceAreas.length > 0 ? (
            <div className="flex flex-wrap gap-2 mb-3">
              {serviceAreas.map((t) => (
                <div
                  key={t}
                  className="bg-d10 text-d70 border border-d30 px-3 py-1.5 rounded-full font-body text-sm font-semibold flex items-center gap-2"
                >
                  <span>{t}</span>
                  <button type="button" onClick={() => removeServiceArea(t)} className="hover:text-neg">
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : null}
          <div className="flex gap-2">
            <input
              type="text"
              value={areaInput}
              onChange={(e) => setAreaInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addServiceArea();
                }
              }}
              placeholder="Hal. Mandaue, Lapu-Lapu — Enter"
              className="flex-1 px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
            />
            <button
              type="button"
              onClick={addServiceArea}
              className="px-4 bg-d60 hover:bg-d70 text-wh font-body font-semibold text-sm rounded-xl transition-colors shrink-0"
            >
              Add
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const SkillsStep: React.FC<{
  skills: string[];
  setSkills: (skills: string[]) => void;
}> = ({ skills, setSkills }) => {
  const [inputValue, setInputValue] = useState('');
  const [presetSkills, setPresetSkills] = useState<string[]>([]);
  const [presetsLoading, setPresetsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void fetchSkillTagsFromFirestore().then((tags) => {
      if (!cancelled) {
        setPresetSkills(tags);
        setPresetsLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const addSkill = (skill: string) => {
    const t = skill.trim();
    if (t && !skills.includes(t)) {
      setSkills([...skills, t]);
    }
    setInputValue('');
  };
  const removeSkill = (skill: string) => {
    setSkills(skills.filter((s) => s !== skill));
  };
  return (
    <div className="max-w-md mx-auto">
      <h2 className="font-brand font-bold text-2xl text-i0 mb-2">Ano ang kaya mo?</h2>
      <p className="font-body text-sm text-i2 mb-8 leading-relaxed">
        Pumili mula sa listahan o magdagdag ng sariling skill — kahit isa lang para makapagpatuloy.
      </p>
      {skills.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-5">
          {skills.map((skill) => (
            <div
              key={skill}
              className="bg-d60 text-wh px-3 py-1.5 rounded-full font-body text-sm font-semibold flex items-center gap-2"
            >
              <span>{skill}</span>
              <button type="button" onClick={() => removeSkill(skill)} className="hover:opacity-70">
                ×
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="mb-5">
        <label className="block font-body text-sm font-semibold text-i0 mb-2">Idagdag</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addSkill(inputValue);
              }
            }}
            placeholder="Sariling skill — I-type at Enter"
            className="flex-1 px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => addSkill(inputValue)}
            className="px-5 bg-d60 hover:bg-d70 text-wh font-body font-semibold text-sm rounded-xl transition-colors"
          >
            Add
          </button>
        </div>
      </div>
      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-3">
          Mga karaniwang skill {presetsLoading ? '· naglo-load…' : ''}
        </label>
        <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
          {presetSkills.map((skill) => (
            <button
              key={skill}
              type="button"
              onClick={() => addSkill(skill)}
              disabled={skills.includes(skill)}
              className="px-4 py-2.5 bg-wh hover:bg-d10 disabled:bg-d10 disabled:opacity-50 border-2 border-line rounded-xl font-body text-sm text-i0 font-semibold transition-colors text-left"
            >
              {skill}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const TagEntryStep: React.FC<{
  title: string;
  description: string;
  tags: string[];
  setTags: (t: string[]) => void;
  placeholder: string;
  optional?: boolean;
}> = ({ title, description, tags, setTags, placeholder, optional }) => {
  const [inputValue, setInputValue] = useState('');
  const add = () => {
    const t = inputValue.trim();
    if (t && !tags.includes(t)) {
      setTags([...tags, t]);
    }
    setInputValue('');
  };
  const remove = (x: string) => setTags(tags.filter((y) => y !== x));
  return (
    <div className="max-w-md mx-auto">
      <h2 className="font-brand font-bold text-2xl text-i0 mb-2">{title}</h2>
      <p className="font-body text-sm text-i2 mb-6 leading-relaxed">{description}</p>
      {optional ? (
        <p className="font-body text-xs text-d60 font-semibold mb-3">Opsyonal — maaaring laktawan.</p>
      ) : null}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {tags.map((t) => (
            <div
              key={t}
              className="bg-d10 text-d70 border border-d30 px-3 py-1.5 rounded-full font-body text-sm font-semibold flex items-center gap-2"
            >
              <span>{t}</span>
              <button type="button" onClick={() => remove(t)} className="hover:text-neg">
                ×
              </button>
            </div>
          ))}
        </div>
      )}
      <input
        type="text"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            add();
          }
        }}
        placeholder={placeholder}
        className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
      />
    </div>
  );
};

const RateStep: React.FC<{
  dailyRateMode: 'fixed' | 'flexible';
  setDailyRateMode: (m: 'fixed' | 'flexible') => void;
  dailyRate: string;
  setDailyRate: (value: string) => void;
  dailyRateMax: string;
  setDailyRateMax: (value: string) => void;
  yearsOfExperience: string;
  setYearsOfExperience: (value: string) => void;
}> = ({
  dailyRateMode,
  setDailyRateMode,
  dailyRate,
  setDailyRate,
  dailyRateMax,
  setDailyRateMax,
  yearsOfExperience,
  setYearsOfExperience,
}) => (
  <div className="max-w-md mx-auto">
    <h2 className="font-brand font-bold text-2xl text-i0 mb-2">Araw-araw na bayad</h2>
    <p className="font-body text-sm text-i2 mb-6 leading-relaxed">
      Pumili kung isang halaga lang o saklaw (min–max) bawat araw. Puwede mong baguhin mamaya sa profile.
    </p>

    <div className="flex gap-2 mb-6">
      <button
        type="button"
        onClick={() => setDailyRateMode('fixed')}
        className={`flex-1 py-3 rounded-xl font-body font-bold text-sm border-2 transition-colors ${
          dailyRateMode === 'fixed'
            ? 'bg-d60 text-wh border-d60'
            : 'bg-wh text-i1 border-line hover:border-d60'
        }`}
      >
        Fixed / araw
      </button>
      <button
        type="button"
        onClick={() => setDailyRateMode('flexible')}
        className={`flex-1 py-3 rounded-xl font-body font-bold text-sm border-2 transition-colors ${
          dailyRateMode === 'flexible'
            ? 'bg-d60 text-wh border-d60'
            : 'bg-wh text-i1 border-line hover:border-d60'
        }`}
      >
        Flexible na range
      </button>
    </div>

    <div className="space-y-5">
      {dailyRateMode === 'fixed' ? (
        <div>
          <label className="block font-body text-sm font-semibold text-i0 mb-2">Araw-araw (Php) *</label>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-body font-bold text-d60 text-sm">
              Php
            </span>
            <input
              type="number"
              value={dailyRate}
              onChange={(e) => setDailyRate(e.target.value)}
              placeholder="800"
              min="0"
              step="50"
              className="w-full pl-14 pr-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
            />
          </div>
        </div>
      ) : (
        <>
          <div>
            <label className="block font-body text-sm font-semibold text-i0 mb-2">Pinakamababa / araw (Php) *</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-body font-bold text-d60 text-sm">
                Php
              </span>
              <input
                type="number"
                value={dailyRate}
                onChange={(e) => setDailyRate(e.target.value)}
                placeholder="600"
                min="0"
                step="50"
                className="w-full pl-14 pr-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block font-body text-sm font-semibold text-i0 mb-2">Pinakamataas / araw (Php) *</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-body font-bold text-d60 text-sm">
                Php
              </span>
              <input
                type="number"
                value={dailyRateMax}
                onChange={(e) => setDailyRateMax(e.target.value)}
                placeholder="1200"
                min="0"
                step="50"
                className="w-full pl-14 pr-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
              />
            </div>
            <p className="font-body text-xs text-i3 mt-1">Ang mas mataas na halaga ay dapat higit sa pinakamababa.</p>
          </div>
        </>
      )}
      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-2">Taón ng karanasan</label>
        <input
          type="number"
          value={yearsOfExperience}
          onChange={(e) => setYearsOfExperience(e.target.value)}
          placeholder="5"
          min="0"
          className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
        />
      </div>
    </div>
  </div>
);

const EmployerContactStep: React.FC<{
  phone: string;
  setPhone: (v: string) => void;
  payment: 'gcash' | 'cash' | 'bank' | 'maya';
  setPayment: (v: 'gcash' | 'cash' | 'bank' | 'maya') => void;
  meetArea: string;
  setMeetArea: (v: string) => void;
}> = ({ phone, setPhone, payment, setPayment, meetArea, setMeetArea }) => (
  <div className="max-w-md mx-auto">
    <h2 className="font-brand font-bold text-2xl text-i0 mb-2">Impormasyon bilang nag-hahanap</h2>
    <p className="font-body text-sm text-i2 mb-8 leading-relaxed">
      Makikita ito ng mga manggagawa kapag nag-usap na kayo. Walang “company” field — ordinaryong komunidad lang.
    </p>
    <div className="space-y-5">
      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-2">Mobile *</label>
        <input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="09xx xxx xxxx"
          className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
        />
      </div>
      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-2">Gustong bayad</label>
        <select
          value={payment}
          onChange={(e) => setPayment(e.target.value as typeof payment)}
          className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 focus:border-d60 focus:outline-none"
        >
          <option value="gcash">GCash</option>
          <option value="cash">Cash</option>
          <option value="bank">Bank transfer</option>
          <option value="maya">Maya</option>
        </select>
      </div>
      <div>
        <label className="block font-body text-sm font-semibold text-i0 mb-2">
          Lugar ng usapan / meet-up (opsyonal)
        </label>
        <input
          type="text"
          value={meetArea}
          onChange={(e) => setMeetArea(e.target.value)}
          placeholder="Hal. Talamban, Cebu"
          className="w-full px-4 py-3 bg-wh border-2 border-line rounded-xl font-body text-sm text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none"
        />
      </div>
    </div>
  </div>
);

export default ProfileSetupWizard;
