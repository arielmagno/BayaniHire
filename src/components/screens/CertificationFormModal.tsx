import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Upload, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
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

  const addRelatedFromInput = () => {
    const t = relatedInput.trim();
    if (!t) return;
    if (!relatedSkills.includes(t)) setRelatedSkills((s) => [...s, t]);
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
      errorToast('Kulang ang impormasyon', 'Ilagay ang pangalan ng sertipikasyon at nag-isyu (hal. TESDA).');
      return;
    }
    if (!issueDate) {
      errorToast('Petsa kinakailangan', 'Ilagay ang petsa ng isyu.');
      return;
    }
    const issued = new Date(`${issueDate}T12:00:00`);
    if (Number.isNaN(issued.getTime())) {
      errorToast('Di-wastong petsa', 'Suriin ang petsa ng isyu.');
      return;
    }
    let expiry: Date | undefined;
    if (expiryDate.trim()) {
      const e = new Date(`${expiryDate}T12:00:00`);
      if (Number.isNaN(e.getTime())) {
        errorToast('Di-wastong petsa', 'Suriin ang petsa ng pag-expire.');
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
      successToast('Na-save ang certification', '');
      onClose();
    } catch (e) {
      console.error(e);
      errorToast('Hindi na-save', 'Subukan ulit.');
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
                {initialCert ? 'I-edit ang certification' : 'Magdagdag ng certification'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-d5"
              aria-label="Isara"
            >
              <X className="w-5 h-5 text-i2" />
            </button>
          </div>

          <div className="space-y-4 px-4 py-4 font-body">
            <p className="text-sm text-i2 leading-relaxed">
              Ilista ang NC / TESDA o iba pang sertipikasyon. Hindi kailangan ng beripikasyon ng account para
              magdagdag dito — optional ang review ng admin para sa credential na ito.
            </p>

            <div>
              <label className="text-xs font-semibold text-i2">Pangalan ng certification</label>
              <input
                className="mt-1 w-full rounded-xl border border-line px-3 py-2.5 text-i0 outline-none focus:border-d60"
                placeholder="Hal. Electrical Installation NC II"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-i2">Nag-isyu (organization)</label>
              <input
                className="mt-1 w-full rounded-xl border border-line px-3 py-2.5 text-i0 outline-none focus:border-d60"
                placeholder="Hal. TESDA"
                value={issuer}
                onChange={(e) => setIssuer(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-i2">Credential / control number (optional)</label>
              <input
                className="mt-1 w-full rounded-xl border border-line px-3 py-2.5 text-i0 outline-none focus:border-d60"
                placeholder="Hal. NC2-EIM-2020-039821"
                value={credentialId}
                onChange={(e) => setCredentialId(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-i2">Petsa ng isyu</label>
                <input
                  type="date"
                  className="mt-1 w-full rounded-xl border border-line px-3 py-2.5 text-i0 outline-none focus:border-d60"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-i2">Pag-expire (optional)</label>
                <input
                  type="date"
                  className="mt-1 w-full rounded-xl border border-line px-3 py-2.5 text-i0 outline-none focus:border-d60"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-i2">Kaugnay na skills</label>
              <p className="mt-1 text-xs text-i3">
                Pumili mula sa profile skills (checkbox) o mag-type ng iba sa ibaba.
              </p>
              {profileSkills.some((s) => s.trim().length > 0) ? (
                <details className="mt-2 rounded-xl border border-line bg-bg/50 open:bg-wh">
                  <summary className="cursor-pointer list-none px-3 py-2.5 font-body text-sm font-semibold text-i0 [&::-webkit-details-marker]:hidden">
                    <span className="flex items-center justify-between gap-2">
                      <span>Profile skills (multi-select)</span>
                      <span className="text-xs font-normal text-i2">
                        {
                          relatedSkills.filter((r) => profileSkills.some((p) => p.trim() === r)).length
                        }{' '}
                        napili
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
              <div className="mt-2 flex gap-2">
                <input
                  className="flex-1 rounded-xl border border-line px-3 py-2.5 text-i0 outline-none focus:border-d60"
                  placeholder="Mag-type ng skill at idagdag"
                  value={relatedInput}
                  onChange={(e) => setRelatedInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addRelatedFromInput();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={addRelatedFromInput}
                  className="rounded-xl bg-d10 px-4 py-2 font-semibold text-d60 border border-d30 shrink-0"
                >
                  Idagdag
                </button>
              </div>
              {relatedSkills.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {relatedSkills.map((s) => (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1 rounded-full bg-d60/10 px-3 py-1 text-xs text-d70 border border-d60/25"
                    >
                      {s}
                      <button
                        type="button"
                        className="text-i2 hover:text-neg"
                        aria-label={`Alisin ang ${s}`}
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
              <label className="text-xs font-semibold text-i2">
                Certificate photo <span className="text-a50">(boosts hireability)</span>
              </label>
              <p className="mt-1 font-body text-[11px] leading-snug text-i3">
                Upload a clear photo of your NC / TESDA / license. Profiles with a cert photo
                score higher on Profile Strength.
              </p>
              <label className="mt-2 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-d30 bg-d5/30 px-4 py-6 hover:bg-d10/50">
                <Upload className="w-8 h-8 text-d60" />
                <span className="text-sm text-i1 text-center">
                  {imageFile
                    ? imageFile.name
                    : existingImageUrl
                      ? 'Replace certificate photo'
                      : 'Choose certificate photo'}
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
                    alt="Current certification"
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
              I-save
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
