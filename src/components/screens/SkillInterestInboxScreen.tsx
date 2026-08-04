/**
 * Worker inbox: hirers who tapped Interesado on this worker's skill offerings.
 */

import { motion } from 'framer-motion';
import { ArrowLeft, Heart, MessageCircle } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import {
  getSkillOfferingInterestInboxForWorker,
  type SkillOfferingInterestInboxItem,
} from '../../lib/skillOfferingAPI';
import { Button } from '../ui';
import { LogoBadge } from '../ui/Logo';

export interface SkillInterestInboxScreenProps {
  workerId: string;
  onBack: () => void;
  onMessageHirer: (hirerId: string) => void | Promise<void>;
  initialOfferingId?: string;
  initialHirerId?: string;
}

function formatWhen(d: Date): string {
  try {
    return d.toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return d.toISOString();
  }
}

export const SkillInterestInboxScreen: React.FC<SkillInterestInboxScreenProps> = ({
  workerId,
  onBack,
  onMessageHirer,
  initialOfferingId,
  initialHirerId,
}) => {
  const [items, setItems] = useState<SkillOfferingInterestInboxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [msgBusyId, setMsgBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await getSkillOfferingInterestInboxForWorker(workerId);
      setItems(rows);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load interest inbox.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [workerId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleMsg = async (hirerId: string) => {
    setMsgBusyId(hirerId);
    try {
      await onMessageHirer(hirerId);
    } finally {
      setMsgBusyId(null);
    }
  };

  const visibleItems = items.filter((row) => {
    if (initialOfferingId && row.offeringId !== initialOfferingId) return false;
    if (initialHirerId && row.hirerId !== initialHirerId) return false;
    return true;
  });

  return (
    <div data-presence="operational" className="flex min-h-screen flex-col bg-bg font-body text-i0">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-wh px-4 py-3 pt-safe">
        <button
          type="button"
          onClick={onBack}
          className="flex size-11 items-center justify-center rounded-xl text-d60 hover:bg-d10 active:scale-[0.98] transition-transform focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
          aria-label="Back"
        >
          <ArrowLeft className="size-6" />
        </button>
        <LogoBadge size={28} />
        <div className="min-w-0 flex-1">
          <h1 className="font-brand text-lg font-extrabold text-i0">Clients Interested</h1>
          <p className="font-body text-xs text-i2">Clients who expressed interest in your service offerings</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 pb-8">
        {loading ? (
          <p className="py-8 text-center font-body text-sm text-i2">Loading...</p>
        ) : error ? (
          <div className="rounded-[20px] border border-neg/30 bg-wh px-4 py-6 text-center shadow-sm">
            <p className="font-body text-sm text-neg">{error}</p>
            <Button variant="outline" className="mt-4 border-2" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        ) : visibleItems.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center rounded-[28px] border-2 border-dashed border-line bg-wh px-6 py-12 text-center shadow-sm"
          >
            <Heart className="mb-3 size-12 text-a50/30" strokeWidth={1.5} />
            <p className="font-brand text-base font-bold text-i0">
              {items.length === 0 ? 'No interest yet' : 'This interest could not be found'}
            </p>
            <p className="mt-2 max-w-xs font-body text-sm leading-relaxed text-i2">
              {items.length === 0
                ? 'When clients tap "Interested" on your service offerings, they will appear here.'
                : 'It may have been removed or already cleared from your interest inbox.'}
            </p>
          </motion.div>
        ) : (
          <ul className="space-y-3">
            {visibleItems.map((row) => {
              const isHighlighted =
                (!!initialOfferingId && row.offeringId === initialOfferingId) ||
                (!!initialHirerId && row.hirerId === initialHirerId);

              return (
              <motion.li
                key={`${row.offeringId}-${row.hirerId}`}
                layout
                className={`rounded-[28px] p-5 shadow-sm hover:shadow-premium transition-all flex flex-col gap-3.5 ${
                  isHighlighted
                    ? 'bg-a10/40 border-2 border-a50/35'
                    : 'bg-wh border border-line'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-a10 text-a50 font-brand font-black text-base shadow-sm">
                      {row.hirerName ? row.hirerName.charAt(0).toUpperCase() : 'C'}
                    </div>
                    <div className="min-w-0">
                      <p className="font-brand text-base font-extrabold text-i0 truncate">{row.hirerName}</p>
                      <p className="font-body text-[11px] text-i3 mt-0.5">{formatWhen(row.createdAt)}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleMsg(row.hirerId)}
                    disabled={msgBusyId === row.hirerId}
                    className="flex shrink-0 items-center gap-2 rounded-2xl bg-a50 hover:bg-a60 text-wh font-body text-sm font-bold px-4 py-2.5 shadow-apoy transition-all active:scale-[0.98] disabled:opacity-60 min-h-[44px]"
                  >
                    <MessageCircle className="size-4" />
                    {msgBusyId === row.hirerId ? '…' : 'Message'}
                  </button>
                </div>

                <div className="border-t border-line/60 pt-3 flex items-center gap-2">
                  <span className="font-body text-[10px] font-bold uppercase tracking-wider text-i3">Offering:</span>
                  <span className="font-brand text-xs font-bold text-i1 bg-d5 border border-line px-2.5 py-1 rounded-lg">
                    {row.offeringTitle}
                  </span>
                </div>
              </motion.li>
            );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
