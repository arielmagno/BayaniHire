import { motion } from 'framer-motion';
import React from 'react';
import { cn } from '../../lib/utils';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  disabled = false,
  label,
  size = 'md',
}) => {
  const sizes = {
    sm: {
      track: 'w-11 h-6',
      thumb: 'w-5 h-5',
      translate: 'translate-x-[22px]',
    },
    md: {
      track: 'w-14 h-7',
      thumb: 'w-6 h-6',
      translate: 'translate-x-[30px]',
    },
    lg: {
      track: 'w-16 h-8',
      thumb: 'w-7 h-7',
      translate: 'translate-x-[34px]',
    },
  };

  const { track, thumb, translate } = sizes[size];

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={cn(
        'group relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl transition-transform duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-d60 active:scale-[0.98]',
        disabled && 'opacity-50 cursor-not-allowed',
      )}
    >
      <span
        className={cn(
          'relative inline-flex items-center rounded-full transition-colors duration-200',
          track,
          checked ? 'bg-pos group-hover:bg-pos-light' : 'bg-i3',
        )}
      >
        <motion.span
          layout
          transition={{
            type: 'spring',
            stiffness: 700,
            damping: 35,
          }}
          className={cn(
            'inline-block rounded-full bg-wh shadow-sm ring-1',
            thumb,
            checked ? `${translate} ring-pos/20` : 'translate-x-0.5 ring-i3/20',
          )}
        />
      </span>
    </button>
  );
};

export default ToggleSwitch;
