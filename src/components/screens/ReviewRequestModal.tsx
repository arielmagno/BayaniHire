/**
 * ReviewRequestModal — worker asks a past client for a profile review via HireHero chat.
 * Strings follow app language (EN / TL). Brand: half-sheet, Dagat chrome, one Apoy send CTA.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Copy, Loader2, MessageSquare, Send, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { fetchWorkerCompletedBookingsForEarnings } from '../../lib/bookingAPI';
import { getOrCreateConversation, sendMessage } from '../../lib/messagingAPI';
import { SHEET_TRANSITION, UI_TRANSITION } from '../../lib/motion';
import { getUserProfile } from '../../lib/userAPI';
import { cn } from '../../lib/utils';
import { Avatar, useErrorToast, useSuccessToast } from '../ui';
import { Button } from '../ui/Button';

export interface ReviewRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  workerId: string;
  workerName: string;
  draftMessage: string;
  /** After send — open the HireHero chat with this thread */
  onOpenExistingChat?: (conversationId: string, otherUserId: string) => void;
}

type ClientPick = {
  clientId: string;
  name: string;
  photoURL?: string;
  subtitle: string;
};

export const ReviewRequestModal: React.FC<ReviewRequestModalProps> = ({
  isOpen,
  onClose,
  workerId,
  workerName,
  draftMessage,
  onOpenExistingChat,
}) => {
  const { t } = useTranslation();
  const tRef = useRef(t);
  tRef.current = t;
  const errorToast = useErrorToast();
  const errorToastRef = useRef(errorToast);
  errorToastRef.current = errorToast;
  const successToast = useSuccessToast();
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [items, setItems] = useState<ClientPick[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [body, setBody] = useState(draftMessage);
  const wasOpenRef = useRef(false);
  const draftRef = useRef(draftMessage);
  draftRef.current = draftMessage;

  // Load clients only when the sheet opens (or worker changes while open).
  // Avoid depending on `t` / toast fns — those historically caused update-depth loops.
  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }

    const justOpened = !wasOpenRef.current;
    wasOpenRef.current = true;
    if (justOpened) {
      setBody(draftRef.current);
      setSelectedClientId(null);
      setLoading(true);
      setItems([]);
    }

    let cancelled = false;

    void (async () => {
      try {
        const completed = await fetchWorkerCompletedBookingsForEarnings(workerId);
        const byClient = new Map<string, (typeof completed)[0]>();
        for (const b of completed) {
          if (!byClient.has(b.clientId)) byClient.set(b.clientId, b);
        }
        const uniqueIds = [...byClient.keys()];
        const rows: ClientPick[] = [];
        const translate = tRef.current;
        for (const clientId of uniqueIds) {
          const booking = byClient.get(clientId);
          const prof = await getUserProfile(clientId);
          if (cancelled) return;
          const name = prof?.name?.trim() || translate('reviewRequest.clientFallback');
          const when = booking?.jobCompletedAt?.toDate?.() ?? booking?.updatedAt?.toDate?.();
          const subtitle = when
            ? translate('reviewRequest.completedOn', { date: when.toLocaleDateString() })
            : translate('reviewRequest.completed');
          rows.push({
            clientId,
            name,
            photoURL: prof?.photoURL,
            subtitle,
          });
        }
        if (!cancelled) setItems(rows);
      } catch (e) {
        console.error(e);
        if (!cancelled) {
          errorToastRef.current(
            tRef.current('reviewRequest.loadFailTitle'),
            tRef.current('reviewRequest.loadFailDesc'),
          );
          setItems([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, workerId]);

  // Keep draft text in sync if parent updates it while the sheet is open.
  useEffect(() => {
    if (!isOpen) return;
    setBody(draftMessage);
  }, [isOpen, draftMessage]);

  const copyDraftOnly = async () => {
    try {
      await navigator.clipboard.writeText(body);
      successToast(t('reviewRequest.copyOkTitle'), t('reviewRequest.copyOkDesc'));
    } catch {
      errorToast(t('reviewRequest.copyFailTitle'), t('reviewRequest.copyFailDesc'));
    }
  };

  const handleSend = async () => {
    if (!selectedClientId || !body.trim()) {
      errorToast(t('reviewRequest.missingTitle'), t('reviewRequest.missingDesc'));
      return;
    }

    setSending(true);
    try {
      const worker = await getUserProfile(workerId);
      const client = await getUserProfile(selectedClientId);
      if (!worker || !client) {
        errorToast(t('reviewRequest.profileFailTitle'), t('reviewRequest.profileFailDesc'));
        return;
      }
      const conversationId = await getOrCreateConversation(
        workerId,
        selectedClientId,
        {
          name: worker.name,
          photoURL: worker.photoURL || '',
          skills: worker.skills ?? [],
        },
        {
          name: client.name,
          photoURL: client.photoURL || '',
          skills: client.skills ?? [],
        },
      );
      await sendMessage(conversationId, workerId, selectedClientId, body.trim(), 'text');
      successToast(t('reviewRequest.sentTitle'), t('reviewRequest.sentDesc'));
      onClose();
      onOpenExistingChat?.(conversationId, selectedClientId);
    } catch (e) {
      console.error(e);
      errorToast(t('reviewRequest.sendFailTitle'), t('reviewRequest.sendFailDesc'));
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <>
          <motion.button
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={UI_TRANSITION}
            className="fixed inset-0 z-[1000] bg-i0/50"
            aria-label={t('common.close')}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-request-title"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SHEET_TRANSITION}
            className="fixed inset-x-0 bottom-0 z-[1001] mx-auto flex max-h-[min(88dvh,640px)] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] border border-line bg-wh shadow-toast sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-[20px]"
            style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-line sm:hidden" aria-hidden />

            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-5 pb-3 pt-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-d5 text-d60">
                  <MessageSquare className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h2
                    id="review-request-title"
                    className="truncate font-brand text-lg font-extrabold tracking-tight text-i0"
                  >
                    {t('reviewRequest.title')}
                  </h2>
                  <p className="mt-0.5 truncate font-body text-sm text-i2">
                    {t('reviewRequest.from', { name: workerName })}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bg text-i2 transition-colors hover:bg-d5 hover:text-i0 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                aria-label={t('common.close')}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              <p className="font-body text-sm leading-relaxed text-i2">{t('reviewRequest.intro')}</p>

              {loading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-i2">
                  <Loader2 className="h-5 w-5 animate-spin text-d60" aria-hidden />
                  <span className="font-body text-sm">{t('reviewRequest.loading')}</span>
                </div>
              ) : items.length === 0 ? (
                <div className="rounded-[20px] border border-dashed border-d30 bg-d5/50 px-4 py-5 text-center">
                  <p className="font-body text-sm leading-relaxed text-i1">
                    {t('reviewRequest.empty')}
                  </p>
                </div>
              ) : (
                <ul className="max-h-48 space-y-2 overflow-y-auto">
                  {items.map((c) => {
                    const active = c.clientId === selectedClientId;
                    return (
                      <li key={c.clientId}>
                        <button
                          type="button"
                          onClick={() => setSelectedClientId(c.clientId)}
                          className={cn(
                            'flex min-h-11 w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2',
                            active
                              ? 'border-d60 bg-d5'
                              : 'border-line bg-wh hover:bg-bg',
                          )}
                        >
                          <Avatar src={c.photoURL} name={c.name} size={44} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-body text-sm font-semibold text-i0">
                              {c.name}
                            </p>
                            <p className="mt-0.5 truncate font-body text-xs text-i3">{c.subtitle}</p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}

              <div>
                <label
                  htmlFor="review-request-message"
                  className="mb-2 block font-body text-sm font-semibold text-i0"
                >
                  {t('reviewRequest.messageLabel')}
                </label>
                <textarea
                  id="review-request-message"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  rows={4}
                  className="w-full resize-none rounded-[16px] border border-line bg-bg px-4 py-3 font-body text-base text-i0 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60"
                />
              </div>
            </div>

            <div className="shrink-0 space-y-2 border-t border-line bg-wh px-5 pt-3">
              <Button
                type="button"
                variant="outline"
                fullWidth
                icon={<Copy className="h-4 w-4" />}
                onClick={() => void copyDraftOnly()}
              >
                {t('reviewRequest.copyDraft')}
              </Button>
              <div className="flex gap-2 pb-1">
                <Button type="button" variant="ghost" className="flex-1" onClick={onClose}>
                  {t('common.cancel')}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  className="flex-1"
                  disabled={sending || !selectedClientId || items.length === 0}
                  icon={
                    sending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )
                  }
                  onClick={() => void handleSend()}
                >
                  {t('reviewRequest.send')}
                </Button>
              </div>
            </div>
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
};
