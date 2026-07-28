/**
 * Identity verification — trust presence, i18n, brand chrome, automated self-checks.
 */

import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Circle,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
  Upload,
  User,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import { SPRING_SOFT } from '../../lib/motion';
import { submitIdentityVerificationDocuments } from '../../lib/userAPI';
import { scanIdForProfileName } from '../../lib/idOcr';
import type { IdNameMatchLevel } from '../../lib/idNameMatch';
import {
  isAlreadyVerified,
  isVerificationPending,
  normalizeVerificationName,
  runVerificationSelfChecks,
  validateIdImageFile,
  verificationBlockingPassed,
  verificationRecommendedScore,
  type VerificationCheckId,
  type VerificationProfileSnapshot,
} from '../../lib/verificationSelfCheck';
import { cn } from '../../lib/utils';
import type { TranslationKey } from '../../locales/translations';
import { BrandScreenHeader } from '../ui/BrandScreenHeader';
import { Button } from '../ui/Button';
import { useSuccessToast } from '../ui';

type Step = 'ready' | 'upload' | 'done';
type OcrStatus = 'idle' | 'checking' | IdNameMatchLevel | 'inconclusive';

const OCR_MATCH_OK: ReadonlySet<OcrStatus> = new Set(['strong']);

export interface VerificationFlowProps {
  userId: string;
  profile: VerificationProfileSnapshot;
  onComplete: () => void | Promise<void>;
  onSkip: () => void;
  onEditProfile?: () => void;
}

const CHECK_LABEL: Record<VerificationCheckId, TranslationKey> = {
  namePresent: 'verify.check.namePresent',
  nameFormat: 'verify.check.nameFormat',
  nameNotPlaceholder: 'verify.check.nameNotPlaceholder',
  photo: 'verify.check.photo',
  phone: 'verify.check.phone',
  location: 'verify.check.location',
};

const CHECK_HINT: Record<VerificationCheckId, TranslationKey> = {
  namePresent: 'verify.check.namePresentHint',
  nameFormat: 'verify.check.nameFormatHint',
  nameNotPlaceholder: 'verify.check.nameNotPlaceholderHint',
  photo: 'verify.check.photoHint',
  phone: 'verify.check.phoneHint',
  location: 'verify.check.locationHint',
};

