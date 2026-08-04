/**
 * PasabogBroadcast — Emergency Help nearby worker alert
 * Presence: trust (Dagat-tinted SOS surface). One Apoy CTA when form is valid.
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  DollarSign,
  Loader,
  MapPin,
  Plus,
  Radio,
  Search,
  Send,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { type FC, useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import type { TranslationKey } from '../../locales/translations';
import type { PlaceSuggestion } from '../../lib/phLocationSearch';
import { reverseGeocodePhilippines, searchPhilippinePlaces } from '../../lib/phLocationSearch';
import { createEmergencyBroadcast } from '../../lib/emergencyBroadcastAPI';
import { getSkillSuggestions } from '../../constants/skillsCatalog';
import { publishSharedSkillLabel } from '../../lib/sharedSkills';
import { cn, formatPHP } from '../../lib/utils';
import type { UserProfile } from '../../types/matching';
import { LocationMapPreview } from '../ui/LocationMapPreview';
import { LogoBadge } from '../ui/Logo';

interface PasabogBroadcastProps {
  currentUser: UserProfile;
  onClose: () => void;
  onBroadcastComplete?: (broadcastId: string, notifiedCount: number) => void;
}

type Urgency = 'normal' | 'urgent' | 'emergency';

interface BroadcastConfig {
  radius: number;
  description: string;
  urgency: Urgency;
  budget: number;
  requiredSkills: string[];
  location: string;
  mapLat: number;
  mapLng: number;
}

const SKILL_KEYS = [
  'pasabog.skill.plumbing',
  'pasabog.skill.electrical',
  'pasabog.skill.carpentry',
  'pasabog.skill.cleaning',
  'pasabog.skill.aircon',
  'pasabog.skill.appliance',
  'pasabog.skill.pest',
  'pasabog.skill.masonry',
  'pasabog.skill.helper',
] as const satisfies readonly TranslationKey[];

const RADIUS_OPTIONS = [
  { value: 1, label: '1 km', workerEstimate: 8 },
  { value: 3, label: '3 km', workerEstimate: 20 },
  { value: 5, label: '5 km', workerEstimate: 40 },
  { value: 10, label: '10 km', workerEstimate: 80 },
];

export const PasabogBroadcast: FC<PasabogBroadcastProps> = ({
  currentUser,
  onClose,
  onBroadcastComplete,
}) => {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<'config' | 'broadcasting' | 'complete'>('config');
  const [config, setConfig] = useState<BroadcastConfig>({
    radius: 3,
    description: '',
    urgency: 'emergency',
    budget: 700,
    requiredSkills: [],
    location: currentUser?.location?.city || currentUser?.location?.address || '',
    mapLat: currentUser?.location?.lat ?? 10.3157,
    mapLng: currentUser?.location?.lng ?? 123.8854,
  });
  const [skillInput, setSkillInput] = useState('');
  const [estimatedWorkers, setEstimatedWorkers] = useState(20);
  const [responsesReceived, setResponsesReceived] = useState(0);
  const [broadcastError, setBroadcastError] = useState<string | null>(null);

  const [locationSuggestions, setLocationSuggestions] = useState<PlaceSuggestion[]>([]);
  const [locationSuggestBusy, setLocationSuggestBusy] = useState(false);
  const [locationFieldFocused, setLocationFieldFocused] = useState(false);
  const [reverseGeocodeBusy, setReverseGeocodeBusy] = useState(false);

  const urgencyOptions = useMemo(
    () =>
      [
        {
          key: 'normal' as const,
          label: t('pasabog.urgency.normal'),
          desc: t('pasabog.urgency.normalDesc'),
          icon: Clock,
          idle: 'bg-wh border-line text-i0 hover:border-d30',
          active: 'bg-d5 border-d60 ring-2 ring-d60/30 text-d80',
          iconWrap: 'bg-d10 text-d60',
        },
        {
          key: 'urgent' as const,
          label: t('pasabog.urgency.urgent'),
          desc: t('pasabog.urgency.urgentDesc'),
          icon: Zap,
          idle: 'bg-wh border-line text-i0 hover:border-a30',
          active: 'bg-a10 border-a50 ring-2 ring-a50/30 text-a60',
          iconWrap: 'bg-a10 text-a50',
        },
        {
          key: 'emergency' as const,
          label: t('pasabog.urgency.emergency'),
          desc: t('pasabog.urgency.emergencyDesc'),
          icon: AlertCircle,
          idle: 'bg-wh border-line text-i0 hover:border-neg/40',
          active: 'bg-neg-bg border-neg ring-2 ring-neg/25 text-neg',
          iconWrap: 'bg-neg-bg text-neg',
        },
      ] as const,
    [t],
  );

  useEffect(() => {
    const q = config.location.trim();
    if (!locationFieldFocused || q.length < 2) {
      setLocationSuggestions([]);
      return;
    }
    const id = window.setTimeout(async () => {
      setLocationSuggestBusy(true);
      try {
        setLocationSuggestions(await searchPhilippinePlaces(q));
      } catch {
        setLocationSuggestions([]);
      } finally {
        setLocationSuggestBusy(false);
      }
    }, 320);
    return () => window.clearTimeout(id);
  }, [config.location, locationFieldFocused]);

  const applyPlaceSuggestion = (s: PlaceSuggestion) => {
    setConfig((prev) => ({
      ...prev,
      location: s.label,
      mapLat: s.lat,
      mapLng: s.lng,
    }));
    setLocationSuggestions([]);
    setLocationFieldFocused(false);
  };

  const handleMapPositionChange = async (lat: number, lng: number) => {
    setConfig((prev) => ({ ...prev, mapLat: lat, mapLng: lng }));
    setLocationSuggestions([]);
    setReverseGeocodeBusy(true);
    try {
      const label = await reverseGeocodePhilippines(lat, lng);
      if (label) {
        setConfig((prev) => ({ ...prev, mapLat: lat, mapLng: lng, location: label }));
      }
    } catch {
      /* keep pin; address optional until reverse succeeds */
    } finally {
      setReverseGeocodeBusy(false);
    }
  };

  const addSkill = (skill: string) => {
    const val = skill.trim();
    if (!val || config.requiredSkills.length >= 3 || config.requiredSkills.includes(val)) return;
    setConfig((prev) => ({ ...prev, requiredSkills: [...prev.requiredSkills, val] }));
    setSkillInput('');
    // Persist custom labels to the shared skills catalog so they help everyone.
    if (currentUser?.id) void publishSharedSkillLabel(val, currentUser.id).catch(() => undefined);
  };

  // Live suggestions from the shared skills catalog as the hirer types.
  const skillSuggestions = useMemo(
    () =>
      getSkillSuggestions(skillInput).filter((s) => !config.requiredSkills.includes(s)),
    [skillInput, config.requiredSkills],
  );
  const skillExactMatch = skillSuggestions.some(
    (s) => s.toLowerCase() === skillInput.trim().toLowerCase(),
  );

  const canBroadcast =
    config.requiredSkills.length > 0 &&
    config.location.trim().length > 0 &&
    config.description.trim().length >= 8;

  const ctaHint = !config.requiredSkills.length
    ? t('pasabog.ctaNeedSkills')
    : !config.location.trim()
      ? t('pasabog.ctaNeedLocation')
      : config.description.trim().length < 8
        ? t('pasabog.ctaNeedDetails')
        : null;

  const handleBroadcast = useCallback(async () => {
    if (!canBroadcast || !currentUser?.id) return;
    setBroadcastError(null);
    setPhase('broadcasting');
    setResponsesReceived(0);

    try {
      const title =
        config.requiredSkills.length > 0
          ? `Emergency: ${config.requiredSkills[0]}`
          : 'Emergency help needed';

      const result = await createEmergencyBroadcast({
        hirerId: currentUser.id,
        hirerName: currentUser.name || 'Client',
        hirerPhoto: currentUser.photoURL,
        hirerCompany: currentUser.name?.trim() || undefined,
        title,
        description: config.description.trim(),
        skillsRequired: config.requiredSkills,
        location: {
          lat: config.mapLat,
          lng: config.mapLng,
          address: config.location,
          city: config.location,
        },
        budget: {
          min: config.budget,
          max: config.budget,
          currency: 'PHP',
          type: 'fixed',
        },
        radiusKm: config.radius,
        urgency: config.urgency,
      });

      setResponsesReceived(result.notifiedCount);
      setPhase('complete');
      window.setTimeout(() => {
        onBroadcastComplete?.(result.jobId, result.notifiedCount);
      }, 2200);
    } catch (err) {
      console.error('Pasabog broadcast failed:', err);
      setBroadcastError(
        err instanceof Error ? err.message : 'Broadcast failed. Please try again.',
      );
      setPhase('config');
    }
  }, [canBroadcast, config, currentUser, onBroadcastComplete]);

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 350, damping: 35 }}
      data-presence="trust"
      className="fixed inset-0 z-50 flex flex-col bg-d5 font-body text-i0"
    >
      {/* Dark brand header — force light ink so presence tokens cannot wash out titles */}
      <header className="flex flex-shrink-0 items-center gap-3 border-b border-wh/15 bg-d90 px-4 pb-3.5 pt-safe">
        <button
          type="button"
          onClick={onClose}
          aria-label={t('pasabog.close')}
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-wh/20 bg-wh/15 text-wh transition-colors hover:bg-wh/25"
        >
          <ArrowLeft size={20} strokeWidth={2.2} />
        </button>

        <LogoBadge size={32} variant="white" className="flex-shrink-0" />

        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2 font-brand text-lg font-bold leading-tight text-wh">
            <span className="truncate">{t('pasabog.title')}</span>
            <Activity className="h-4 w-4 flex-shrink-0 text-a40" aria-hidden />
          </h1>
          <p className="truncate font-body text-xs font-medium text-wh/70">{t('pasabog.subtitle')}</p>
        </div>

        {config.urgency === 'emergency' ? (
          <span className="flex-shrink-0 rounded-full bg-neg px-2.5 py-1 font-body text-[10px] font-bold uppercase tracking-wide text-wh">
            {t('pasabog.badge')}
          </span>
        ) : null}
      </header>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {phase === 'config' && (
            <motion.div
              key="config"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="space-y-6 p-5 pb-36"
            >
              {/* Urgency */}
              <section className="space-y-3">
                <label className="flex items-center gap-2 font-brand text-base font-bold text-i0">
                  <Zap className="h-5 w-5 text-d60" aria-hidden />
                  {t('pasabog.urgency')}
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {urgencyOptions.map((urg) => {
                    const Icon = urg.icon;
                    const isActive = config.urgency === urg.key;
                    return (
                      <button
                        key={urg.key}
                        type="button"
                        onClick={() => setConfig({ ...config, urgency: urg.key })}
                        className={cn(
                          'flex min-h-11 flex-col items-center gap-2 rounded-2xl border-2 p-3 text-center transition-all duration-150 active:scale-[0.98]',
                          isActive ? urg.active : urg.idle,
                        )}
                      >
                        <div
                          className={cn(
                            'flex h-10 w-10 items-center justify-center rounded-full',
                            urg.iconWrap,
                          )}
                        >
                          <Icon size={20} strokeWidth={2.2} />
                        </div>
                        <div>
                          <p className="font-brand text-base font-bold leading-tight">{urg.label}</p>
                          <p className="mt-0.5 font-body text-sm leading-snug text-i2">
                            {urg.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Skills + location + details */}
              <section className="space-y-5 rounded-[28px] border border-line bg-wh p-5 shadow-sm">
                <div>
                  <div className="mb-1 flex items-baseline justify-between gap-2">
                    <label className="font-brand text-base font-bold text-i0">{t('pasabog.skills')}</label>
                    <span className="font-body text-sm text-i2">{t('pasabog.skillsHint')}</span>
                  </div>

                  {config.requiredSkills.length > 0 ? (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {config.requiredSkills.map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex min-h-11 items-center gap-1 rounded-full bg-d60 px-3 py-1.5 font-body text-sm font-semibold text-wh"
                        >
                          {skill}
                          <button
                            type="button"
                            aria-label={`${t('common.cancel')}: ${skill}`}
                            onClick={() =>
                              setConfig({
                                ...config,
                                requiredSkills: config.requiredSkills.filter((s) => s !== skill),
                              })
                            }
                            className="ml-0.5 flex h-8 w-8 items-center justify-center rounded-full hover:bg-wh/15"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addSkill(skillInput.replace(',', ''));
                      }
                    }}
                    placeholder={
                      config.requiredSkills.length >= 3
                        ? t('pasabog.skillsMax')
                        : t('pasabog.skillsPlaceholder')
                    }
                    disabled={config.requiredSkills.length >= 3}
                    className="w-full rounded-xl border-2 border-line bg-bg px-4 py-3 font-body text-base text-i0 placeholder:text-i3 transition-all focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 disabled:opacity-50"
                  />

                  {config.requiredSkills.length < 3 && skillInput.trim().length > 0 ? (
                    <div className="mt-2 overflow-hidden rounded-xl border border-line bg-wh shadow-sm">
                      {skillSuggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => addSkill(s)}
                          className="flex min-h-11 w-full items-center gap-2 px-4 py-2.5 text-left font-body text-sm text-i0 hover:bg-d5"
                        >
                          <Search className="h-4 w-4 shrink-0 text-i3" aria-hidden />
                          {s}
                        </button>
                      ))}
                      {!skillExactMatch ? (
                        <button
                          type="button"
                          onClick={() => addSkill(skillInput)}
                          className="flex min-h-11 w-full items-center gap-2 border-t border-line px-4 py-2.5 text-left font-body text-sm font-semibold text-d60 hover:bg-d5"
                        >
                          <Plus className="h-4 w-4 shrink-0" aria-hidden />
                          {t('pasabog.skillsAddCustom', { skill: skillInput.trim() })}
                        </button>
                      ) : null}
                    </div>
                  ) : null}

                  {config.requiredSkills.length < 3 && skillInput.length === 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {SKILL_KEYS.map((key) => {
                        const label = t(key);
                        if (config.requiredSkills.includes(label)) return null;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => addSkill(label)}
                            className="min-h-11 rounded-full border border-d30 bg-d5 px-3 py-1.5 font-body text-xs font-semibold text-d60 transition-colors hover:bg-d10"
                          >
                            + {label}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>

                <div>
                  <label className="mb-2 block font-brand text-base font-bold text-i0">
                    {t('pasabog.location')}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={config.location}
                      autoComplete="off"
                      onChange={(e) => setConfig({ ...config, location: e.target.value })}
                      onFocus={() => setLocationFieldFocused(true)}
                      onBlur={() => window.setTimeout(() => setLocationFieldFocused(false), 200)}
                      placeholder={t('pasabog.locationPlaceholder')}
                      className="w-full rounded-xl border-2 border-line bg-bg py-3 pl-10 pr-4 font-body text-base text-i0 placeholder:text-i3 transition-all focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                    />
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-i2" />

                    {(locationSuggestBusy || locationSuggestions.length > 0) &&
                    locationFieldFocused ? (
                      <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-48 overflow-auto rounded-[20px] border border-line bg-wh shadow-toast">
                        {locationSuggestBusy ? (
                          <div className="flex items-center gap-2 px-3 py-3 font-body text-sm text-i2">
                            <Loader className="h-4 w-4 animate-spin text-d60" />
                            {t('pasabog.locationSearching')}
                          </div>
                        ) : (
                          <ul className="py-1">
                            {locationSuggestions.map((s) => (
                              <li key={`${s.lat},${s.lng}-${s.label}`}>
                                <button
                                  type="button"
                                  className="w-full px-4 py-2.5 text-left font-body text-sm text-i0 transition-colors hover:bg-d5"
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
                    ) : null}
                  </div>

                  <div className="relative mt-3 overflow-hidden rounded-[20px] border border-line">
                    {reverseGeocodeBusy ? (
                      <div className="absolute left-2 top-2 z-10 flex items-center gap-2 rounded-full border border-line bg-wh px-3 py-1.5 font-body text-xs text-i0 shadow-sm">
                        <Loader className="h-3 w-3 animate-spin text-d60" />
                        {t('pasabog.locationResolving')}
                      </div>
                    ) : null}
                    <LocationMapPreview
                      lat={config.mapLat}
                      lng={config.mapLng}
                      height={140}
                      onPositionChange={(lat, lng) => void handleMapPositionChange(lat, lng)}
                    />
                  </div>
                  <p className="mt-2 font-body text-xs leading-relaxed text-i2">{t('pasabog.mapHint')}</p>
                </div>

                <div>
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <label className="font-brand text-base font-bold text-i0">{t('pasabog.details')}</label>
                    <span className="font-body text-xs font-semibold text-neg">
                      {t('pasabog.detailsRequired')}
                    </span>
                  </div>
                  <textarea
                    value={config.description}
                    onChange={(e) => setConfig({ ...config, description: e.target.value })}
                    placeholder={t('pasabog.detailsPlaceholder')}
                    rows={3}
                    className="w-full resize-none rounded-xl border-2 border-line bg-bg px-4 py-3 font-body text-base text-i0 placeholder:text-i3 transition-all focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                  />
                </div>
              </section>

              {/* Radius */}
              <section className="space-y-3">
                <label className="flex items-center gap-2 font-brand text-base font-bold text-i0">
                  <MapPin className="h-5 w-5 text-d60" aria-hidden />
                  {t('pasabog.radius')}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {RADIUS_OPTIONS.map((option) => {
                    const isActive = config.radius === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => {
                          setConfig({ ...config, radius: option.value });
                          setEstimatedWorkers(option.workerEstimate);
                        }}
                        className={cn(
                          'flex min-h-11 items-center justify-between rounded-2xl border-2 p-4 transition-all duration-150 active:scale-[0.98]',
                          isActive
                            ? 'border-d60 bg-d5 ring-2 ring-d60/25'
                            : 'border-line bg-wh hover:border-d30',
                        )}
                      >
                        <div className="flex flex-col items-start">
                          <span
                            className={cn(
                              'font-brand text-lg font-bold',
                              isActive ? 'text-d60' : 'text-i0',
                            )}
                          >
                            {option.label}
                          </span>
                          <span className="font-body text-xs text-i2">
                            {t('pasabog.radiusWorkers', { count: option.workerEstimate })}
                          </span>
                        </div>
                        <Radio size={20} className={isActive ? 'text-d60' : 'text-i3'} />
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Budget */}
              <section className="space-y-3 rounded-[28px] border border-line bg-wh p-5 shadow-sm">
                <label className="flex items-center gap-2 font-brand text-base font-bold text-i0">
                  <DollarSign className="h-4 w-4 text-d60" aria-hidden />
                  {t('pasabog.budget')}
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min={200}
                    max={5000}
                    step={50}
                    value={config.budget}
                    onChange={(e) => setConfig({ ...config, budget: parseInt(e.target.value, 10) })}
                    className="min-h-11 flex-1 accent-d60"
                    aria-label={t('pasabog.budget')}
                  />
                  <div className="min-w-[120px] rounded-xl border border-line bg-bg px-4 py-2 text-center font-brand text-xl font-extrabold text-i0">
                    {formatPHP(config.budget)}
                  </div>
                </div>
                <p className="text-center font-body text-sm text-i2">{t('pasabog.budgetHint')}</p>
              </section>
            </motion.div>
          )}

          {phase === 'broadcasting' && (
            <motion.div
              key="broadcasting"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex min-h-[60vh] flex-col items-center justify-center px-6"
            >
              <div className="relative mb-8 flex h-48 w-48 items-center justify-center">
                <motion.div
                  animate={{ scale: [1, 2.5], opacity: [0.8, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
                  className={cn(
                    'absolute inset-0 rounded-full',
                    config.urgency === 'emergency'
                      ? 'bg-neg'
                      : config.urgency === 'urgent'
                        ? 'bg-a50'
                        : 'bg-d60',
                  )}
                />
                <motion.div
                  animate={{ scale: [1, 1.8], opacity: [0.8, 0] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeOut', delay: 0.5 }}
                  className={cn(
                    'absolute inset-0 rounded-full',
                    config.urgency === 'emergency'
                      ? 'bg-neg'
                      : config.urgency === 'urgent'
                        ? 'bg-a50'
                        : 'bg-d60',
                  )}
                />
                <div
                  className={cn(
                    'relative z-10 flex h-20 w-20 items-center justify-center rounded-full text-wh shadow-apoy',
                    config.urgency === 'emergency'
                      ? 'bg-neg'
                      : config.urgency === 'urgent'
                        ? 'bg-a50'
                        : 'bg-d60',
                  )}
                >
                  <Radio size={36} className="animate-pulse" />
                </div>
              </div>

              <h2 className="mb-3 text-center font-brand text-3xl font-extrabold text-i0">
                {t('pasabog.searching')}
              </h2>
              <p className="mb-8 max-w-[280px] text-center font-body text-base text-i2">
                {t('pasabog.searchingDesc', { radius: config.radius })}
              </p>

              <div className="flex w-full flex-col items-center rounded-[28px] border border-line bg-wh p-6 shadow-sm">
                <div className="mb-2 flex items-center gap-3">
                  <Users size={28} className="text-d60" />
                  <span className="font-brand text-4xl font-bold text-i0">{responsesReceived}</span>
                </div>
                <p className="font-body text-sm font-semibold uppercase tracking-wider text-i2">
                  {t('pasabog.workersNotified')}
                </p>
              </div>
            </motion.div>
          )}

          {phase === 'complete' && (
            <motion.div
              key="complete"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center"
            >
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                className="mx-auto mb-6 flex h-28 w-28 items-center justify-center rounded-full border-4 border-pos bg-pos-bg"
              >
                <CheckCircle2 size={56} className="text-pos" strokeWidth={2.5} />
              </motion.div>

              <h2 className="mb-3 font-brand text-3xl font-extrabold text-i0">{t('pasabog.sentTitle')}</h2>
              <p className="mb-8 max-w-[300px] font-body text-base text-i2">
                {t('pasabog.sentDesc', { count: responsesReceived })}
              </p>

              <div className="w-full rounded-[28px] border border-d10 bg-wh p-5 text-left shadow-sm">
                <div className="flex items-start gap-3">
                  <Activity className="mt-0.5 h-5 w-5 flex-shrink-0 text-d60" />
                  <p className="font-body text-sm leading-relaxed text-i1">{t('pasabog.sentNext')}</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {phase === 'config' ? (
          <motion.div
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="border-t border-line bg-wh p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            {broadcastError ? (
              <p className="mb-2 text-center font-body text-xs font-semibold text-neg" role="alert">
                {broadcastError}
              </p>
            ) : null}
            {ctaHint ? (
              <p className="mb-2 text-center font-body text-xs font-semibold text-i2">{ctaHint}</p>
            ) : null}
            <motion.button
              type="button"
              whileTap={canBroadcast ? { scale: 0.97 } : undefined}
              onClick={handleBroadcast}
              disabled={!canBroadcast}
              className={cn(
                'flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 font-body text-lg font-bold transition-all duration-150',
                canBroadcast
                  ? 'border-a50 bg-a50 text-wh shadow-apoy hover:border-a60 hover:bg-a60'
                  : 'cursor-not-allowed border-line bg-bg text-i3',
              )}
            >
              <Send size={20} strokeWidth={2.5} />
              {t('pasabog.cta')}
            </motion.button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
};
