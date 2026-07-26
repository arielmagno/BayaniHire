import { AnimatePresence, motion } from 'framer-motion';
import { Copy, Loader2, MessageSquare, Send, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { fetchWorkerCompletedBookingsForEarnings } from '../../lib/bookingAPI';
import { getOrCreateConversation, sendMessage } from '../../lib/messagingAPI';
import { getUserProfile } from '../../lib/userAPI';
import { Avatar, useErrorToast, useSuccessToast } from '../ui';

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
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [items, setItems] = useState<ClientPick[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [body, setBody] = useState(draftMessage);

  useEffect(() => {
    if (!isOpen) return;
    setBody(draftMessage);
    setSelectedClientId(null);
    setLoading(true);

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
        for (const clientId of uniqueIds) {
          const booking = byClient.get(clientId);
          const prof = await getUserProfile(clientId);
          if (cancelled) return;
          const name = prof?.name?.trim() || 'Kliyente';
          const when = booking?.jobCompletedAt?.toDate?.() ?? booking?.updatedAt?.toDate?.();
          const subtitle = when
            ? `Natapos ang booking · ${when.toLocaleDateString()}`
            : 'Natapos na ang booking';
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
          errorToast('Hindi makakuha ng data', 'Tingnan ang koneksyon o Firestore rules.');
          setItems([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, workerId, draftMessage, errorToast]);

  const copyDraftOnly = async () => {
    try {
      await navigator.clipboard.writeText(body);
      successToast('Nakopya ang draft', 'Maaaring i-paste sa ibang app.');
    } catch {
      errorToast('Hindi nakopya', 'Subukan nang mano-mano.');
    }
  };

  const handleSend = async () => {
    if (!selectedClientId || !body.trim()) {
      errorToast('Kulang ang detalye', 'Pumili ng kliyente at lagyan ng mensahe.');
      return;
    }

    setSending(true);
    try {
      const worker = await getUserProfile(workerId);
      const client = await getUserProfile(selectedClientId);
      if (!worker || !client) {
        errorToast('Hindi makuha ang profile', 'Subukan ulit.');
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
      successToast('Naipadala na', 'Makikita sa Mensahe ang review request.');
      onClose();
      onOpenExistingChat?.(conversationId, selectedClientId);
    } catch (e) {
      console.error(e);
      errorToast('Hindi naipadala', 'Subukan ulit.');
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[1000] bg-i0/65 flex items-end sm:items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 28 }}
          data-presence="focused"
          className="w-full max-w-md bg-wh rounded-t-[28px] sm:rounded-[20px] shadow-toast max-h-[90vh] overflow-hidden flex flex-col border border-line font-body"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-5 py-4 border-b border-line flex items-center justify-between shrink-0 bg-wh">
            <div className="flex items-center gap-2 min-w-0">
              <MessageSquare className="w-6 h-6 text-d60 shrink-0" />
              <div className="min-w-0">
                <h2 className="font-brand font-bold text-xl text-i0 truncate">Humiling ng review</h2>
                <p className="text-sm text-i2 truncate font-body mt-0.5">Mula kay {workerName}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 min-w-11 p-2 rounded-full hover:bg-bg text-i2 flex items-center justify-center"
              aria-label="Isara"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="p-5 flex-1 overflow-y-auto space-y-4 bg-wh">
            <p className="text-base text-i2 font-body leading-relaxed">
              Piliin ang kliyente kung saan <strong className="text-i0">natapos na</strong> ang booking.
              Puwede mong baguhin ang text bago ipadala sa HireHero chat.
            </p>

            {loading ? (
              <div className="flex items-center justify-center py-12 gap-2 text-i2">
                <Loader2 className="w-6 h-6 animate-spin text-d60" />
                <span className="font-body text-base">Kinukuha ang mga kliyente…</span>
              </div>
            ) : items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line bg-d5 p-6 text-center">
                <p className="text-base text-i1 font-body leading-relaxed">
                  Walang natapos na booking pa. Kapag may <strong className="text-i0">completed</strong> na
                  trabaho sa pamamagitan ng booking flow, lalabas dito ang kliyente para mabigyan mo ng
                  review request.
                </p>
              </div>
            ) : (
              <ul className="space-y-2 max-h-48 overflow-y-auto">
                {items.map((c) => {
                  const active = c.clientId === selectedClientId;
                  return (
                    <li key={c.clientId}>
                      <button
                        type="button"
                        onClick={() => setSelectedClientId(c.clientId)}
                        className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-colors ${
                          active ? 'border-d60 bg-d5' : 'border-line bg-wh hover:bg-bg'
                        }`}
                      >
                        <Avatar
                          src={c.photoURL}
                          initials={c.name.slice(0, 2).toUpperCase()}
                          size={44}
                          alt={c.name}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-body font-semibold text-base text-i0 truncate">{c.name}</p>
                          <p className="text-sm text-i3 truncate font-body mt-0.5">{c.subtitle}</p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div>
              <label className="block text-sm font-semibold text-i0 mb-2 font-body">
                Mensaheng ipapadala
              </label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={5}
                className="w-full px-4 py-3.5 bg-wh border border-line rounded-xl text-base text-i0 font-body focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 resize-none"
              />
            </div>
          </div>

          <div className="px-5 pb-2 bg-wh">
            <button
              type="button"
              onClick={() => void copyDraftOnly()}
              className="w-full min-h-11 py-3 rounded-xl border border-line font-body text-base font-semibold text-i0 hover:bg-bg flex items-center justify-center gap-2"
            >
              <Copy className="w-4 h-4 text-d60" />
              Kopyahin lang ang draft
            </button>
          </div>

          <div className="p-5 pt-0 flex gap-2 pb-8 bg-wh border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-11 py-3.5 rounded-2xl bg-bg font-body font-semibold text-base text-i0 hover:bg-d5"
            >
              Kanselahin
            </button>
            <button
              type="button"
              disabled={sending || !selectedClientId || items.length === 0}
              onClick={() => void handleSend()}
              className="flex-1 min-h-11 py-3.5 rounded-2xl bg-a50 text-wh font-body font-bold text-base hover:bg-a60 shadow-apoy disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {sending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
              Ipadala sa chat
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