export const VerificationFlow: React.FC<VerificationFlowProps> = ({
  userId,
  profile,
  onComplete,
  onSkip,
  onEditProfile,
}) => {
  const { t } = useTranslation();
  const successToast = useSuccessToast();
  const [step, setStep] = useState<Step>('ready');
  const [idFile, setIdFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [confirmMatch, setConfirmMatch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ocrStatus, setOcrStatus] = useState<OcrStatus>('idle');
  const ocrRunId = useRef(0);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const displayName = normalizeVerificationName(profile.name ?? '') || t('verify.nameMissing');
  const alreadyVerified = isAlreadyVerified(profile);
  const pending = isVerificationPending(profile);

  const checks = useMemo(() => runVerificationSelfChecks(profile), [profile]);
  const blockingOk = verificationBlockingPassed(checks);
  const recScore = verificationRecommendedScore(checks);
  const blockingChecks = checks.filter((c) => c.severity === 'blocking');
  const recommendedChecks = checks.filter((c) => c.severity === 'recommended');
  const ocrMatched = OCR_MATCH_OK.has(ocrStatus);
  const canSubmit = Boolean(idFile && confirmMatch && blockingOk && ocrMatched && !busy);

  const steps: Step[] = ['ready', 'upload', 'done'];
  const stepIndex = steps.indexOf(step);
  const progress = ((stepIndex + 1) / steps.length) * 100;

  const onPickFile = (file: File | null) => {
    setError(null);
    setOcrStatus('idle');
    setConfirmMatch(false);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (!file) {
      setIdFile(null);
      return;
    }
    const gate = validateIdImageFile(file);
    if (gate === 'type') {
      setError(t('verify.error.fileType'));
      setIdFile(null);
      return;
    }
    if (gate === 'size') {
      setError(t('verify.error.fileSize'));
      setIdFile(null);
      return;
    }
    setIdFile(file);
    setPreviewUrl(URL.createObjectURL(file));

    const runId = ++ocrRunId.current;
    const profileName = normalizeVerificationName(profile.name ?? '');
    if (!profileName || !blockingOk) {
      setOcrStatus('none');
      return;
    }

    setOcrStatus('checking');
    void scanIdForProfileName(file, profileName).then((result) => {
      if (runId !== ocrRunId.current) return;
      if (!result.text.trim()) {
        setOcrStatus('inconclusive');
        setConfirmMatch(false);
        return;
      }
      const level = result.match.level;
      setOcrStatus(level);
      if (OCR_MATCH_OK.has(level)) {
        setConfirmMatch(true);
        successToast(t('verify.ocr.verifiedTitle'), t('verify.ocr.verifiedBody'));
      } else {
        setConfirmMatch(false);
      }
    });
  };

  const handleSubmit = async () => {
    if (!idFile || !confirmMatch || !blockingOk || !ocrMatched) return;
    setBusy(true);
    setError(null);
    try {
      await submitIdentityVerificationDocuments(userId, idFile, { autoApprove: true });
      successToast(t('verify.doneToastTitle'), t('verify.doneToastBody'));
      setStep('done');
    } catch (e) {
      console.error(e);
      setError(t('verify.error.upload'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-presence="trust" className="flex min-h-dvh flex-col bg-d5 font-body text-i0">
      <BrandScreenHeader
        subtitle={t('verify.subtitle', { step: String(stepIndex + 1), total: String(steps.length) })}
        onBack={step === 'upload' ? () => setStep('ready') : onSkip}
      />

      <div className="shrink-0 border-b border-line bg-wh px-4 pb-3">
        <div className="mx-auto h-1.5 max-w-lg overflow-hidden rounded-full bg-d5">
          <motion.div
            className="h-full rounded-full bg-d60"
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.2 }}
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-lg px-4 py-5 pb-10">
          <AnimatePresence mode="wait">
            {step === 'ready' ? (
              <motion.div
                key="ready"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={SPRING_SOFT}
                className="space-y-4"
              >
                <div className="text-center">
                  <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-[20px] bg-d60 text-wh shadow-sm">
                    <ShieldCheck className="h-8 w-8" aria-hidden />
                  </div>
                  <h1 className="font-brand text-2xl font-extrabold tracking-tight text-i0">
                    {t('verify.title')}
                  </h1>
                  <p className="mx-auto mt-2 max-w-md font-body text-base leading-relaxed text-i1">
                    {t('verify.intro')}
                  </p>
                </div>

                {alreadyVerified ? (
                  <div
                    role="status"
                    className="rounded-[28px] border border-pos/35 bg-pos-bg px-4 py-4"
                  >
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-pos" aria-hidden />
                      <div>
                        <p className="font-body text-base font-bold text-i0">{t('verify.alreadyTitle')}</p>
                        <p className="mt-1 font-body text-sm leading-relaxed text-i1">
                          {t('verify.alreadyBody')}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      fullWidth
                      className="mt-4"
                      onClick={onSkip}
                    >
                      {t('verify.doneCta')}
                    </Button>
                  </div>
                ) : null}

                {pending && !alreadyVerified ? (
                  <div
                    role="status"
                    className="rounded-[28px] border border-a30/50 bg-a10/70 px-4 py-4"
                  >
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-a50" aria-hidden />
                      <div>
                        <p className="font-body text-base font-bold text-i0">{t('verify.pendingTitle')}</p>
                        <p className="mt-1 font-body text-sm leading-relaxed text-i1">
                          {t('verify.pendingBody')}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      fullWidth
                      className="mt-4"
                      onClick={onSkip}
                    >
                      {t('verify.doneCta')}
                    </Button>
                  </div>
                ) : null}

                {!alreadyVerified && !pending ? (
                  <>
                    <div className="overflow-hidden rounded-[28px] border border-d30/40 bg-wh shadow-sm">
                      <div className="border-b border-line bg-d5 px-4 py-3">
                        <p className="font-body text-xs font-bold uppercase tracking-wide text-d70">
                          {t('verify.selfCheckTitle')}
                        </p>
                        <p className="mt-0.5 font-body text-sm text-i1">{t('verify.selfCheckSubtitle')}</p>
                      </div>
                      <ul className="divide-y divide-line">
                        {blockingChecks.map((check) => (
                          <li key={check.id} className="flex items-start gap-3 px-4 py-3.5">
                            {check.ok ? (
                              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-pos" aria-hidden />
                            ) : (
                              <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-neg" aria-hidden />
                            )}
                            <div className="min-w-0 flex-1">
                              <p
                                className={cn(
                                  'font-body text-base font-semibold',
                                  check.ok ? 'text-i0' : 'text-neg',
                                )}
                              >
                                {t(CHECK_LABEL[check.id])}
                              </p>
                              {!check.ok ? (
                                <p className="mt-0.5 font-body text-sm leading-snug text-i2">
                                  {t(CHECK_HINT[check.id])}
                                </p>
                              ) : null}
                            </div>
                          </li>
                        ))}
                      </ul>
                      <div className="border-t border-line bg-d5/40 px-4 py-3">
                        <p className="mb-2 font-body text-xs font-bold uppercase tracking-wide text-i2">
                          {t('verify.recommendedTitle', {
                            done: String(recScore.done),
                            total: String(recScore.total),
                          })}
                        </p>
                        <ul className="space-y-2">
                          {recommendedChecks.map((check) => (
                            <li key={check.id} className="flex items-start gap-2.5">
                              {check.ok ? (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-pos" aria-hidden />
                              ) : (
                                <Circle className="mt-0.5 h-4 w-4 shrink-0 text-i3" aria-hidden />
                              )}
                              <div className="min-w-0">
                                <p className="font-body text-sm font-semibold text-i0">
                                  {t(CHECK_LABEL[check.id])}
                                </p>
                                {!check.ok ? (
                                  <p className="font-body text-sm text-i2">{t(CHECK_HINT[check.id])}</p>
                                ) : null}
                              </div>
                              {!check.ok && check.id === 'photo' ? (
                                <Camera className="ml-auto h-4 w-4 shrink-0 text-d60" aria-hidden />
                              ) : null}
                              {!check.ok && check.id === 'phone' ? (
                                <Phone className="ml-auto h-4 w-4 shrink-0 text-d60" aria-hidden />
                              ) : null}
                              {!check.ok && check.id === 'location' ? (
                                <MapPin className="ml-auto h-4 w-4 shrink-0 text-d60" aria-hidden />
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="rounded-[28px] border border-d30/40 bg-wh px-4 py-4 shadow-sm">
                      <p className="font-body text-xs font-bold uppercase tracking-wide text-i2">
                        {t('verify.nameCardLabel')}
                      </p>
                      <div className="mt-2 flex items-center gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-d5 text-d60">
                          <User className="h-5 w-5" aria-hidden />
                        </span>
                        <p className="min-w-0 flex-1 font-brand text-xl font-extrabold tracking-tight text-i0">
                          {displayName}
                        </p>
                      </div>
                      <p className="mt-2 font-body text-sm leading-relaxed text-i2">
                        {t('verify.nameCardHint')}
                      </p>
                      {onEditProfile ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="md"
                          fullWidth
                          className="mt-3"
                          onClick={onEditProfile}
                        >
                          {t('verify.editProfileCta')}
                        </Button>
                      ) : null}
                    </div>

                    <Button
                      type="button"
                      variant="primary"
                      size="lg"
                      fullWidth
                      disabled={!blockingOk}
                      onClick={() => {
                        setConfirmMatch(blockingOk);
                        setStep('upload');
                      }}
                    >
                      {blockingOk ? t('verify.continueUpload') : t('verify.fixBlockingFirst')}
                    </Button>
                    {!blockingOk ? (
                      <p className="text-center font-body text-sm text-i2">{t('verify.blockingFooter')}</p>
                    ) : null}
                  </>
                ) : null}
              </motion.div>
            ) : null}

            {step === 'upload' ? (
              <motion.div
                key="upload"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={SPRING_SOFT}
                className="space-y-4"
              >
                <div>
                  <h2 className="font-brand text-xl font-extrabold tracking-tight text-i0">
                    {t('verify.uploadTitle')}
                  </h2>
                  <p className="mt-1 font-body text-base leading-relaxed text-i1">
                    {t('verify.uploadBody')}
                  </p>
                </div>

                <label className="flex min-h-12 cursor-pointer items-start gap-3 rounded-[20px] border border-line bg-wh p-4">
                  <input
                    type="checkbox"
                    checked={confirmMatch}
                    disabled={!ocrMatched}
                    onChange={(e) => setConfirmMatch(ocrMatched ? e.target.checked : false)}
                    className="mt-1 size-5 accent-d60 rounded border-line disabled:opacity-50"
                  />
                  <span className="font-body text-base leading-relaxed text-i1">
                    {t('verify.confirmMatch', { name: displayName })}
                  </span>
                </label>

                <input
                  type="file"
                  id="gov-id-upload"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
                />
                <label
                  htmlFor="gov-id-upload"
                  onClick={(e) => {
                    e.preventDefault();
                    void (async () => {
                      const { ensureCameraPermission } = await import('../../lib/nativePermissions');
                      await ensureCameraPermission();
                      document.getElementById('gov-id-upload')?.click();
                    })();
                  }}
                  className={cn(
                    'block w-full cursor-pointer overflow-hidden rounded-[28px] border-2 border-dashed border-d30 bg-wh text-center transition-colors hover:bg-d5',
                    idFile ? 'p-3' : 'p-8',
                  )}
                >
                  {idFile && previewUrl ? (
                    <div>
                      <img
                        src={previewUrl}
                        alt=""
                        className="mx-auto mb-3 max-h-48 rounded-[20px] object-contain"
                      />
                      <p className="font-body text-base font-semibold text-i0">{idFile.name}</p>
                      <p className="mt-1 font-body text-sm text-d60">{t('verify.tapReplace')}</p>
                    </div>
                  ) : (
                    <div>
                      <Upload className="mx-auto mb-2 h-10 w-10 text-d60" aria-hidden />
                      <p className="font-body text-base font-semibold text-i0">{t('verify.uploadCta')}</p>
                      <p className="mt-1 font-body text-sm text-i2">{t('verify.uploadFormats')}</p>
                    </div>
                  )}
                </label>

                {ocrStatus === 'checking' ? (
                  <div
                    role="status"
                    className="flex items-center gap-2.5 rounded-[20px] border border-line bg-wh px-4 py-3"
                  >
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-d60" aria-hidden />
                    <p className="font-body text-sm text-i1">{t('verify.ocr.checking')}</p>
                  </div>
                ) : null}
                {ocrStatus === 'strong' ? (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 rounded-[20px] border border-pos/35 bg-pos-bg px-4 py-3"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-pos" aria-hidden />
                    <p className="font-body text-sm leading-relaxed text-i0">{t('verify.ocr.match')}</p>
                  </div>
                ) : null}
                {ocrStatus === 'partial' ||
                ocrStatus === 'weak' ||
                ocrStatus === 'none' ||
                ocrStatus === 'inconclusive' ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-[20px] border border-g30 bg-g10 px-4 py-3"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-g50" aria-hidden />
                    <div className="min-w-0 space-y-2">
                      <p className="font-body text-sm leading-relaxed text-i0">
                        {t('verify.ocr.retake')}
                      </p>
                      {onEditProfile ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={onEditProfile}
                        >
                          {t('verify.editProfileCta')}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {error ? (
                  <p className="font-body text-base font-medium text-neg" role="alert">
                    {error}
                  </p>
                ) : null}

                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={!canSubmit}
                  onClick={() => void handleSubmit()}
                >
                  {busy ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
                      {t('verify.submitting')}
                    </span>
                  ) : (
                    t('verify.submitCta')
                  )}
                </Button>
                {idFile && ocrStatus === 'checking' ? (
                  <p className="text-center font-body text-sm text-i2">{t('verify.ocr.waitToSubmit')}</p>
                ) : null}
                {idFile &&
                !ocrMatched &&
                ocrStatus !== 'idle' &&
                ocrStatus !== 'checking' ? (
                  <p className="text-center font-body text-sm text-i2">{t('verify.ocr.submitBlocked')}</p>
                ) : null}
              </motion.div>
            ) : null}

            {step === 'done' ? (
              <motion.div
                key="done"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center pt-2 text-center"
              >
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-pos/15">
                  <CheckCircle2 className="h-9 w-9 text-pos" aria-hidden />
                </div>
                <h2 className="font-brand text-2xl font-extrabold tracking-tight text-i0">
                  {t('verify.doneTitle')}
                </h2>
                <p className="mt-2 max-w-md font-body text-base leading-relaxed text-i1">
                  {t('verify.doneBody')}
                </p>
                <p className="mt-2 max-w-md font-body text-sm leading-relaxed text-i2">
                  {t('verify.doneHint')}
                </p>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  fullWidth
                  className="mt-8 max-w-sm"
                  onClick={() => void onComplete()}
                >
                  {t('verify.doneCta')}
                </Button>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default VerificationFlow;
