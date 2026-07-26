import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { Inbox } from 'lucide-react';
import React from 'react';
import { fadeUp } from '../../lib/motion';
import { cn } from '../../lib/utils';
import { Button } from './Button';

export type EmptyPanelTone = 'operational' | 'immersive' | 'value';

export interface EmptyPanelProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  /** Optional tip / how-to card below the description */
  tip?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  /** Apoy for conversion CTA; Dagat for secondary discovery */
  actionVariant?: 'primary' | 'secondary' | 'outline';
  tone?: EmptyPanelTone;
  compact?: boolean;
  className?: string;
  children?: React.ReactNode;
}

const TONE: Record<
  EmptyPanelTone,
  { wrap: string; iconWrap: string; icon: string; title: string; body: string }
> = {
  operational: {
    wrap: 'bg-wh border border-line shadow-sm',
    iconWrap: 'bg-d5 text-d60',
    icon: 'text-d60',
    title: 'text-i0',
    body: 'text-i2',
  },
  immersive: {
    wrap: 'bg-wh/10 border border-wh/15',
    iconWrap: 'bg-wh/15 text-wh',
    icon: 'text-wh/85',
    title: 'text-wh',
    body: 'text-wh/75',
  },
  value: {
    wrap: 'bg-wh border border-line shadow-sm',
    iconWrap: 'bg-g10 text-g60',
    icon: 'text-g60',
    title: 'text-i0',
    body: 'text-i2',
  },
};

/**
 * Shared empty-list / empty-screen panel (operational default).
 * Use for discovery, matches, jobs, portfolio — not full-screen swipe EmptyState.
 */
export const EmptyPanel: React.FC<EmptyPanelProps> = ({
  icon: Icon = Inbox,
  title,
  description,
  tip,
  actionLabel,
  onAction,
  actionVariant = 'secondary',
  tone = 'operational',
  compact = false,
  className,
  children,
}) => {
  const styles = TONE[tone];

  return (
    <motion.div
      variants={fadeUp}
      initial="hidden"
      animate="show"
      className={cn(
        'mx-auto flex w-full max-w-md flex-col items-center rounded-[28px] text-center',
        compact ? 'px-5 py-8' : 'px-6 py-12',
        styles.wrap,
        className,
      )}
    >
      <span
        className={cn(
          'mb-4 flex items-center justify-center rounded-2xl',
          compact ? 'h-14 w-14' : 'h-20 w-20',
          styles.iconWrap,
        )}
      >
        <Icon
          className={cn(compact ? 'h-7 w-7' : 'h-10 w-10', styles.icon)}
          strokeWidth={1.8}
          aria-hidden
        />
      </span>
      <h3
        className={cn(
          'font-brand font-bold',
          compact ? 'text-lg' : 'text-xl',
          styles.title,
        )}
      >
        {title}
      </h3>
      {description ? (
        <p
          className={cn(
            'mt-2 max-w-sm font-body leading-relaxed',
            compact ? 'text-sm' : 'text-base',
            styles.body,
          )}
        >
          {description}
        </p>
      ) : null}
      {tip ? <div className="mt-5 w-full text-left">{tip}</div> : null}
      {children}
      {actionLabel && onAction ? (
        <Button
          type="button"
          variant={actionVariant}
          size={compact ? 'sm' : 'md'}
          className="mt-6"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      ) : null}
    </motion.div>
  );
};

export default EmptyPanel;
