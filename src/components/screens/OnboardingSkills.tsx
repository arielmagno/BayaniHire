/**
 * OnboardingSkills — Unified skill search + add in one field.
 *
 * UX change: The separate "add custom skill" input is removed.
 * The single search field doubles as the add field:
 *   - If the query matches catalog items → show dropdown suggestions
 *   - If no match found → show "+ Add '[query]' as new skill" inline in dropdown
 * All copy translated to English for global accessibility.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Plus, Search, X } from 'lucide-react';
import React, { useState, useMemo } from 'react';
import { FALLBACK_SKILL_TAGS } from '../../constants/skillTagsFallback';
import { cn } from '../../lib/utils';
import { getSkillSuggestions } from '../../constants/skillsCatalog';
import { LogoBadge } from '../ui/Logo';

interface OnboardingSkillsProps {
  onContinue: (skills: string[]) => void;
  onBack?: () => void;
}

const ALL_SKILLS = FALLBACK_SKILL_TAGS as readonly string[];

export const OnboardingSkills: React.FC<OnboardingSkillsProps> = ({ onContinue, onBack }) => {
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [skillSearch, setSkillSearch] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  /* Catalog suggestions that match the query */
  const searchSuggestions = useMemo(() => getSkillSuggestions(skillSearch), [skillSearch]);

  /* Is the current query value already a known skill? */
  const queryInCatalog = useMemo(
    () => ALL_SKILLS.some((s) => s.toLowerCase() === skillSearch.toLowerCase()),
    [skillSearch],
  );

  /* Is the typed value not yet selected and has enough chars to add? */
  const canAddCustom =
    skillSearch.trim().length > 1 &&
    !selectedSkills.includes(skillSearch.trim()) &&
    !queryInCatalog;

  const addSkill = (skill: string) => {
    const t = skill.trim();
    if (t && !selectedSkills.includes(t)) {
      setSelectedSkills((prev) => [...prev, t]);
    }
    setSkillSearch('');
    setDropdownOpen(false);
  };

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill],
    );
  };

  const filteredSkills = skillSearch.trim()
    ? ALL_SKILLS.filter((s) => s.toLowerCase().includes(skillSearch.toLowerCase()))
    : ALL_SKILLS;

  const handleNext = () => {
    if (selectedSkills.length > 0) onContinue(selectedSkills);
  };

  /* Show dropdown when focused and there's a query */
  const showDropdown = dropdownOpen && skillSearch.trim().length > 0;

  return (
    <div data-presence="immersive" className="min-h-screen bg-d90 flex flex-col font-body">
      {/* Header */}
      <div
        className="bg-d90 border-b border-wh/15 px-5 py-4 flex-shrink-0"
        style={{ paddingTop: 'max(16px, env(safe-area-inset-top))' }}
      >
        <div className="flex items-center justify-between mb-3">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="w-11 h-11 rounded-full bg-wh/15 border border-wh/25 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d30"
              aria-label="Go back"
            >
              <ArrowLeft className="h-5 w-5 text-wh" />
            </button>
          ) : (
            <span className="w-11" aria-hidden />
          )}
          <LogoBadge size={36} variant="white" />
          <p className="font-body text-xs text-wh/65 w-11 text-right">2 / 3</p>
        </div>
        <div className="mb-3 flex justify-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={cn(
                'rounded-full transition-all',
                i === 1
                  ? 'w-6 h-2.5 bg-a40'
                  : i < 1
                    ? 'w-2.5 h-2.5 bg-a40'
                    : 'w-2.5 h-2.5 bg-wh/25',
              )}
            />
          ))}
        </div>
        {/* Progress bar */}
        <div className="w-full h-1.5 bg-wh/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-a40 rounded-full transition-all duration-500"
            style={{ width: '66%' }}
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden flex flex-col p-5">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5"
        >
          <h1 className="font-brand font-extrabold text-[clamp(1.8rem,7vw,2.6rem)] leading-tight tracking-[-0.04em] text-wh mb-1">
            What can you do?
          </h1>
          <p className="font-body text-base text-wh/70">Pick all that apply — even just one.</p>
        </motion.div>

        {/* Selected skills */}
        <AnimatePresence>
          {selectedSkills.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-wrap gap-2 mb-4"
            >
              {selectedSkills.map((skill) => (
                <motion.span
                  key={skill}
                  layout
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="inline-flex items-center gap-1.5 bg-a40 text-wh px-3 py-1.5 rounded-full font-body text-sm font-bold shadow-sm"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    aria-label={`Remove ${skill}`}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d30"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={3} />
                  </button>
                </motion.span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Unified search + add field ── */}
        <div className="relative mb-3">
          <div className="relative h-14 flex items-center bg-wh border-2 border-line shadow-sm rounded-xl px-4 focus-within:ring-2 focus-within:ring-d30 focus-within:border-d60 transition-all">
            <Search className="w-5 h-5 text-i3 mr-2 shrink-0 pointer-events-none" />
            <input
              type="text"
              value={skillSearch}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              enterKeyHint="search"
              onChange={(e) => {
                setSkillSearch(e.target.value);
                setDropdownOpen(true);
              }}
              onFocus={() => setDropdownOpen(true)}
              onBlur={() => setTimeout(() => setDropdownOpen(false), 200)}
              placeholder="Search or add a skill..."
              className="flex-1 h-full bg-transparent font-body text-[16px] text-i0 outline-none placeholder:text-i3"
            />
            {skillSearch && (
              <button
                type="button"
                onClick={() => { setSkillSearch(''); setDropdownOpen(false); }}
                className="min-h-11 min-w-11 inline-flex items-center justify-center hover:bg-bg rounded-full text-i3 hover:text-i1 transition-colors shrink-0"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* ── Combined dropdown: suggestions + "Add" option ── */}
          {showDropdown && (
            <div className="absolute top-[calc(100%+4px)] left-0 right-0 z-[130] bg-wh border border-line rounded-[20px] shadow-toast overflow-hidden pointer-events-auto">
              {searchSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onMouseDown={() => addSkill(suggestion)}
                  className="w-full min-h-11 text-left px-4 py-3 hover:bg-d5 border-b border-line/30 last:border-b-0 font-body text-sm text-i1 flex items-center gap-2.5 transition-colors"
                >
                  <Search className="w-4 h-4 text-i3 shrink-0" />
                  <span>{suggestion}</span>
                </button>
              ))}

              {/* "Add as new skill" row — only when no exact match exists */}
              {canAddCustom && (
                <button
                  type="button"
                  onMouseDown={() => addSkill(skillSearch)}
                  className="w-full min-h-11 text-left px-4 py-3 hover:bg-d5/80 font-body text-sm text-d60 flex items-center gap-2.5 transition-colors border-t border-line/40 font-semibold"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>
                    Add &ldquo;<strong>{skillSearch.trim()}</strong>&rdquo; as a new skill
                  </span>
                </button>
              )}

              {searchSuggestions.length === 0 && !canAddCustom && (
                <p className="px-4 py-3 font-body text-sm text-i3">
                  No matches — type more to add a custom skill.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Skills grid */}
        <div className="flex-1 overflow-y-auto -mx-1 px-1 mb-3">
          <div className="flex flex-wrap gap-2">
            {filteredSkills.map((skill, i) => {
              const isSelected = selectedSkills.includes(skill);
              return (
                <motion.button
                  key={skill}
                  type="button"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: Math.min(i * 0.015, 0.3) }}
                  onClick={() => toggleSkill(skill)}
                  className={cn(
                    'min-h-11 px-3 py-2 rounded-xl font-body text-sm font-semibold border transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d30',
                    isSelected
                      ? 'bg-a40 text-wh border-a40 shadow-sm'
                      : 'bg-[var(--presence-surface)] text-wh border-wh/20 hover:border-d30',
                  )}
                >
                  {isSelected && (
                    <Check className="inline w-3 h-3 mr-1" strokeWidth={3} />
                  )}
                  {skill}
                </motion.button>
              );
            })}
            {filteredSkills.length === 0 && !showDropdown && (
              <p className="font-body text-sm text-wh/55 py-4 w-full text-center">
                No matches — type above to add a custom skill.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div
        className="px-5 py-4 bg-d90 border-t border-wh/15 flex-shrink-0"
        style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}
      >
        {selectedSkills.length > 0 && (
          <p className="font-body text-xs text-d30 font-semibold text-center mb-3">
            {selectedSkills.length} skill{selectedSkills.length !== 1 ? 's' : ''} selected
          </p>
        )}
        <button
          type="button"
          onClick={handleNext}
          disabled={selectedSkills.length === 0}
          className={cn(
            'w-full min-h-14 py-4 rounded-2xl font-body font-bold text-base transition-all',
            selectedSkills.length > 0
              ? 'bg-a50 text-wh shadow-apoy active:scale-[0.98] hover:bg-a60'
              : 'bg-wh/15 text-wh/40 cursor-not-allowed',
          )}
        >
          <span className="inline-flex items-center justify-center gap-2">
            Continue <ArrowRight className="h-5 w-5" />
          </span>
        </button>
      </div>
    </div>
  );
};

export default OnboardingSkills;
