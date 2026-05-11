import React from 'react';
import { Search, Briefcase } from 'lucide-react';

export type UserMode = 'client' | 'worker';

interface ModeToggleProps {
  currentMode: UserMode;
  onChange: (mode: UserMode) => void;
}

export const ModeToggle: React.FC<ModeToggleProps> = ({ currentMode, onChange }) => {
  return (
    <div className="inline-flex items-center gap-1 p-1 bg-gray-100 rounded-full">
      <button
        onClick={() => onChange('client')}
        className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium text-sm transition-all ${
          currentMode === 'client'
            ? 'bg-[#16A696] text-white shadow-sm'
            : 'text-gray-700 hover:text-gray-900'
        }`}
      >
        <Search className="w-4 h-4" />
        <span>Kliyente</span>
      </button>
      <button
        onClick={() => onChange('worker')}
        className={`flex items-center gap-2 px-4 py-2 rounded-full font-medium text-sm transition-all ${
          currentMode === 'worker'
            ? 'bg-[#16A696] text-white shadow-sm'
            : 'text-gray-700 hover:text-gray-900'
        }`}
      >
        <Briefcase className="w-4 h-4" />
        <span>Manggagawa</span>
      </button>
    </div>
  );
};
