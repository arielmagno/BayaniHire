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

export interface SkillInterestInboxScreenProps {
  workerId: string;
  onBack: () => void;
  onMessageHirer: (hirerId: string) => void | Promise<void>;
}

function formatWhen(d: Date): string {
  try {
    return d.toLocaleString('fil-PH', {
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
      setError(e instanceof Error ? e.message : 'Hindi ma-load ang inbox.');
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

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-wh/95 px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={onBack}
          className="flex size-10 items-center justify-center rounded-xl text-d60 hover:bg-d10"
          aria-label="Bumalik"
        >
          <ArrowLeft className="size-6" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="font-brand text-lg font-extrabold text-i0">Interesado sa alok mo</h1>
          <p className="font-body text-xs text-i2">Mga client na nag-tap ng Interesado</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 pb-8">
        {loading ? (
          <p className="text-center font-body text-sm text-i2">Naglo-load…</p>
        ) : error ? (
          <div className="rounded-2xl border border-neg/30 bg-wh px-4 py-6 text-center">
            <p className="font-body text-sm text-neg">{error}</p>
            <Button variant="outline" className="mt-4" onClick={() => void load()}>
              Subukan muli
            </Button>
          </div>
        ) : items.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line bg-wh px-6 py-12 text-center"
          >
            <Heart className="mb-3 size-12 text-a50/40" strokeWidth={1.5} />
            <p className="font-brand text-base font-bold text-i0">Wala pang interesado</p>
            <p className="mt-2 max-w-xs font-body text-sm leading-relaxed text-i2">
              Kapag may nag-tap na Interesado sa isa sa mga alok mo, lilitaw sila dito.
            </p>
          </motion.div>
        ) : (
          <ul className="space-y-3">
            {items.map((row) => (
              <motion.li
                key={`${row.offeringId}-${row.hirerId}`}
                layout
                className="rounded-2xl border border-line bg-wh p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-brand text-base font-extrabold text-i0">{row.hirerName}</p>
                    <p className="mt-1 truncate font-body text-sm text-i2">
                      Alok: <span className="font-semibold text-i1">{row.offeringTitle}</span>
                    </p>
                    <p className="mt-2 font-body text-xs text-i3">{formatWhen(row.createdAt)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleMsg(row.hirerId)}
                    disabled={msgBusyId === row.hirerId}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-br from-d60 to-d50 px-3 py-2 font-body text-xs font-bold text-wh shadow-md disabled:opacity-60"
                  >
                    <MessageCircle className="size-4" />
                    {msgBusyId === row.hirerId ? '…' : 'Mensahe'}
                  </button>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
