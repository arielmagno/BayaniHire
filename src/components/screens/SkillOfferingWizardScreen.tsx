/**
 * Multi-step wizard: worker publishes a skill / service offering (Firestore skillOfferings).
 */

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Award, Briefcase, Check, ChevronRight, DollarSign, FileText, Sparkles } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ALL_SKILLS, SKILLS_DATABASE, type SkillCategory } from '../../constants/skillsCatalog';
import type { SkillOffering } from '../../types/matching';
import type { NominatimHit } from '../../lib/nominatimGeocode';
import { searchPhilippinesPlaces } from '../../lib/nominatimGeocode';
import { publishSharedSkillLabel } from '../../lib/sharedSkills';
import { Button, MicDictationButton, useErrorToast, useSuccessToast } from '../ui';
import type { SkillOfferingDraft } from '../../lib/skillOfferingAPI';

const MAX_SKILLS = 20;
const MAX_CUSTOM_SKILL_LEN = 100;

const steps = [
  { id: 1, title: 'Ano ang alok mo?', icon: Briefcase, color: 'd60' as const },
  { id: 2, title: 'Skills', icon: Award, color: 'd60' as const },
  { id: 3, title: 'Deskripsyon', icon: FileText, color: 'd60' as const },
  { id: 4, title: 'Presyo & lugar', icon: DollarSign, color: 'g50' as const },
  { id: 5, title: 'Suriin', icon: Check, color: 'pos' as const },
];

export interface SkillOfferingWizardScreenProps {
  onBack: () => void;
  onSubmit: (data: SkillOfferingDraft) => Promise<void>;
  /** When set, wizard pre-fills and submit updates instead of create */
  initialOffering?: SkillOffering | null;
  /** Called after successful save (before onBack) — e.g. refetch profile offerings */
  onPublished?: () => void;
}

