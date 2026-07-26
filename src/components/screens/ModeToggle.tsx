import { Briefcase, Search } from 'lucide-react';
import React from 'react';

export type UserMode = 'client' | 'worker';

interface ModeToggleProps {
  currentMode: UserMode;
  onChange: (mode: UserMode) => void;
}

export const ModeToggle: React.FC<ModeToggleProps> = ({ currentMode, onChange }) => {
  return (
    <div data-presence="operational" className="inline-flex items-center gap-1 rounded-full border border-line bg-bg p-1 font-body">
      <button
        onClick={() => onChange('client')}
        className={`flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
          currentMode === 'client'
            ? 'bg-d60 text-wh shadow-sm'
            : 'text-i2 hover:bg-d5 hover:text-i0'
        }`}
      >
        <Search className="w-4 h-4" />
        <span>Hire</span>
      </button>
      <button
        onClick={() => onChange('worker')}
        className={`flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all ${
          currentMode === 'worker'
            ? 'bg-d60 text-wh shadow-sm'
            : 'text-i2 hover:bg-d5 hover:text-i0'
        }`}
      >
        <Briefcase className="w-4 h-4" />
        <span>Offer services</span>
      </button>
    </div>
  );
};
