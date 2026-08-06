import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ImagePlus,
  Link2,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { STORAGE_IMAGE_MAX_BYTES } from '../../lib/imageCompress';
import { uploadPortfolioImage } from '../../lib/userAPI';
import { cn } from '../../lib/utils';
import { useErrorToast } from '../ui/Toast';
import type { PortfolioItem } from '../../types/matching';

/** Max images per project */
const MAX_PHOTO_SLOTS = 3;

type PortfolioPhotoSlot =
  | { kind: 'remote'; url: string }
  | { kind: 'local'; file: File; preview: string }
  | { kind: 'pendingUrl'; text: string };

/** Shared branded field styling — one look for every input/select/textarea. */
const FIELD_CLS =
  'w-full min-h-12 rounded-2xl border border-line bg-wh px-4 font-body text-base text-i0 ' +
  'placeholder:text-i3 transition-colors focus:border-d60 focus:outline-none focus:ring-4 focus:ring-d60/15';

const LABEL_CLS = 'mb-2 block font-brand text-sm font-bold text-i0';

function slotsFromInitial(initial: PortfolioItem | null): PortfolioPhotoSlot[] {
  const urls = initial?.images?.filter((u) => u.trim()) ?? [];
  return urls
    .slice(0, MAX_PHOTO_SLOTS)
    .map((url) => ({ kind: 'remote' as const, url }));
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [skillCategory, setSkillCategory] = useState('');
  const [description, setDescription] = useState('');
  const [projectLocation, setProjectLocation] = useState('');
  const [slots, setSlots] = useState<PortfolioPhotoSlot[]>([]);
  const [urlOpen, setUrlOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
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
      setSkillCategory((prev) => prev || skills[0] || '');
      setDescription('');
      setProjectLocation('');
      setSlots([]);
    }
    setUrlOpen(false);
    setUrlDraft('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initial?.id]);

  useEffect(() => {
    return () => revokePreviews(slots);
  }, [slots]);

  const canAddMore = slots.length < MAX_PHOTO_SLOTS;

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const room = MAX_PHOTO_SLOTS - slots.length;
    const picked = Array.from(files)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, Math.max(0, room));
    if (picked.length === 0) return;
    setSlots((prev) => [
      ...prev,
      ...picked.map((file) => ({
        kind: 'local' as const,
        file,
        preview: URL.createObjectURL(file),
      })),
    ]);
  };

  const addUrl = () => {
    const url = urlDraft.trim();
    if (!url.startsWith('https://')) {
      errorToast(t('common.errorTitle'), t('pf.urlMustBeHttps'));
      return;
    }
    if (!canAddMore) return;
    setSlots((prev) => [...prev, { kind: 'remote', url }]);
    setUrlDraft('');
    setUrlOpen(false);
  };

  const removeSlot = (index: number) => {
    setSlots((prev) => {
      const copy = [...prev];
      const [removed] = copy.splice(index, 1);
      if (removed?.kind === 'local') URL.revokeObjectURL(removed.preview);
      return copy;
    });
  };

  const resolveSlotUrls = async (list: PortfolioPhotoSlot[]): Promise<string[]> => {
    const out: string[] = [];
    for (const s of list) {
      if (s.kind === 'remote') out.push(s.url);
      else if (s.kind === 'pendingUrl') {
        const urlText = s.text.trim();
        if (!urlText.startsWith('http')) throw new Error(t('pf.urlMustBeHttps'));
        out.push(urlText);
      } else {
        out.push(await uploadPortfolioImage(userId, s.file));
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
    if (!canSave) return;
    setSaving(true);
    try {
      const rawCd = initial?.completedDate;
      let completedDate = new Date();
      if (rawCd != null) {
        const maybeToDate = rawCd as { toDate?: () => Date };
        if (typeof maybeToDate.toDate === 'function') completedDate = maybeToDate.toDate();
        else if (rawCd instanceof Date) completedDate = rawCd;
        else if (typeof rawCd === 'string' || typeof rawCd === 'number') {
          const d = new Date(rawCd);
          if (!Number.isNaN(d.getTime())) completedDate = d;
        }
      }

      const imageUrls = await resolveSlotUrls(slots);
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
        className="fixed inset-0 z-[1000] flex items-end justify-center bg-i0/65 backdrop-blur-sm sm:items-center sm:p-4 font-body"
        onClick={handleModalClose}
      >
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 32, stiffness: 340 }}
          role="dialog"
          aria-modal="true"
          aria-label={initial ? t('pf.editTitle') : t('pf.newTitle')}
          className="flex max-h-[calc(100dvh-env(safe-area-inset-top)-8px)] w-full flex-col overflow-hidden rounded-t-[28px] bg-wh shadow-toast sm:max-h-[90dvh] sm:max-w-lg sm:rounded-[28px]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Grab handle (mobile) */}
          <div className="flex shrink-0 justify-center pb-1 pt-2.5 sm:hidden">
            <div className="h-1.5 w-11 rounded-full bg-line" aria-hidden />
          </div>

          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 pb-3.5 pt-1.5 sm:pt-4">
            <h2 className="font-brand text-xl font-extrabold tracking-tight text-i0">
              {initial ? t('pf.editTitle') : t('pf.newTitle')}
            </h2>
            <button
              type="button"
              onClick={handleModalClose}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-i2 transition-colors hover:bg-d5 hover:text-i0 focus:outline-none focus:ring-2 focus:ring-d60"
              aria-label={t('settings.close')}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            {/* Title */}
            <div>
              <label htmlFor="pf-title" className={LABEL_CLS}>
                {t('pf.title')} <span className="text-a50">*</span>
              </label>
              <input
                id="pf-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('pf.titlePlaceholder')}
                className={FIELD_CLS}
              />
            </div>

            {/* Skill / category */}
            <div>
              <label htmlFor="pf-skill" className={LABEL_CLS}>
                {t('pf.skillCategory')} <span className="text-a50">*</span>
              </label>
              <div className="relative">
                <select
                  id="pf-skill"
                  value={skillCategory}
                  onChange={(e) => setSkillCategory(e.target.value)}
                  className={cn(FIELD_CLS, 'appearance-none pr-11')}
                >
                  <option value="">…</option>
                  {skills.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-i3"
                  aria-hidden
                />
              </div>
              {!skills.length ? (
                <p className="mt-1.5 font-body text-xs font-semibold text-a50">
                  {t('pf.addSkillsFirst')}
                </p>
              ) : null}
            </div>

            {/* Photos */}
            <div>
              <label className={LABEL_CLS}>{t('pf.photos', { max: MAX_PHOTO_SLOTS })}</label>
              <p className="mb-3 font-body text-xs leading-relaxed text-i2">
                {t('pf.photosHint', { kb: kbHint })}
              </p>

              <div className="grid grid-cols-3 gap-2.5">
                {slots.map((slot, idx) => {
                  const thumb =
                    slot.kind === 'remote'
                      ? slot.url
                      : slot.kind === 'local'
                        ? slot.preview
                        : null;
                  return (
                    <div
                      key={idx}
                      className="group relative aspect-square overflow-hidden rounded-2xl border border-line bg-d5"
                    >
                      {thumb ? (
                        <img src={thumb} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Link2 className="h-6 w-6 text-i3" aria-hidden />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeSlot(idx)}
                        aria-label={t('pf.removeSlot')}
                        className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-i0/70 text-wh shadow-sm transition-colors hover:bg-neg focus:outline-none focus:ring-2 focus:ring-wh"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}

                {canAddMore ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-d30 bg-d5/60 text-d60 transition-colors hover:border-d60 hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
                  >
                    <ImagePlus className="h-6 w-6" aria-hidden />
                    <span className="font-body text-[11px] font-bold leading-tight">
                      {t('pf.addPhotoTile')}
                    </span>
                    <span className="font-body text-[10px] text-i3">{t('pf.tapToUpload')}</span>
                  </button>
                ) : null}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = '';
                }}
              />

              {/* Advanced: add by link */}
              {canAddMore ? (
                urlOpen ? (
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      type="url"
                      autoFocus
                      value={urlDraft}
                      onChange={(e) => setUrlDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addUrl();
                        }
                      }}
                      placeholder="https://…"
                      className={cn(FIELD_CLS, 'min-h-11')}
                    />
                    <button
                      type="button"
                      onClick={addUrl}
                      className="min-h-11 shrink-0 rounded-2xl bg-d60 px-4 font-body text-sm font-bold text-wh transition-colors hover:bg-d70 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                    >
                      {t('pf.linkAdd')}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setUrlOpen(true)}
                    className="mt-3 inline-flex min-h-9 items-center gap-1.5 font-body text-sm font-bold text-d60 hover:text-d70 focus:outline-none focus-visible:ring-2 focus-visible:ring-d60"
                  >
                    <Link2 className="h-4 w-4" aria-hidden />
                    {t('pf.addByLink')}
                  </button>
                )
              ) : null}
            </div>

            {/* Description */}
            <div>
              <label htmlFor="pf-desc" className={LABEL_CLS}>
                {t('pf.description')} <span className="text-a50">*</span>
              </label>
              <textarea
                id="pf-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                placeholder={t('pf.descriptionPlaceholder')}
                className={cn(FIELD_CLS, 'resize-none py-3.5 leading-relaxed')}
              />
              <p className="mt-1.5 font-body text-xs text-i3">{t('pf.descriptionMinHint')}</p>
            </div>

            {/* Job location */}
            <div>
              <label htmlFor="pf-loc" className={cn(LABEL_CLS, 'flex items-center gap-1.5')}>
                <MapPin className="h-4 w-4 text-d60" aria-hidden />
                {t('pf.jobLocation')}
              </label>
              <input
                id="pf-loc"
                type="text"
                value={projectLocation}
                onChange={(e) => setProjectLocation(e.target.value)}
                placeholder={t('pf.locationPlaceholder')}
                className={FIELD_CLS}
              />
            </div>
          </div>

          {/* Footer (sticky, safe-area aware) */}
          <div
            className="flex shrink-0 gap-3 border-t border-line px-5 pt-3.5"
            style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
          >
            <button
              type="button"
              onClick={handleModalClose}
              className="min-h-12 flex-1 rounded-2xl bg-bg font-brand text-base font-bold text-i0 transition-colors hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            >
              {t('pf.cancel')}
            </button>
            <button
              type="button"
              disabled={!canSave || saving}
              onClick={() => void handleSave()}
              className="flex min-h-12 flex-[1.4] items-center justify-center gap-2 rounded-2xl bg-a50 font-brand text-base font-bold text-wh shadow-apoy transition-colors hover:bg-a60 focus:outline-none focus:ring-2 focus:ring-a50 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  {t('pf.uploading')}
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden />
                  {initial ? t('pf.save') : t('pf.add')}
                </>
              )}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default PortfolioProjectModal;
