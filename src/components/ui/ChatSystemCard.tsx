/**
 * ChatSystemCard — shared shell for in-chat system events (Kapít focused).
 * Use for applications, invitations, booking notices, and similar centered cards.
 */

import React from 'react';
import { cn } from '../../lib/utils';

interface ChatSystemCardProps {
  icon: React.ReactNode;
  /** Icon tile tone */
  tone?: 'dagat' | 'apoy' | 'araw' | 'pos' | 'neutral';
  title: string;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

const TONE: Record<NonNullable<ChatSystemCardProps['tone']>, string> = {
  dagat: 'bg-d60 text-wh',
  apoy: 'bg-a50 text-wh',
  araw: 'bg-g50 text-wh',
  pos: 'bg-pos text-wh',
  neutral: 'bg-d5 text-d70',
};

export const ChatSystemCard: React.FC<ChatSystemCardProps> = ({
  icon,
  tone = 'dagat',
  title,
  subtitle,
  children,
  footer,
  className,
}) => {
  return (
    <div
      className={cn(
        'mx-auto w-full max-w-md overflow-hidden rounded-[28px] border border-line bg-wh p-4 font-body shadow-sm',
        className,
      )}
    >
      <div className="mb-3 flex items-start gap-3">
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
            TONE[tone],
          )}
          aria-hidden
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-brand text-[15px] font-extrabold tracking-tight text-i0">{title}</p>
          {subtitle ? <div className="mt-1.5">{subtitle}</div> : null}
        </div>
      </div>
      {children}
      {footer ? <div className="mt-3 border-t border-line pt-3">{footer}</div> : null}
    </div>
  );
};

export const ChatStatusPill: React.FC<{
  tone: 'pending' | 'success' | 'danger' | 'info' | 'muted';
  icon?: React.ReactNode;
  children: React.ReactNode;
  pulse?: boolean;
}> = ({ tone, icon, children, pulse }) => {
  const styles = {
    pending: 'bg-a50/10 text-a50',
    success: 'bg-pos/10 text-pos',
    danger: 'bg-neg/10 text-neg',
    info: 'bg-d5 text-d70',
    muted: 'bg-bg text-i2',
  } as const;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-body text-[11px] font-bold',
        styles[tone],
      )}
    >
      {pulse ? (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" aria-hidden />
      ) : null}
      {icon}
      {children}
    </span>
  );
};
