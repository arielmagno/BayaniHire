import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Link2, MapPin, Trash2, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { STORAGE_IMAGE_MAX_BYTES } from '../../lib/imageCompress';
import { uploadPortfolioImage } from '../../lib/userAPI';
import { useErrorToast } from '../ui/Toast';
import type { PortfolioItem } from '../../types/matching';

/** Max images per project */
const MAX_PHOTO_SLOTS = 3;

type PortfolioPhotoSlot =
  | { kind: 'remote'; url: string }
  | { kind: 'local'; file: File; preview: string }
  | { kind: 'pendingUrl'; text: string };

function slotsFromInitial(initial: PortfolioItem | null): PortfolioPhotoSlot[] {
  const urls = initial?.images?.filter((u) => u.trim()) ?? [];
  const remote = urls
    .slice(0, MAX_PHOTO_SLOTS)
    .map((url) => ({ kind: 'remote' as const, url }));
  if (remote.length === 0) {
    return [{ kind: 'pendingUrl', text: '' }];
  }
  return remote;
}

function emptySlots(): PortfolioPhotoSlot[] {
  return [{ kind: 'pendingUrl', text: '' }];
}

function revokePreviews(list: PortfolioPhotoSlot[]) {
  for (const s of list) {
    if (s.kind === 'local') URL.revokeObjectURL(s.preview);
  }
}

export interface PortfolioProjectModalProps {
  isOpen: boolean;
  userId: string;
  skills: string[];
  initial?: PortfolioItem | null;
  onClose: () => void;
  onSave: (item: PortfolioItem) => void | Promise<void>;
}

