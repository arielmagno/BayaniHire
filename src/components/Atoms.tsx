/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Check, Hammer, Drill, Pipette as Pipe, WashingMachine, Paintbrush, Tent } from 'lucide-react';
import { motion } from 'motion/react';

type CategoryIcons = Record<string, React.ReactNode | null>;

const CATEGORY_ICONS: CategoryIcons = {
  'All': null,
  'Plumbing': <Pipe className="w-6 h-6" />,
  'Power Tools': <Drill className="w-6 h-6" />,
  'Electrical': <Hammer className="w-6 h-6" />,
  'Cleaning': <WashingMachine className="w-6 h-6" />,
  'Maintenance': <Paintbrush className="w-6 h-6" />,
  'Outdoor': <Tent className="w-6 h-6" />,
  'Tools': <Hammer className="w-6 h-6" />
};
interface KBCategoryBarProps {
  categories: string[];
  selected: string;
  onSelect: (cat: string) => void;
}

export function KB_CategoryBar({ categories, selected, onSelect }: KBCategoryBarProps) {
  return (
    <div className="flex items-center gap-8 overflow-x-auto pb-4 no-scrollbar px-2">
      {categories.map((cat: string) => (
        <button
          key={cat}
          onClick={() => onSelect(cat)}
          className={`flex flex-col items-center gap-2 min-w-fit transition-all relative pb-2 group`}
        >
          <div className={`transition-colors ${selected === cat ? 'text-gray-900 scale-110' : 'text-gray-400 group-hover:text-gray-600'}`}>
            {CATEGORY_ICONS[cat] || <div className="w-6 h-6 rounded-full border-2 border-current" />}
          </div>
          <span className={`text-xs font-semibold whitespace-nowrap ${selected === cat ? 'text-gray-900' : 'text-gray-400 group-hover:text-gray-600'}`}>
            {cat}
          </span>
          {selected === cat && (
            <motion.div 
              layoutId="active-cat-underline"
              className="absolute bottom-0 h-0.5 bg-gray-900 w-full"
            />
          )}
        </button>
      ))}
    </div>
  );
}

interface ButtonProps {
  kids?: React.ReactNode;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  disabled?: boolean;
  className?: string;
}

export function KB_BayanihanButton({ kids, onClick, disabled, className = '' }: ButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      disabled={disabled}
      className={`w-full bg-bayanihan-teal text-white font-bold py-4 px-6 rounded-xl transition-colors hover:bg-bayanihan-teal-light disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${className}`}
    >
      {kids}
    </motion.button>
  );
}

export function KB_HustleButton({ kids, onClick, disabled, className = '' }: ButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      disabled={disabled}
      className={`bg-mango-yellow text-gray-900 font-bold py-2 px-4 rounded-lg text-sm transition-colors hover:bg-mango-yellow-dark disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${className}`}
    >
      {kids}
    </motion.button>
  );
}

interface SegmentedOption { value: string; label: React.ReactNode }
interface SegmentedProps { options: SegmentedOption[]; value: string; onChange: (v: string) => void; className?: string }

export function KB_SegmentedControl({ options, value, onChange, className = '' }: SegmentedProps) {
  return (
    <div className={`flex bg-gray-100 p-1 rounded-full w-full ${className}`}>
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={`relative flex-1 py-2 text-sm font-medium rounded-full transition-all ${
            value === option.value ? 'text-white' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          {value === option.value && (
            <motion.div
              layoutId="active-pill"
              className="absolute inset-0 bg-bayanihan-teal rounded-full"
              transition={{ type: 'spring', duration: 0.5 }}
            />
          )}
          <span className="relative z-10">{option.label}</span>
        </button>
      ))}
    </div>
  );
}

export function KB_TrustBadge({ isVerified }: { isVerified: boolean }) {
  if (!isVerified) return null;
  return (
    <div className="absolute top-3 left-3 bg-bayanihan-teal rounded-full p-1 shadow-lg border-2 border-white">
      <Check className="w-3 h-3 text-white" strokeWidth={4} />
    </div>
  );
}