export const SkillOfferingWizardScreen: React.FC<SkillOfferingWizardScreenProps> = ({
  onBack,
  onSubmit,
  initialOffering = null,
  onPublished,
}) => {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  const [form, setForm] = useState({
    title: '',
    skills: [] as string[],
    description: '',
    rateType: 'negotiable' as SkillOffering['rateType'],
    rateMin: 0,
    rateMax: 0,
    serviceAreas: [] as string[],
  });
  const [cityQuery, setCityQuery] = useState('');
  const [cityHits, setCityHits] = useState<NominatimHit[]>([]);

  const categories = useMemo(() => Object.keys(SKILLS_DATABASE) as SkillCategory[], []);
  const categorySkills = useMemo(() => {
    if (!selectedCategory) return [];
    return SKILLS_DATABASE[selectedCategory as SkillCategory] || [];
  }, [selectedCategory]);
  const filteredSkills = useMemo(() => {
    if (!searchQuery.trim()) return selectedCategory ? categorySkills : [];
    const q = searchQuery.toLowerCase();
    if (selectedCategory) {
      return categorySkills.filter((s) => s.toLowerCase().includes(q));
    }
    return ALL_SKILLS.filter((s) => s.toLowerCase().includes(q));
  }, [searchQuery, selectedCategory, categorySkills]);

  const catalogHasSkill = (label: string) =>
    ALL_SKILLS.some((s) => s.toLowerCase() === label.toLowerCase());

  useEffect(() => {
    if (!initialOffering) {
      setForm({
        title: '',
        skills: [],
        description: '',
        rateType: 'negotiable',
        rateMin: 0,
        rateMax: 0,
        serviceAreas: [],
      });
      setCityQuery('');
      setStep(1);
      return;
    }
    const areas = initialOffering.serviceArea
      ? initialOffering.serviceArea.split(/\s*·\s*/).map((s) => s.trim()).filter(Boolean)
      : [];
    setForm({
      title: initialOffering.title,
      skills: [...initialOffering.skills],
      description: initialOffering.description,
      rateType: initialOffering.rateType,
      rateMin: initialOffering.rateMin ?? 0,
      rateMax: initialOffering.rateMax ?? 0,
      serviceAreas: areas,
    });
    setCityQuery('');
    setStep(1);
  }, [initialOffering?.id]);

  useEffect(() => {
    const q = cityQuery.trim();
    if (q.length < 3) {
      setCityHits([]);
      return;
    }
    const t = window.setTimeout(() => {
      void searchPhilippinesPlaces(q, 8).then(setCityHits);
    }, 400);
    return () => window.clearTimeout(t);
  }, [cityQuery]);

  const canProceed = () => {
    switch (step) {
      case 1:
        return form.title.trim().length >= 5;
      case 2:
        return form.skills.length > 0 && form.skills.length <= MAX_SKILLS;
      case 3:
        return form.description.trim().length >= 20;
      case 4:
        if (cityQuery.trim().length > 0) return false;
        if (form.rateType === 'negotiable') return true;
        return (
          form.rateMin > 0 && (form.rateType === 'fixed' ? true : form.rateMax >= form.rateMin)
        );
      case 5:
        return true;
      default:
        return false;
    }
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
    else onBack();
  };

  const addSkill = (skill: string) => {
    const t = skill.trim();
    if (!t || t.length > MAX_CUSTOM_SKILL_LEN || form.skills.includes(t) || form.skills.length >= MAX_SKILLS)
      return;
    if (user?.uid && !catalogHasSkill(t)) {
      void publishSharedSkillLabel(t, user.uid).catch(() => {
        /* non-blocking */
      });
    }
    setForm((p) => ({ ...p, skills: [...p.skills, t] }));
    setSearchQuery('');
    setCustomSkillInput('');
  };

  const removeSkill = (skill: string) => {
    setForm((p) => ({ ...p, skills: p.skills.filter((s) => s !== skill) }));
  };

  const handleNext = async () => {
    if (step < 5 && canProceed()) {
      if (step === 4 && form.rateType === 'fixed') {
        setForm((p) => ({ ...p, rateMax: p.rateMin }));
      }
      setStep(step + 1);
      return;
    }
    if (step === 5 && canProceed()) {
      setSubmitting(true);
      try {
        const draft: SkillOfferingDraft = {
          title: form.title.trim(),
          description: form.description.trim(),
          skills: form.skills,
          rateType: form.rateType,
          serviceArea:
            form.serviceAreas.length > 0 ? form.serviceAreas.slice(0, 5).join(' · ') : undefined,
        };
        if (form.rateType !== 'negotiable') {
          draft.rateMin = form.rateMin;
          if (form.rateType !== 'fixed') draft.rateMax = form.rateMax;
        }
        await onSubmit(draft);
        onPublished?.();
        successToast(
          initialOffering ? 'Na-update ang alok mo' : 'Na-publish ang alok mo',
          initialOffering
            ? 'Naka-sync na sa Mga Trabaho mo.'
            : 'Makikita ito sa Mga Trabaho → Mga alok at ng mga kliyente.',
        );
        onBack();
      } catch (e) {
        console.error(e);
        errorToast('Hindi na-save', e instanceof Error ? e.message : 'Subukan ulit.');
      } finally {
        setSubmitting(false);
      }
    }
  };

  const stepMeta = steps[step - 1];

  return (
    <div className="min-h-screen bg-bg flex flex-col [&_input]:text-[1.0625rem] [&_textarea]:text-[1.0625rem] [&_button:not(.sr-only)]:text-[1.0625rem]">
      <div
        className={`shadow-lg px-5 py-4 sticky top-0 z-10 ${
          stepMeta.color === 'g50'
            ? 'bg-gradient-to-r from-g50 to-g60'
            : stepMeta.color === 'pos'
              ? 'bg-gradient-to-r from-pos to-pos/90'
              : 'bg-gradient-to-r from-d60 to-d50'
        }`}
      >
        <div className="flex items-center gap-3 mb-4">
          <button
            type="button"
            onClick={handleBack}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-wh/20 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-wh" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-brand font-bold text-wh truncate">
              {initialOffering ? 'I-edit ang alok' : 'Skill offering'}
            </h1>
            <p className="text-base text-wh/85 font-body">
              Step {step} of {steps.length}
            </p>
          </div>
        </div>
        <div className="flex gap-2 justify-center">
          {steps.map((s) => (
            <motion.div
              key={s.id}
              initial={false}
              animate={{
                scale: s.id === step ? 1.15 : 1,
                opacity: s.id <= step ? 1 : 0.35,
              }}
              className={`h-2 rounded-full transition-all ${
                s.id < step ? 'bg-white w-8' : s.id === step ? 'bg-white w-10' : 'bg-white/40 w-2'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-6">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="s1"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-5"
            >
              <p className="font-body text-base text-i2 text-center max-w-sm mx-auto">
                I-describe sa maikling pamagat kung ano ang serbisyong handa mong ibigay sa komunidad.
              </p>
              <div className="bg-wh rounded-2xl p-5 shadow-sm border border-line">
                <label className="font-body text-sm font-bold text-i3 uppercase tracking-wide">Pamagat</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder='Hal. "Aircon cleaning & minor repair"'
                  maxLength={120}
                  className="mt-2 w-full text-lg font-brand font-bold text-i0 border-0 border-b-2 border-line focus:border-d60 focus:outline-none bg-transparent placeholder:text-i3"
                />
                <p className="text-sm text-i3 mt-2">{form.title.length}/120</p>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="s2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-4"
            >
              <p className="text-base text-i2 font-body text-center">
                Pumili mula sa listahan o magdagdag ng sariling skill — hanggang {MAX_SKILLS}.
              </p>
              <div className="flex flex-wrap gap-2">
                {categories.slice(0, 8).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedCategory(selectedCategory === c ? null : c)}
                    className={`px-3 py-2 rounded-full text-sm font-body font-bold border min-h-[44px] ${
                      selectedCategory === c ? 'bg-d60 text-wh border-d60' : 'bg-d5 text-i1 border-line'
                    }`}
                  >
                    {c.split(' ')[0]}
                  </button>
                ))}
              </div>
              <div className="relative">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Hanapin ang skill..."
                  className="w-full rounded-xl border border-line px-4 py-3.5 font-body text-base focus:border-d60 focus:outline-none min-h-[48px]"
                />
              </div>
              <div>
                <label className="block font-body text-sm font-bold text-i3 uppercase tracking-wide mb-2">
                  Sariling skill
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customSkillInput}
                    onChange={(e) => setCustomSkillInput(e.target.value.slice(0, MAX_CUSTOM_SKILL_LEN))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addSkill(customSkillInput);
                      }
                    }}
                    placeholder="I-type ang skill — Enter o Add"
                    maxLength={MAX_CUSTOM_SKILL_LEN}
                    className="flex-1 rounded-xl border border-line px-4 py-3.5 font-body text-base focus:border-d60 focus:outline-none min-h-[48px]"
                  />
                  <button
                    type="button"
                    onClick={() => addSkill(customSkillInput)}
                    disabled={form.skills.length >= MAX_SKILLS}
                    className="px-5 shrink-0 rounded-xl bg-d60 hover:bg-d70 text-wh font-body font-semibold text-base min-h-[48px] disabled:opacity-40"
                  >
                    Add
                  </button>
                </div>
                <p className="text-sm text-i3 mt-1">{customSkillInput.length}/{MAX_CUSTOM_SKILL_LEN}</p>
              </div>
              <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto">
                {filteredSkills.slice(0, 40).map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => addSkill(skill)}
                    disabled={form.skills.length >= MAX_SKILLS}
                    className="px-3 py-2 rounded-lg bg-wh border border-line text-sm font-body font-semibold text-i0 hover:border-d60 disabled:opacity-40 min-h-[44px]"
                  >
                    + {skill}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {form.skills.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => removeSkill(skill)}
                    className="px-3 py-2 rounded-lg bg-d10 text-d80 text-sm font-body font-bold min-h-[40px]"
                  >
                    {skill} ×
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="s3"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-4"
            >
              <p className="text-base text-i2 font-body">
                Minimum 20 characters. Ikuwento kung ano ang kasama, materyales, o limitations.
              </p>
              <div className="flex gap-2 items-start">
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      description: e.target.value.slice(0, 2000),
                    }))
                  }
                  rows={8}
                  className="flex-1 rounded-2xl border border-line px-4 py-3 font-body text-base text-i0 focus:border-d60 focus:outline-none resize-none min-h-[200px]"
                  placeholder="Hal. Naglilinis ako ng split-type at window AC; kasama ang basic check-up ng electrical cord..."
                />
                <MicDictationButton
                  className="shrink-0 self-start"
                  onTranscript={(text) =>
                    setForm((p) => ({
                      ...p,
                      description: `${p.description.trim()}${p.description.trim() ? ' ' : ''}${text}`.slice(
                        0,
                        2000,
                      ),
                    }))
                  }
                />
              </div>
              <p className="text-sm text-i3">{form.description.trim().length}/2000 (min 20)</p>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="s4"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-5"
            >
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['negotiable', 'Makipag-usap'],
                    ['fixed', 'Fixed price'],
                    ['hourly', 'Oras-oras'],
                    ['daily', 'Araw-araw'],
                  ] as const
                ).map(([type, label]) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, rateType: type }))}
                    className={`py-3.5 rounded-xl font-body font-bold text-sm min-h-[48px] ${
                      form.rateType === type ? 'bg-g50 text-wh shadow' : 'bg-g10 text-g60 border border-line'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {form.rateType !== 'negotiable' ? (
                <div className="bg-wh rounded-2xl p-4 border border-line space-y-3">
                  {form.rateType === 'fixed' ? (
                    <label className="block font-body text-base font-bold text-i1">
                      Halaga (₱)
                      <input
                        type="number"
                        min={50}
                        step={50}
                        value={form.rateMin || ''}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, rateMin: Math.max(0, parseInt(e.target.value, 10) || 0) }))
                        }
                        className="mt-1 w-full rounded-xl border border-line px-3 py-3 font-brand font-bold text-base min-h-[48px]"
                      />
                    </label>
                  ) : (
                    <>
                      <label className="block font-body text-base font-bold text-i1">
                        Mula (₱)
                        <input
                          type="number"
                          min={0}
                          step={50}
                          value={form.rateMin || ''}
                          onChange={(e) =>
                            setForm((p) => ({ ...p, rateMin: Math.max(0, parseInt(e.target.value, 10) || 0) }))
                          }
                          className="mt-1 w-full rounded-xl border border-line px-3 py-3 text-base min-h-[48px]"
                        />
                      </label>
                      <label className="block font-body text-base font-bold text-i1">
                        Hanggang (₱)
                        <input
                          type="number"
                          min={0}
                          step={50}
                          value={form.rateMax || ''}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              rateMax: Math.max(0, parseInt(e.target.value, 10) || 0),
                            }))
                          }
                          className="mt-1 w-full rounded-xl border border-line px-3 py-3 text-base min-h-[48px]"
                        />
                      </label>
                    </>
                  )}
                </div>
              ) : null}
              <div className="bg-wh rounded-2xl p-4 border border-line space-y-3">
                <label className="font-body text-base font-bold text-i1">
                  Lugar / sakop — hanggang 5 lungsod (opsyonal)
                </label>
                <p className="text-base text-i3 font-body">
                  Maghanap at pumili mula sa validated PH addresses (Nominatim).
                </p>
                <input
                  type="search"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder="Hal. Cebu City, Davao..."
                  className="w-full rounded-xl border border-line px-3 py-3.5 text-base font-body min-h-[48px]"
                  disabled={form.serviceAreas.length >= 5}
                />
                {cityHits.length > 0 && form.serviceAreas.length < 5 ? (
                  <div className="max-h-36 overflow-y-auto rounded-xl border border-line divide-y divide-line">
                    {cityHits.map((hit) => (
                      <button
                        key={`${hit.lat}-${hit.lng}-${hit.displayName.slice(0, 30)}`}
                        type="button"
                        onClick={() => {
                          const label = hit.city ?? hit.displayName.split(',')[0]?.trim() ?? hit.displayName;
                          if (form.serviceAreas.includes(label)) return;
                          if (form.serviceAreas.length >= 5) return;
                          setForm((p) => ({ ...p, serviceAreas: [...p.serviceAreas, label] }));
                          setCityQuery('');
                          setCityHits([]);
                        }}
                        className="w-full text-left px-3 py-3 font-body text-base text-i0 hover:bg-d5 min-h-[48px]"
                      >
                        {hit.displayName}
                      </button>
                    ))}
                  </div>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {form.serviceAreas.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() =>
                        setForm((p) => ({ ...p, serviceAreas: p.serviceAreas.filter((x) => x !== c) }))
                      }
                      className="px-3 py-2 rounded-full bg-d10 text-d80 text-base font-body font-bold min-h-[40px]"
                    >
                      {c} ×
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {step === 5 && (
            <motion.div
              key="s5"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-4"
            >
              <div className="bg-wh rounded-2xl p-5 border border-line shadow-sm">
                <h3 className="font-brand font-bold text-xl text-i0">{form.title}</h3>
                <p className="text-base text-i2 font-body mt-2 whitespace-pre-wrap">{form.description}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {form.skills.map((s) => (
                    <span key={s} className="px-2 py-1.5 rounded-lg bg-d5 text-d80 text-sm font-bold">
                      {s}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-base font-body text-i1">
                  <span className="font-bold text-g50">Presyo:</span>{' '}
                  {form.rateType === 'negotiable'
                    ? 'Makipag-usap'
                    : form.rateType === 'fixed'
                      ? `₱${form.rateMin.toLocaleString()}`
                      : `₱${form.rateMin.toLocaleString()} – ₱${form.rateMax.toLocaleString()} (${form.rateType})`}
                </p>
                {form.serviceAreas.length > 0 ? (
                  <p className="text-base text-i2 mt-1">
                    Sakop: {form.serviceAreas.slice(0, 5).join(' · ')}
                  </p>
                ) : null}
              </div>
              <div className="rounded-2xl border border-pos/30 bg-pos-bg p-4 flex gap-3">
                <Sparkles className="w-6 h-6 text-pos shrink-0" />
                <p className="text-base text-i0 font-body">
                  Pindutin ang Ilapat para i-save sa database. Puwede mong balikan sa tab na Portfolio.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="bg-wh border-t border-line px-5 py-4 sticky bottom-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex gap-3">
          {step > 1 && (
            <Button
              variant="outline"
              onClick={handleBack}
              className="flex-1 h-12 font-body font-bold border-2 border-line"
            >
              Bumalik
            </Button>
          )}
          <Button
            onClick={() => void handleNext()}
            disabled={!canProceed() || submitting}
            className={`${step === 1 ? 'w-full' : 'flex-1'} h-12 font-body font-bold rounded-xl bg-a50 hover:bg-a60 text-wh shadow-md disabled:opacity-45`}
          >
            {step === 5 ? (
              submitting ? 'Sine-save...' : 'Ilapat'
            ) : (
              <span className="flex items-center justify-center gap-2">
                Susunod
                <ChevronRight className="w-4 h-4" />
              </span>
            )}
          </Button>
        </div>
        {!canProceed() && [1, 2, 3, 4].includes(step) && (
          <p className="text-sm text-neg text-center mt-2 font-body">
            {step === 1 && 'Lagyan ng pamagat (5+ characters)'}
            {step === 2 && 'Pumili ng hindi bababa sa isang skill'}
            {step === 3 && 'Maglagay ng deskripsyon (20+ characters)'}
            {step === 4 &&
              (cityQuery.trim()
                ? 'Pumili ng lugar mula sa listahan (validated PH address) o i-clear ang search.'
                : 'Kumpletuhin ang presyo o piliin ang Makipag-usap')}
          </p>
        )}
      </div>
    </div>
  );
};
