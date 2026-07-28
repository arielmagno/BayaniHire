/**
 * RateOfferChatCard — in-chat rate negotiation (Kapít / Araw).
 * Actions only for the recipient while status is pending.
 */

import { CheckCircle2, DollarSign, XCircle } from 'lucide-react';
import React from 'react';
import { cn, formatPHP } from '../../lib/utils';
import { Button } from './Button';
import { ChatStatusPill } from './ChatSystemCard';

export type RateOfferStatus = 'pending' | 'accepted' | 'declined' | string;

interface RateOfferChatCardProps {
  amount: number;
  text: string;
  status?: RateOfferStatus;
  /** True when current user sent this offer */
  isMine: boolean;
  onAccept?: () => void;
  onDecline?: () => void;
  onCounter?: () => void;
  /** Client: continue to Book worker with this agreed amount */
  onBookAtAgreedRate?: () => void;
  bookAtAgreedLabel?: string;
  className?: string;
}

export const RateOfferChatCard: React.FC<RateOfferChatCardProps> = ({
  amount,
  text,
  status = 'pending',
  isMine,
  onAccept,
  onDecline,
  onCounter,
  onBookAtAgreedRate,
  bookAtAgreedLabel,
  className,
}) => {
  const canRespond = !isMine && status === 'pending' && Boolean(onAccept) && Boolean(onDecline);
  const showBookAtRate =
    status === 'accepted' && amount > 0 && Boolean(onBookAtAgreedRate);

  return (
    <div
      className={cn(
        'w-full min-w-[220px] overflow-hidden rounded-[20px] border bg-wh p-3.5 shadow-sm',
        isMine ? 'border-g50/40' : 'border-line',
        className,
      )}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-g50 text-wh">
            <DollarSign className="h-4 w-4" aria-hidden />
          </div>
          <span className="font-brand text-sm font-extrabold tracking-tight text-i0">
            Rate offer
          </span>
        </div>
        {status === 'pending' ? (
          <ChatStatusPill tone="pending" pulse>
            Pending
          </ChatStatusPill>
        ) : status === 'accepted' ? (
          <ChatStatusPill tone="success" icon={<CheckCircle2 size={12} aria-hidden />}>
            Accepted
          </ChatStatusPill>
        ) : status === 'declined' ? (
          <ChatStatusPill tone="danger" icon={<XCircle size={12} aria-hidden />}>
            Declined
          </ChatStatusPill>
        ) : null}
      </div>

      <p className="font-brand text-2xl font-extrabold tracking-tight text-g60">
        {formatPHP(amount)}
      </p>
      {text ? (
        <p className="mt-1.5 font-body text-sm leading-relaxed text-i1">{text}</p>
      ) : null}

      {canRespond ? (
        <div className="mt-3 space-y-2">
          <Button type="button" variant="primary" size="sm" fullWidth onClick={onAccept}>
            Accept
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="soft" size="sm" fullWidth onClick={onCounter}>
              Counter
            </Button>
            <Button type="button" variant="outline" size="sm" fullWidth onClick={onDecline}>
              Decline
            </Button>
          </div>
        </div>
      ) : null}

      {showBookAtRate ? (
        <div className="mt-3 space-y-2">
          <p className="font-body text-xs leading-snug text-i2">
            Rate agreed — lock it in with a booking (pick dates next).
          </p>
          <Button type="button" variant="primary" size="sm" fullWidth onClick={onBookAtAgreedRate}>
            {bookAtAgreedLabel ?? `Book at ${formatPHP(amount)}`}
          </Button>
        </div>
      ) : null}

      {isMine && status === 'pending' ? (
        <p className="mt-3 font-body text-xs text-i2">Waiting for their response…</p>
      ) : null}
    </div>
  );
};
