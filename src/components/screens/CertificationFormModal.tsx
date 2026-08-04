import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Upload, X } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { ALL_SKILLS } from '../../constants/skillsCatalog';
import { useTranslation } from '../../context/TranslationContext';
import {
  mergeCertificationIntoProfile,
  uploadCertificationImage,
} from '../../lib/userAPI';
import type { Certification } from '../../types/matching';
import { useErrorToast, useSuccessToast } from '../ui';
import { LogoBadge } from '../ui/Logo';

export interface CertificationFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  profileSkills: string[];
  /** When set, update existing certification */
  initialCert?: Certification | null;
  onSaved: () => void | Promise<void>;
}

function dateInputValue(d: Date | undefined): string {
  if (!d || Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const CertificationFormModal: React.FC<CertificationFormModalProps> = ({
  isOpen,
  onClose,
  userId,
  profileSkills,
  initialCert,
  onSaved,
}) => {
  const { t } = useTranslation();
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [issuer, setIssuer] = useState('');
  const [credentialId, setCredentialId] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [relatedInput, setRelatedInput] = useState('');
  const [relatedSkills, setRelatedSkills] = useState<string[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | undefined>();

  useEffect(() => {
    if (!isOpen) return;
    const c = initialCert;
    if (c) {
      setName(c.name);
      setIssuer(c.issuer);
      setCredentialId(c.credentialId ?? '');
      setIssueDate(dateInputValue(c.issueDate));
      setExpiryDate(dateInputValue(c.expiryDate));
      setRelatedSkills(c.relatedSkills ?? []);
      setExistingImageUrl(c.imageUrl);
      setImageFile(null);
    } else {
      setName('');
      setIssuer('');
      setCredentialId('');
      setIssueDate('');
      setExpiryDate('');
      setRelatedSkills([]);
      setExistingImageUrl(undefined);
      setImageFile(null);
    }
    setRelatedInput('');
  }, [isOpen, initialCert]);

  const skillSuggestions = useMemo(() => {
    const q = relatedInput.trim().toLowerCase();
    const pool = ALL_SKILLS.filter((s) => !relatedSkills.includes(s));
    if (!q) return pool.slice(0, 10);
    return pool.filter((s) => s.toLowerCase().includes(q)).slice(0, 10);
  }, [relatedInput, relatedSkills]);

  const canAddCustom =
    relatedInput.trim().length > 0 &&
    !relatedSkills.some((s) => s.toLowerCase() === relatedInput.trim().toLowerCase()) &&
    !ALL_SKILLS.some((s) => s.toLowerCase() === relatedInput.trim().toLowerCase());

  const addSkill = (label: string) => {
    const trimmed = label.trim();
    if (!trimmed) return;
    if (!relatedSkills.includes(trimmed)) {
      setRelatedSkills((s) => [...s, trimmed]);
    }
    setRelatedInput('');
  };

  const toggleProfileSkill = (s: string) => {
    const label = s.trim();
    if (!label) return;
    setRelatedSkills((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label],
    );
  };

  const handleSave = async () => {
    const n = name.trim();
    const iss = issuer.trim();
    if (!n || !iss) {
      errorToast(t('cert.missingInfo'), t('cert.missingInfoDesc'));
      return;
    }
    if (!issueDate) {
      errorToast(t('cert.dateRequired'), t('cert.dateRequiredDesc'));
      return;
    }
    const issued = new Date(`${issueDate}T12:00:00`);
    if (Number.isNaN(issued.getTime())) {
      errorToast(t('cert.invalidDate'), t('cert.invalidIssueDesc'));
      return;
    }
    let expiry: Date | undefined;
    if (expiryDate.trim()) {
      const e = new Date(`${expiryDate}T12:00:00`);
      if (Number.isNaN(e.getTime())) {
        errorToast(t('cert.invalidDate'), t('cert.invalidExpiryDesc'));
        return;
      }
      expiry = e;
    }

    const certId = initialCert?.id ?? crypto.randomUUID();
    setBusy(true);
    try {
      let imageUrl: string | undefined = existingImageUrl;
      if (imageFile) {
        imageUrl = await uploadCertificationImage(userId, certId, imageFile);
      }
      const cert: Certification = {
        id: certId,
        name: n,
        issuer: iss,
        issueDate: issued,
        verified: initialCert?.verified === true,
      };
      if (expiry) cert.expiryDate = expiry;
      const cred = credentialId.trim();
      if (cred) cert.credentialId = cred;
      if (imageUrl?.trim()) cert.imageUrl = imageUrl.trim();
      if (relatedSkills.length > 0) cert.relatedSkills = [...relatedSkills];
      await mergeCertificationIntoProfile(userId, cert);
      await onSaved();
      successToast(t('cert.savedToast'), '');
      onClose();
    } catch (e) {
      console.error(e);
      errorToast(t('cert.saveFailed'), t('cert.saveFailedDesc'));
    } finally {
      setBusy(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center bg-i0/50 p-0 sm:p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          data-presence="focused"
          className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-[20px] sm:rounded-[20px] bg-wh shadow-toast border border-line font-body"
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-wh/95 px-4 py-3 backdrop-blur">
            <div className="flex items-center gap-2 min-w-0">
              <LogoBadge size={28} />
              <h2 className="font-brand font-bold text-lg text-i0 truncate">
                {initialCert ? t('cert.editTitle') : t('cert.addTitle')}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-d5"
              aria-label={t('cert.close')}
            >
              <X className="w-5 h-5 text-i2" />
            </button>
          </div>

          <div className="space-y-4 px-4 py-4 font-body">
            <p className="text-sm text-i2 leading-relaxed">{t('cert.intro')}</p>

            <div>
              <label className="text-sm font-semibold text-i0">{t('cert.name')}</label>
              <input
                className="mt-1.5 h-14 w-full rounded-xl border border-line px-3.5 text-base text-i0 outline-none focus:border-d60 focus:ring-2 focus:ring-d60"
                placeholder={t('cert.namePlaceholder')}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-i0">{t('cert.issuer')}</label>
              <input
                className="mt-1.5 h-14 w-full rounded-xl border border-line px-3.5 text-base text-i0 outline-none focus:border-d60 focus:ring-2 focus:ring-d60"
                placeholder={t('cert.issuerPlaceholder')}
                value={issuer}
                onChange={(e) => setIssuer(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-i0">{t('cert.credentialId')}</label>
              <input
                className="mt-1.5 h-14 w-full rounded-xl border border-line px-3.5 text-base text-i0 outline-none focus:border-d60 focus:ring-2 focus:ring-d60"
                placeholder={t('cert.credentialPlaceholder')}
                value={credentialId}
                onChange={(e) => setCredentialId(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-semibold text-i0">{t('cert.issueDate')}</label>
                <input
                  type="date"
                  className="mt-1.5 h-14 w-full rounded-xl border border-line px-3 text-base text-i0 outline-none focus:border-d60 focus:ring-2 focus:ring-d60"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-i0">{t('cert.expiryDate')}</label>
                <input
                  type="date"
                  className="mt-1.5 h-14 w-full rounded-xl border border-line px-3 text-base text-i0 outline-none focus:border-d60 focus:ring-2 focus:ring-d60"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold text-i0">{t('cert.relatedSkills')}</label>
              <p className="mt-1 text-sm text-i2">{t('cert.relatedSkillsHint')}</p>

              <div className="relative mt-2">
                <input
                  className="h-14 w-full rounded-xl border border-line px-3.5 text-base text-i0 outline-none focus:border-d60 focus:ring-2 focus:ring-d60"
                  placeholder={t('cert.skillSearchPlaceholder')}
                  value={relatedInput}
                  onChange={(e) => setRelatedInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (skillSuggestions[0]) addSkill(skillSuggestions[0]);
                      else if (canAddCustom) addSkill(relatedInput);
                    }
                  }}
                />
                {(skillSuggestions.length > 0 || canAddCustom) && relatedInput.trim() ? (
                  <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-line bg-wh shadow-sm">
                    {skillSuggestions.map((s) => (
                      <li key={s}>
                        <button
                          type="button"
                          className="flex min-h-11 w-full items-center px-3.5 py-2.5 text-left font-body text-sm text-i0 hover:bg-d5"
                          onClick={() => addSkill(s)}
                        >
                          {s}
                        </button>
                      </li>
                    ))}
                    {canAddCustom ? (
                      <li>
                        <button
                          type="button"
                          className="flex min-h-11 w-full items-center px-3.5 py-2.5 text-left font-body text-sm font-semibold text-d60 hover:bg-d5"
                          onClick={() => addSkill(relatedInput)}
                        >
                          {t('cert.addCustomSkill').replace('{skill}', relatedInput.trim())}
                        </button>
                      </li>
                    ) : null}
                  </ul>
                ) : null}
              </div>

              {profileSkills.some((s) => s.trim().length > 0) ? (
                <details className="mt-2 rounded-xl border border-line bg-bg/50 open:bg-wh">
                  <summary className="cursor-pointer list-none px-3 py-2.5 font-body text-sm font-semibold text-i0 [&::-webkit-details-marker]:hidden">
                    <span className="flex items-center justify-between gap-2">
                      <span>{t('cert.profileSkills')}</span>
                      <span className="text-xs font-normal text-i2">
                        {t('cert.selectedCount').replace(
                          '{count}',
                          String(
                            relatedSkills.filter((r) =>
                              profileSkills.some((p) => p.trim() === r),
                            ).length,
                          ),
                        )}
                      </span>
                    </span>
                  </summary>
                  <div className="max-h-44 space-y-1 overflow-y-auto border-t border-line px-3 py-2">
                    {profileSkills
                      .filter((s) => s.trim().length > 0)
                      .map((s) => (
                        <label
                          key={s}
                          className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-1 py-1.5 font-body text-sm text-i1 hover:bg-d5"
                        >
                          <input
                            type="checkbox"
                            className="size-4 shrink-0 accent-d60 rounded border-line"
                            checked={relatedSkills.includes(s)}
                            onChange={() => toggleProfileSkill(s)}
                          />
                          {s}
                        </label>
                      ))}
                  </div>
                </details>
              ) : null}

              {relatedSkills.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {relatedSkills.map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1 rounded-full bg-d60/10 px-3 py-1.5 text-sm text-d70 border border-d60/25"
                    >
                      {s}
                      <button
                        type="button"
                        className="text-i2 hover:text-neg min-h-11 min-w-11 inline-flex items-center justify-center"
                        aria-label={t('cert.removeSkill').replace('{skill}', s)}
                        onClick={() => setRelatedSkills((prev) => prev.filter((x) => x !== s))}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <div>
              <label className="text-sm font-semibold text-i0">
                {t('cert.photoLabel')}{' '}
                <span className="text-a50 font-medium">{t('cert.photoBoost')}</span>
              </label>
              <p className="mt-1 font-body text-sm leading-snug text-i2">{t('cert.photoHint')}</p>
              <label className="mt-2 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-d30 bg-d5/30 px-4 py-6 hover:bg-d10/50">
                <Upload className="w-8 h-8 text-d60" />
                <span className="text-sm text-i1 text-center">
                  {imageFile
                    ? imageFile.name
                    : existingImageUrl
                      ? t('cert.photoReplace')
                      : t('cert.photoChoose')}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                />
              </label>
              {existingImageUrl && !imageFile ? (
                <div className="mt-2 overflow-hidden rounded-xl border border-line">
                  <img
                    src={existingImageUrl}
                    alt={t('cert.photoAlt')}
                    className="h-28 w-full object-cover"
                  />
                </div>
              ) : null}
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSave()}
              className="flex w-full min-h-12 items-center justify-center gap-2 rounded-2xl bg-a50 py-3.5 font-body font-bold text-wh hover:bg-a60 disabled:opacity-60 shadow-apoy"
            >
              {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              {t('cert.save')}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
