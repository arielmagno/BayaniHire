/**
 * Multi-step wizard: worker publishes a skill / service offering (Firestore skillOfferings).
 */

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Award, Briefcase, Check, CheckCircle, ChevronRight, DollarSign, FileText, Sparkles, Search, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ALL_SKILLS, SKILLS_DATABASE, type SkillCategory, getSkillSuggestions } from '../../constants/skillsCatalog';
import type { SkillOffering } from '../../types/matching';
import type { NominatimHit } from '../../lib/nominatimGeocode';
import { searchPhilippinesPlaces } from '../../lib/nominatimGeocode';
import { publishSharedSkillLabel } from '../../lib/sharedSkills';
import { Button, MicDictationButton, useErrorToast, useSuccessToast } from '../ui';
import type { SkillOfferingDraft } from '../../lib/skillOfferingAPI';

const MAX_SKILLS = 20;
const MAX_CUSTOM_SKILL_LEN = 100;

const steps = [
  { id: 1, title: 'Service Details', icon: Briefcase, color: 'd60' as const },
  { id: 2, title: 'Pricing & Coverage', icon: DollarSign, color: 'g50' as const },
  { id: 3, title: 'Review', icon: Check, color: 'pos' as const },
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
  const [activeSearchFocus, setActiveSearchFocus] = useState(false);

  const searchSuggestions = useMemo(() => {
    return getSkillSuggestions(searchQuery);
  }, [searchQuery]);

  const [form, setForm] = useState({
    title: '',
    skills: [] as string[],
    description: '',
    rateType: 'negotiable' as SkillOffering['rateType'],
    rateMin: 0,
    rateMax: 0,
    serviceAreas: [] as string[],
    isNegotiable: false,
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
        isNegotiable: false,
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
      isNegotiable: initialOffering.isNegotiable ?? false,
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
        return (
          form.title.trim().length >= 5 &&
          form.description.trim().length >= 20 &&
          form.skills.length > 0 &&
          form.skills.length <= MAX_SKILLS
        );
      case 2:
        if (cityQuery.trim().length > 0) return false;
        if (form.rateType === 'negotiable') return true;
        return (
          form.rateMin > 0 && (form.rateType === 'fixed' ? true : form.rateMax >= form.rateMin)
        );
      case 3:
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
    setForm((p) => ({ ...p, skills: [...p.skills, t] }));
    setSearchQuery('');
    setCustomSkillInput('');
  };

  const removeSkill = (skill: string) => {
    setForm((p) => ({ ...p, skills: p.skills.filter((s) => s !== skill) }));
  };

  const handleNext = async () => {
    if (step < 3 && canProceed()) {
      if (step === 2 && form.rateType === 'fixed') {
        setForm((p) => ({ ...p, rateMax: p.rateMin }));
      }
      setStep(step + 1);
      return;
    }
    if (step === 3 && canProceed()) {
      setSubmitting(true);
      try {
        const draft: SkillOfferingDraft = {
          title: form.title.trim(),
          description: form.description.trim(),
          skills: form.skills,
          rateType: form.rateType,
          serviceArea:
            form.serviceAreas.length > 0 ? form.serviceAreas.slice(0, 5).join(' · ') : undefined,
          isNegotiable: form.rateType === 'negotiable' ? true : form.isNegotiable,
        };
        if (form.rateType !== 'negotiable') {
          draft.rateMin = form.rateMin;
          if (form.rateType !== 'fixed') draft.rateMax = form.rateMax;
        }
        await onSubmit(draft);
        if (user?.uid) {
          const customSkills = form.skills.filter((skill) => !catalogHasSkill(skill));
          await Promise.all(
            customSkills.map((skill) => publishSharedSkillLabel(skill, user.uid).catch(() => undefined)),
          );
        }
        onPublished?.();
        successToast(
          initialOffering ? 'Offering updated' : 'Offering published',
          initialOffering
            ? 'Synced with your jobs list.'
            : 'Clients can now view and inquire about your offering.',
        );
        onBack();
      } catch (e) {
        console.error(e);
        errorToast('Failed to save', e instanceof Error ? e.message : 'Please try again.');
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
              {initialOffering ? 'Edit offering' : 'Service offering'}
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
                Describe your service offering. Make it clear and appealing to clients.
              </p>
              
              <div className="bg-wh rounded-3xl p-6 shadow-sm border border-line space-y-6">
                {/* Title Section */}
                <div>
                  <label className="font-body text-sm font-bold text-i3 uppercase tracking-wide">Title</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder='e.g. "Aircon cleaning & minor repair"'
                    maxLength={120}
                    className="mt-1.5 w-full text-base font-body text-i0 border-0 border-b-2 border-line focus:border-d60 focus:outline-none bg-transparent placeholder:text-i3 pb-1"
                  />
                  <p className="text-xs text-i3 mt-1.5 text-right">{form.title.length}/120</p>
                </div>

                <hr className="border-line" />

                {/* Description Section */}
                <div>
                  <label className="font-body text-sm font-bold text-i3 uppercase tracking-wide block mb-1.5">Description</label>
                  <div className="relative rounded-2xl border border-line bg-wh focus-within:border-d60 focus-within:ring-1 focus-within:ring-d60 overflow-hidden">
                    <textarea
                      value={form.description}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          description: e.target.value.slice(0, 2000),
                        }))
                      }
                      rows={6}
                      className="w-full px-4 py-3 font-body text-base text-i0 focus:outline-none resize-none min-h-[160px] bg-wh border-0"
                      placeholder="e.g. I clean split-type and window AC units; includes a basic check-up of the power cord..."
                    />
                    <div className="flex items-center justify-between border-t border-line/50 bg-d5/30 px-3 py-2">
                      <span className="text-xs text-i3">{form.description.trim().length}/2000 (min 20)</span>
                      <MicDictationButton
                        className="shrink-0 size-10 min-h-0 min-w-0 p-0 border border-d60/35 bg-wh text-d60 rounded-xl hover:bg-d5 active:scale-[0.98]"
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
                  </div>
                </div>

                <hr className="border-line" />

                {/* Skill Tags Section */}
                <div className="space-y-4">
                  <div>
                    <label className="block font-body text-sm font-bold text-i3 uppercase tracking-wide mb-1">
                      Choose or Add Custom Skills
                    </label>
                    <p className="text-xs text-i2 font-body mb-3">
                      Select related skills to help clients find you. Up to {MAX_SKILLS} skills.
                    </p>
                    
                    <div className="flex flex-wrap gap-1.5 mb-3 max-h-24 overflow-y-auto pb-1">
                      {categories.slice(0, 8).map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setSelectedCategory(selectedCategory === c ? null : c)}
                          className={`px-3 py-1.5 rounded-full text-xs font-body font-bold border min-h-[32px] ${
                            selectedCategory === c ? 'bg-d60 text-wh border-d60' : 'bg-d5 text-i1 border-line'
                          }`}
                        >
                          {c.split(' ')[0]}
                        </button>
                      ))}
                    </div>
                    
                    <div className="relative mb-3">
                      <div className="relative h-12 flex items-center bg-wh border border-line/50 shadow-sm rounded-2xl px-4 focus-within:ring-2 focus-within:ring-d60 focus-within:border-d60 transition-all">
                        <Search className="w-5 h-5 text-i3 mr-2 shrink-0 pointer-events-none" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          onFocus={() => setActiveSearchFocus(true)}
                          onBlur={() => setTimeout(() => setActiveSearchFocus(false), 200)}
                          placeholder="Search skills..."
                          className="flex-1 h-full bg-transparent font-body text-sm text-i0 outline-none placeholder:text-i3"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="p-1 hover:bg-bg rounded-full text-i3 hover:text-i1 transition-colors shrink-0"
                            aria-label="Clear search"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Autocomplete Suggestions dropdown */}
                      {activeSearchFocus && (
                        <div className="absolute top-[calc(100%+4px)] left-0 right-0 z-[130] bg-wh border border-line/60 rounded-2xl shadow-xl overflow-hidden pointer-events-auto">
                          {searchSuggestions.map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onMouseDown={() => addSkill(suggestion)}
                              className="w-full text-left px-4 py-3 hover:bg-d5 border-b border-line/30 last:border-b-0 font-body text-sm text-i1 flex items-center gap-2.5 transition-colors"
                            >
                              <Search className="w-4 h-4 text-i3" />
                              <span>{suggestion}</span>
                            </button>
                          ))}
                          {/* Inline add: show when query doesn't match any catalog skill */}
                          {searchQuery.trim().length > 1 &&
                            !catalogHasSkill(searchQuery.trim()) &&
                            !form.skills.includes(searchQuery.trim()) &&
                            form.skills.length < MAX_SKILLS && (
                              <button
                                type="button"
                                onMouseDown={() => addSkill(searchQuery)}
                                className="w-full text-left px-4 py-3 hover:bg-d5/80 font-body text-sm text-d60 flex items-center gap-2.5 transition-colors border-t border-line/40 font-semibold"
                              >
                                <span className="text-d60">+</span>
                                <span>Add &ldquo;<strong>{searchQuery.trim()}</strong>&rdquo; as a new skill</span>
                              </button>
                            )}
                          {searchSuggestions.length === 0 && searchQuery.trim().length <= 1 && (
                            <p className="px-4 py-3 font-body text-sm text-i3">Type to search skills...</p>
                          )}
                        </div>
                      )}
                    </div>


                  </div>

                  {filteredSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto border border-dashed border-line p-2 rounded-xl bg-d5/10">
                      {filteredSkills.slice(0, 30).map((skill) => (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => addSkill(skill)}
                          disabled={form.skills.length >= MAX_SKILLS}
                          className="px-2.5 py-1 rounded-lg bg-wh border border-line text-xs font-body font-medium text-i0 hover:border-d60 disabled:opacity-40"
                        >
                          + {skill}
                        </button>
                      ))}
                    </div>
                  )}

                  {form.skills.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-bold text-i3">Selected Skills ({form.skills.length}/{MAX_SKILLS}):</p>
                      <div className="flex flex-wrap gap-1.5">
                        {form.skills.map((skill) => (
                          <button
                            key={skill}
                            type="button"
                            onClick={() => removeSkill(skill)}
                            className="px-2.5 py-1 rounded-lg bg-d10 text-d80 text-xs font-body font-bold hover:bg-d20"
                          >
                            {skill} ×
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="s2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-5"
            >
              <p className="font-body text-base text-i2 text-center max-w-sm mx-auto">
                Set your pricing models and define where you can offer this service.
              </p>

              {/* Pricing Card */}
              <div className="bg-wh rounded-3xl p-6 shadow-sm border border-line space-y-4">
                <div>
                  <label className="font-body text-sm font-bold text-i3 uppercase tracking-wide block mb-3">Rate Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        ['negotiable', 'Negotiable'],
                        ['fixed', 'Fixed price'],
                        ['hourly', 'Hourly'],
                        ['daily', 'Daily'],
                      ] as const
                    ).map(([type, label]) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, rateType: type }))}
                        className={`py-3 rounded-xl font-body font-bold text-sm min-h-[44px] transition-all ${
                          form.rateType === type ? 'bg-g50 text-wh shadow-sm' : 'bg-g10 text-g60 border border-line/60 hover:bg-g10/60'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {form.rateType !== 'negotiable' && (
                  <div className="pt-3 border-t border-line/50 space-y-3">
                    {form.rateType === 'fixed' ? (
                      <div>
                        <label className="block font-body text-sm font-semibold text-i1 mb-1.5">
                          Amount (₱)
                        </label>
                        <div className="relative rounded-xl border border-line focus-within:border-d60 focus-within:ring-1 focus-within:ring-d60 overflow-hidden bg-wh">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-i2 font-bold">₱</span>
                          <input
                            type="number"
                            min={50}
                            step={50}
                            value={form.rateMin || ''}
                            onChange={(e) =>
                              setForm((p) => ({ ...p, rateMin: Math.max(0, parseInt(e.target.value, 10) || 0) }))
                            }
                            className="w-full pl-8 pr-4 py-3 font-brand font-bold text-base focus:outline-none bg-transparent"
                            placeholder="0"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-body text-sm font-semibold text-i1 mb-1.5">
                            From (₱)
                          </label>
                          <div className="relative rounded-xl border border-line focus-within:border-d60 focus-within:ring-1 focus-within:ring-d60 overflow-hidden bg-wh">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-i2 font-bold">₱</span>
                            <input
                              type="number"
                              min={0}
                              step={50}
                              value={form.rateMin || ''}
                              onChange={(e) =>
                                setForm((p) => ({ ...p, rateMin: Math.max(0, parseInt(e.target.value, 10) || 0) }))
                              }
                              className="w-full pl-8 pr-4 py-3 text-base focus:outline-none bg-transparent"
                              placeholder="0"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block font-body text-sm font-semibold text-i1 mb-1.5">
                            To (₱)
                          </label>
                          <div className="relative rounded-xl border border-line focus-within:border-d60 focus-within:ring-1 focus-within:ring-d60 overflow-hidden bg-wh">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-i2 font-bold">₱</span>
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
                              className="w-full pl-8 pr-4 py-3 text-base focus:outline-none bg-transparent"
                              placeholder="0"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Negotiable Checkbox */}
                    <label className="flex items-center gap-3 cursor-pointer select-none group pt-1">
                      <div className="relative flex items-center justify-center">
                        <input
                          type="checkbox"
                          checked={form.isNegotiable}
                          onChange={(e) => setForm((p) => ({ ...p, isNegotiable: e.target.checked }))}
                          className="sr-only"
                        />
                        <div className={`size-5 rounded-md border-2 transition-all flex items-center justify-center ${
                          form.isNegotiable ? 'bg-g50 border-g50 text-wh shadow-sm' : 'border-line bg-wh group-hover:border-i3'
                        }`}>
                          {form.isNegotiable && (
                            <Check className="size-3.5 stroke-[3.5px]" />
                          )}
                        </div>
                      </div>
                      <span className="font-body text-sm font-semibold text-i1 group-hover:text-i0 transition-colors">
                        Rate is negotiable (clients can negotiate the price)
                      </span>
                    </label>
                  </div>
                )}
              </div>

              {/* Service Area Card */}
              <div className="bg-wh rounded-3xl p-6 shadow-sm border border-line space-y-4">
                <div>
                  <label className="font-body text-sm font-bold text-i3 uppercase tracking-wide block mb-1.5">
                    Service Area — up to 5 cities (optional)
                  </label>
                  <p className="text-xs text-i2 font-body mb-3">
                    Search and select from validated PH addresses.
                  </p>
                  <input
                    type="search"
                    value={cityQuery}
                    onChange={(e) => setCityQuery(e.target.value)}
                    placeholder="e.g. Cebu City, Davao..."
                    className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm font-body focus:border-d60 focus:outline-none bg-wh"
                    disabled={form.serviceAreas.length >= 5}
                  />
                </div>

                {cityHits.length > 0 && form.serviceAreas.length < 5 && (
                  <div className="max-h-36 overflow-y-auto rounded-xl border border-line divide-y divide-line bg-wh shadow-inner">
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
                        className="w-full text-left px-3.5 py-2.5 font-body text-sm text-i0 hover:bg-d5 transition-colors"
                      >
                        {hit.displayName}
                      </button>
                    ))}
                  </div>
                )}

                {form.serviceAreas.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-i3">Selected Cities ({form.serviceAreas.length}/5):</p>
                    <div className="flex flex-wrap gap-1.5">
                      {form.serviceAreas.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() =>
                            setForm((p) => ({ ...p, serviceAreas: p.serviceAreas.filter((x) => x !== c) }))
                          }
                          className="px-2.5 py-1 rounded-full bg-d10 text-d80 text-xs font-body font-bold hover:bg-d20"
                        >
                          {c} ×
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="s3"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-5"
            >
              <p className="font-body text-base text-i2 text-center max-w-sm mx-auto">
                Review your service offering card before publishing.
              </p>

              {/* Review Card */}
              <div className="bg-wh rounded-[24px] border border-line shadow-lg overflow-hidden divide-y divide-line">
                {/* Header section (Service Title & Rate) */}
                <div className="p-6 bg-gradient-to-br from-wh to-d5/20 space-y-3">
                  <span className="font-brand text-xs font-bold uppercase tracking-widest text-d60">Service Offering Summary</span>
                  <h3 className="font-brand font-extrabold text-2xl text-i0 leading-tight break-words">{form.title || 'Untitled Offering'}</h3>
                  
                  <div className="flex flex-wrap items-baseline gap-2 pt-1.5">
                    <span className="font-brand text-3xl font-extrabold text-g50">
                      {form.rateType === 'negotiable'
                        ? 'Negotiable'
                        : form.rateType === 'fixed'
                          ? `₱${form.rateMin.toLocaleString()}`
                          : `₱${form.rateMin.toLocaleString()} – ₱${form.rateMax.toLocaleString()}`}
                    </span>
                    {form.rateType !== 'negotiable' && (
                      <span className="font-body text-base font-semibold text-i2">
                        ({form.rateType})
                      </span>
                    )}
                    {(form.rateType === 'negotiable' || form.isNegotiable) && (
                      <span className="ml-1.5 rounded-full bg-g10 border border-g50/20 px-2.5 py-0.5 font-body text-xs font-bold text-g60">
                        Negotiable
                      </span>
                    )}
                  </div>
                </div>

                {/* Description details */}
                <div className="p-6 space-y-4">
                  <div className="space-y-1.5">
                    <span className="font-brand text-xs font-bold uppercase tracking-wider text-i3 block">Description</span>
                    <p className="text-base text-i1 font-body leading-relaxed whitespace-pre-wrap">{form.description || 'No description provided.'}</p>
                  </div>

                  {form.skills.length > 0 && (
                    <div className="space-y-2">
                      <span className="font-brand text-xs font-bold uppercase tracking-wider text-i3 block">Associated Skills</span>
                      <div className="flex flex-wrap gap-2">
                        {form.skills.map((s) => (
                          <span key={s} className="px-3 py-1.5 rounded-xl bg-d5 text-d80 text-sm font-semibold border border-line">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {form.serviceAreas.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <span className="font-brand text-xs font-bold uppercase tracking-wider text-i3 block">Service Area / Coverage</span>
                      <p className="text-base text-i1 font-body font-semibold">
                        {form.serviceAreas.slice(0, 5).join(' · ')}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Notification Card */}
              <div className="rounded-3xl border border-pos/30 bg-pos-bg p-5 flex gap-3.5 shadow-sm">
                <CheckCircle className="w-6 h-6 text-pos shrink-0 mt-0.5" />
                <p className="text-sm text-i0 font-body leading-relaxed">
                  Tap Apply to save to the database. You can manage this anytime under My Service Offerings in My Jobs tab.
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
              Back
            </Button>
          )}
          <Button
            onClick={() => void handleNext()}
            disabled={!canProceed() || submitting}
            className={`${step === 1 ? 'w-full' : 'flex-1'} h-12 font-body font-bold rounded-xl bg-a50 hover:bg-a60 text-wh shadow-md disabled:opacity-45`}
          >
            {step === 3 ? (
              submitting ? 'Saving...' : 'Apply'
            ) : (
              <span className="flex items-center justify-center gap-2">
                Next
                <ChevronRight className="w-4 h-4" />
              </span>
            )}
          </Button>
        </div>
        {!canProceed() && [1, 2].includes(step) && (
          <p className="text-sm text-neg text-center mt-2 font-body">
            {step === 1 && (
              !form.title.trim() || form.title.trim().length < 5
                ? 'Please enter a title (at least 5 characters)'
                : form.description.trim().length < 20
                  ? 'Please enter a description (at least 20 characters)'
                  : 'Select at least one skill'
            )}
            {step === 2 &&
              (cityQuery.trim()
                ? 'Select a location from the suggestions or clear the search field.'
                : 'Set a valid rate or select Negotiable')}
          </p>
        )}
      </div>
    </div>
  );
};
