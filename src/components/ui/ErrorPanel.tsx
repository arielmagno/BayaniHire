import { motion } from 'framer-motion';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import React from 'react';
import { fadeUp } from '../../lib/motion';
import { cn } from '../../lib/utils';
import { Button } from './Button';
import { LogoBadge } from './Logo';

export interface ErrorPanelProps {
  title: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
  onBack?: () => void;
  backLabel?: string;
  /** Show brand mark above the error (full-screen load failures) */
  showBrand?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Shared load-failure panel with optional Retry (Dagat) — one Apoy only if
 * the parent screen has no other primary CTA.
 */
export const ErrorPanel: React.FC<ErrorPanelProps> = ({
  title,
  description,
  retryLabel = 'Try again',
  onRetry,
  onBack,
  backLabel = 'Go back',
  showBrand = false,
  compact = false,
  className,
}) => {
  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="show"
      role="alert"
      className={cn(
        'mx-auto flex w-full max-w-sm flex-col items-center rounded-[28px] border border-line bg-wh text-center shadow-sm',
        compact ? 'px-5 py-8' : 'px-6 py-12',
        className,
      )}
    >
      {showBrand ? <LogoBadge size={40} className="mb-4" /> : null}
      <span
        className={cn(
          'mb-4 flex items-center justify-center rounded-full bg-neg-bg text-neg',
          compact ? 'h-12 w-12' : 'h-16 w-16',
        )}
      >
        <AlertTriangle className={compact ? 'h-6 w-6' : 'h-8 w-8'} aria-hidden />
      </span>
      <h3
        className={cn(
          'font-brand font-bold text-i0',
          compact ? 'text-base' : 'text-lg',
        )}
      >
        {title}
      </h3>
      {description ? (
        <p className="mt-2 font-body text-sm leading-relaxed text-i2">{description}</p>
      ) : null}
      <div className={cn('flex w-full flex-col gap-2', compact ? 'mt-4' : 'mt-6')}>
        {onRetry ? (
          <Button type="button" variant="secondary" fullWidth onClick={onRetry}>
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
            {retryLabel}
          </Button>
        ) : null}
        {onBack ? (
          <Button type="button" variant="ghost" fullWidth onClick={onBack}>
            {backLabel}
          </Button>
        ) : null}
      </div>
    </motion.div>
  );
};

export default ErrorPanel;