export const PortfolioProjectModal: React.FC<PortfolioProjectModalProps> = ({
  isOpen,
  userId,
  skills,
  initial,
  onClose,
  onSave,
}) => {
  const { t } = useTranslation();
  const errorToast = useErrorToast();
  const [title, setTitle] = useState('');
  const [skillCategory, setSkillCategory] = useState('');
  const [description, setDescription] = useState('');
  const [projectLocation, setProjectLocation] = useState('');
  const [slots, setSlots] = useState<PortfolioPhotoSlot[]>(() => emptySlots());
  const [saving, setSaving] = useState(false);

  const kbHint = Math.round(STORAGE_IMAGE_MAX_BYTES / 1024);

  useEffect(() => {
    if (!isOpen) return;
    if (initial) {
      setTitle(initial.title);
      setSkillCategory(initial.skillCategory || '');
      setDescription(initial.description || '');
      setProjectLocation(initial.projectLocation || '');
      setSlots(slotsFromInitial(initial));
    } else {
      setTitle('');
      // Use the first skill from the current skills array if available, otherwise empty
      setSkillCategory((prev) => prev || skills[0] || '');
      setDescription('');
      setProjectLocation('');
      setSlots(emptySlots());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initial?.id]);

  useEffect(() => {
    return () => revokePreviews(slots);
  }, [slots]);

  const replaceSlot = (index: number, next: PortfolioPhotoSlot) => {
    setSlots((prev) => {
      const copy = [...prev];
      const old = copy[index];
      if (old?.kind === 'local') URL.revokeObjectURL(old.preview);
      copy[index] = next;
      return copy;
    });
  };

  const addSlotRow = () => {
    setSlots((prev) => {
      if (prev.length >= MAX_PHOTO_SLOTS) return prev;
      return [...prev, { kind: 'pendingUrl', text: '' }];
    });
  };

  const removeSlot = (index: number) => {
    setSlots((prev) => {
      if (prev.length <= 1) return prev;
      const copy = [...prev];
      const [removed] = copy.splice(index, 1);
      if (removed?.kind === 'local') URL.revokeObjectURL(removed.preview);
      return copy;
    });
  };

  const handleFilePick = (index: number, file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    const preview = URL.createObjectURL(file);
    replaceSlot(index, { kind: 'local', file, preview });
  };

  const resolveSlotUrls = async (list: PortfolioPhotoSlot[]): Promise<string[]> => {
    const out: string[] = [];
    for (const s of list) {
      if (s.kind === 'remote') {
        out.push(s.url);
      } else if (s.kind === 'pendingUrl') {
        const urlText = s.text.trim();
        if (!urlText.startsWith('http')) {
          throw new Error(t('pf.urlMustBeHttps'));
        }
        out.push(urlText);
      } else {
        const url = await uploadPortfolioImage(userId, s.file);
        out.push(url);
      }
    }
    return out;
  };

  const canSave =
    title.trim().length > 0 &&
    skillCategory.trim().length > 0 &&
    description.trim().length > 8 &&
    !!userId;

  const handleSave = async () => {
    const activeSlots = slots.filter((s) => {
      if (s.kind === 'remote') return s.url.trim().length > 0;
      if (s.kind === 'local') return true;
      return s.text.trim().length > 0;
    });
    if (!canSave) return;

    setSaving(true);
    try {
      const rawCd = initial?.completedDate;
      let completedDate = new Date();
      if (rawCd != null) {
        const maybeToDate = rawCd as { toDate?: () => Date };
        if (typeof maybeToDate.toDate === 'function') {
          completedDate = maybeToDate.toDate();
        } else if (rawCd instanceof Date) {
          completedDate = rawCd;
        } else if (typeof rawCd === 'string' || typeof rawCd === 'number') {
          const d = new Date(rawCd);
          if (!Number.isNaN(d.getTime())) completedDate = d;
        }
      }

      const imageUrls = await resolveSlotUrls(activeSlots);
      await onSave({
        id: initial?.id ?? `portfolio-${Date.now()}`,
        title: title.trim(),
        skillCategory: skillCategory.trim(),
        description: description.trim(),
        images: imageUrls,
        projectLocation: projectLocation.trim() || undefined,
        completedDate,
      });
      revokePreviews(slots);
      onClose();
    } catch (err) {
      console.error(err);
      errorToast(
        t('common.errorTitle'),
        err instanceof Error ? err.message : t('common.uploadError'),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleModalClose = () => {
    revokePreviews(slots);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[1000] bg-i0/65 flex items-end sm:items-center justify-center p-4"
        onClick={handleModalClose}
      >
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 28 }}
          data-presence="focused"
          className="w-full max-w-lg bg-wh rounded-t-[28px] sm:rounded-[20px] shadow-toast max-h-[92vh] overflow-y-auto font-body"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sticky top-0 bg-wh border-b border-line px-5 py-4 flex items-center justify-between z-[1]">
            <h2 className="font-brand font-bold text-xl text-i0">
              {initial ? t('pf.editTitle') : t('pf.newTitle')}
            </h2>
            <button
              type="button"
              onClick={handleModalClose}
              className="min-h-11 min-w-11 p-2 rounded-full hover:bg-bg text-i2 flex items-center justify-center"
              aria-label={t('settings.close')}
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="p-5 space-y-5">
            <div>
              <label className="block font-body text-base font-semibold text-i0 mb-2">
                {t('pf.title')} *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('pf.titlePlaceholder')}
                className="w-full min-h-11 px-4 py-3.5 bg-wh border border-line rounded-xl font-body text-base text-i0 placeholder:text-i3 focus:border-d60 focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-body text-base font-semibold text-i0 mb-2">
                {t('pf.skillCategory')} *
              </label>
              <select
                value={skillCategory}
                onChange={(e) => setSkillCategory(e.target.value)}
                className="w-full min-h-11 px-4 py-3.5 bg-wh border border-line rounded-xl font-body text-base text-i0 focus:border-d60 focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:outline-none"
              >
                <option value="">…</option>
                {skills.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {!skills.length ? (
                <p className="text-xs text-a50 font-body mt-1">{t('pf.addSkillsFirst')}</p>
              ) : null}
            </div>

            <div>
              <label className="block font-body text-base font-semibold text-i0 mb-2">
                {t('pf.photos', { max: MAX_PHOTO_SLOTS })}
              </label>
              <p className="text-sm text-i2 mb-3 font-body leading-relaxed">
                {t('pf.photosHint', { kb: kbHint })}
              </p>

              <div className="space-y-3">
                {slots.map((slot, idx) => {
                  const thumb =
                    slot.kind === 'remote' ? slot.url : slot.kind === 'local' ? slot.preview : null;

                  return (
                    <div
                      key={idx}
                      className="rounded-[28px] border border-line bg-d5 p-3 flex gap-3 items-start"
                    >
                      <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-d10 flex items-center justify-center border border-line">
                        {thumb ? (
                          <img src={thumb} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <Camera className="w-7 h-7 text-i3" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <input
                          type="file"
                          accept="image/*"
                          aria-label={t('pf.pickPhoto', { num: idx + 1 })}
                          className="block w-full text-sm font-body text-i1 file:mr-2 file:rounded-lg file:border-0 file:bg-d60 file:text-wh file:px-3 file:py-2.5 file:font-semibold"
                          onChange={(e) => {
                            handleFilePick(idx, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                        <div className="flex items-center gap-1 text-xs text-i3 font-body uppercase tracking-wide">
                          <Link2 className="w-3 h-3 shrink-0" />
                          {t('pf.optionalUrl')}
                        </div>
                        <input
                          type="url"
                          value={slot.kind === 'pendingUrl' ? slot.text : ''}
                          readOnly={slot.kind !== 'pendingUrl'}
                          onChange={(e) =>
                            slot.kind === 'pendingUrl'
                              ? replaceSlot(idx, { kind: 'pendingUrl', text: e.target.value })
                              : undefined
                          }
                          disabled={slot.kind === 'local' || slot.kind === 'remote'}
                          placeholder="https://…"
                          className="w-full min-h-11 px-3 py-2.5 bg-wh border border-line rounded-xl text-base font-body disabled:opacity-55"
                        />
                      </div>
                      {slots.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => removeSlot(idx)}
                          className="min-h-11 min-w-11 p-2 text-neg hover:bg-neg-bg rounded-xl shrink-0 flex items-center justify-center"
                          aria-label={t('pf.removeSlot')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <div className="w-9 shrink-0" />
                      )}
                    </div>
                  );
                })}
              </div>

              {slots.length < MAX_PHOTO_SLOTS ? (
                <button
                  type="button"
                  onClick={addSlotRow}
                  className="mt-2 min-h-11 text-base font-semibold text-d60 hover:text-d70 font-body"
                >
                  {t('pf.addPhoto', { count: slots.length, max: MAX_PHOTO_SLOTS })}
                </button>
              ) : null}
            </div>

            <div>
              <label className="block font-body text-base font-semibold text-i0 mb-2">
                {t('pf.description')} *
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder={t('pf.descriptionPlaceholder')}
                className="w-full px-4 py-3.5 bg-wh border border-line rounded-xl font-body text-base text-i0 placeholder:text-i3 focus:border-d60 focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:outline-none resize-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 font-body text-base font-semibold text-i0 mb-2">
                <MapPin className="w-4 h-4 text-d60" />
                {t('pf.jobLocation')}
              </label>
              <input
                type="text"
                value={projectLocation}
                onChange={(e) => setProjectLocation(e.target.value)}
                placeholder={t('pf.locationPlaceholder')}
                className="w-full min-h-11 px-4 py-3.5 bg-wh border border-line rounded-xl font-body text-base text-i0 focus:border-d60 focus:ring-2 focus:ring-d60 focus:ring-offset-2 focus:outline-none"
              />
            </div>
          </div>

          <div className="p-5 pt-0 flex gap-3 pb-8 bg-wh">
            <button
              type="button"
              onClick={handleModalClose}
              className="flex-1 min-h-11 py-3.5 rounded-2xl bg-bg hover:bg-d5 font-body font-semibold text-i0"
            >
              {t('pf.cancel')}
            </button>
            <button
              type="button"
              disabled={!canSave || saving}
              onClick={() => void handleSave()}
              className="flex-1 min-h-11 py-3.5 rounded-2xl bg-a50 hover:bg-a60 shadow-apoy disabled:opacity-50 disabled:cursor-not-allowed text-wh font-body font-bold"
            >
              {saving ? t('pf.uploading') : initial ? t('pf.save') : t('pf.add')}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
