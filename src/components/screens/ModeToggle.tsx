import { Briefcase, Search } from 'lucide-react';
import React from 'react';
import { useTranslation } from '../../context/TranslationContext';

export type UserMode = 'client' | 'worker';

interface ModeToggleProps {
  currentMode: UserMode;
  onChange: (mode: UserMode) => void;
  className?: string;
}

export const ModeToggle: React.FC<ModeToggleProps> = ({
  currentMode,
  onChange,
  className = '',
}) => {
  const { t } = useTranslation();

  return (
    <div
      className={`inline-flex w-full items-center gap-1 rounded-full border border-line bg-bg p-1 font-body ${className}`}
    >
      <button
        type="button"
        onClick={() => onChange('client')}
        className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 ${
          currentMode === 'client'
            ? 'bg-d60 text-wh shadow-sm'
            : 'text-i2 hover:bg-d5 hover:text-i0'
        }`}
      >
        <Search className="h-4 w-4" aria-hidden />
        <span>{t('mode.hire')}</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('worker')}
        className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 ${
          currentMode === 'worker'
            ? 'bg-d60 text-wh shadow-sm'
            : 'text-i2 hover:bg-d5 hover:text-i0'
        }`}
      >
        <Briefcase className="h-4 w-4" aria-hidden />
        <span>{t('mode.offer')}</span>
      </button>
    </div>
  );
};
