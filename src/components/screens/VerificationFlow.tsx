import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle,
  Loader2,
  Shield,
  Upload,
} from 'lucide-react';
import React, { useState } from 'react';
import { submitIdentityVerificationDocuments } from '../../lib/userAPI';
import { LogoBadge } from '../ui/Logo';

type Step = 'intro' | 'id' | 'complete';

export interface VerificationFlowProps {
  userId: string;
  profileFullName: string;
  onComplete: () => void | Promise<void>;
  onSkip: () => void;
}

export const VerificationFlow: React.FC<VerificationFlowProps> = ({
  userId,
  profileFullName,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState<Step>('intro');
  const [idFile, setIdFile] = useState<File | null>(null);
  const [nameMatches, setNameMatches] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const steps: Step[] = ['intro', 'id', 'complete'];
  const idx = steps.indexOf(step);
  const progress = ((idx + 1) / steps.length) * 100;

  const handleSubmitId = async () => {
    if (!idFile || !nameMatches) return;
    setBusy(true);
    setError(null);
    try {
      await submitIdentityVerificationDocuments(userId, idFile);
      setStep('complete');
    } catch (e) {
      console.error(e);
      setError('Hindi na-upload. Subukan ulit o suriin ang koneksyon.');
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    await onComplete();
  };

  const displayName = profileFullName.trim() || 'Iyong pangalan sa profile';

  return (
    <div data-presence="trust" className="min-h-screen bg-d5 flex flex-col font-body text-i0">
      <div className="bg-wh border-b border-line shadow-sm">
        <div className="max-w-xl mx-auto px-5 py-4">
          <div className="flex items-center justify-between mb-2 gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <LogoBadge size={28} />
              <h3 className="text-sm font-body font-semibold text-i2">
                Hakbang {idx + 1} / {steps.length}
              </h3>
            </div>
            <button type="button" onClick={onSkip} className="min-h-11 px-2 text-sm font-semibold text-d60 hover:text-d70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2 rounded-xl">
              Isara
            </button>
          </div>
          <div className="w-full h-2 bg-d5 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-d60"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.25 }}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-xl w-full mx-auto px-5 py-8">
        <AnimatePresence mode="wait">
          {step === 'intro' && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="flex flex-col items-center text-center"
            >
              <div className="w-20 h-20 bg-d70 rounded-full flex items-center justify-center mb-5 shadow-lg">
                <Shield className="w-10 h-10 text-wh" />
              </div>
              <h2 className="font-brand font-extrabold text-2xl text-i0 mb-2">
                Beripikasyon ng profile
              </h2>
              <p className="text-i2 text-sm leading-relaxed mb-6 max-w-md">
                Mag-upload ng valid government ID para makita ng komunidad na ikaw ay tunay na user.
                Ang pangalan sa ID dapat{' '}
                <strong className="text-i0">eksaktong tumugma</strong> sa buong pangalan sa iyong HireHero
                profile.
              </p>
              <div className="w-full rounded-card border border-d30 bg-wh px-4 py-3 text-left mb-8 shadow-sm">
                <p className="text-xs font-semibold text-i2 uppercase tracking-wide mb-1">
                  Pangalan sa profile ngayon
                </p>
                <p className="font-brand font-bold text-lg text-i0">{displayName}</p>
                <p className="text-xs text-i3 mt-2">
                  Kung hindi tugma sa ID, i-edit muna ang profile (pangalan) bago mag-submit.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep('id')}
                className="min-h-[44px] w-full max-w-sm rounded-2xl bg-a50 py-3.5 font-bold text-wh shadow-apoy hover:bg-a60 active:scale-[0.98] transition-all"
              >
                Magpatuloy — mag-upload ng ID
              </button>
            </motion.div>
          )}

          {step === 'id' && (
            <motion.div
              key="id"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
            >
              <button
                type="button"
                onClick={() => setStep('intro')}
                className="flex items-center gap-2 text-i2 hover:text-i0 mb-6 text-sm font-semibold"
              >
                <ArrowLeft className="w-4 h-4" />
                Bumalik
              </button>

              <h2 className="font-brand font-extrabold text-xl text-i0 mb-2">Government ID</h2>
              <p className="text-sm text-i2 mb-4 leading-relaxed">
                Tanggap: Passport, Driver&apos;s license, National ID, SSS/GSIS ID, at iba pang valid ID.
              </p>

              <label className="flex min-h-[44px] items-start gap-3 cursor-pointer rounded-xl border border-line bg-wh p-4 mb-4">
                <input
                  type="checkbox"
                  checked={nameMatches}
                  onChange={(e) => setNameMatches(e.target.checked)}
                  className="mt-1 size-4 accent-d60 rounded border-line"
                />
                <span className="text-sm text-i1 text-left leading-relaxed">
                  Kinukumpirma kong ang pangalan sa aking ID ay tumutugma sa profile kong pangalan:{' '}
                  <strong className="text-i0">{displayName}</strong>.
                </span>
              </label>

              <input
                type="file"
                id="gov-id-upload"
                accept="image/*"
                className="hidden"
                onChange={(e) => setIdFile(e.target.files?.[0] ?? null)}
              />
              <label
                htmlFor="gov-id-upload"
                className="block w-full cursor-pointer rounded-card border-2 border-dashed border-d30 bg-wh p-8 text-center hover:bg-d5 transition-colors mb-4"
              >
                {idFile ? (
                  <div>
                    <CheckCircle className="w-10 h-10 text-pos mx-auto mb-2" />
                    <p className="font-semibold text-i0">{idFile.name}</p>
                    <p className="text-xs text-i3 mt-1">I-tap para palitan</p>
                  </div>
                ) : (
                  <div>
                    <Upload className="w-10 h-10 text-d60 mx-auto mb-2" />
                    <p className="font-semibold text-i0">Mag-upload ng larawan ng ID</p>
                    <p className="text-xs text-i3 mt-1">PNG o JPG</p>
                  </div>
                )}
              </label>

              {error ? (
                <p className="text-sm text-neg mb-3 font-medium">{error}</p>
              ) : null}

              <button
                type="button"
                disabled={!idFile || !nameMatches || busy}
                onClick={() => void handleSubmitId()}
                className="min-h-[44px] w-full rounded-2xl bg-a50 py-3.5 font-bold text-wh shadow-apoy hover:bg-a60 disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2 active:scale-[0.98]"
              >
                {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                I-submit para sa review
              </button>
            </motion.div>
          )}

          {step === 'complete' && (
            <motion.div
              key="complete"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center text-center pt-4"
            >
              <div className="w-20 h-20 rounded-full bg-pos/15 flex items-center justify-center mb-5">
                <CheckCircle className="w-11 h-11 text-pos" />
              </div>
              <h2 className="font-brand font-extrabold text-2xl text-i0 mb-2">Natanggap ang submission</h2>
              <p className="text-i2 text-sm leading-relaxed mb-2 max-w-md">
                Status ng profile verification:{' '}
                <span className="font-bold text-a50">Pending review</span>. Iri-review ito ng admin sa loob ng
                karaniwang 24–48 oras.
              </p>
              <p className="text-xs text-i3 mb-8 max-w-md">
                Makikita mo ang &quot;Pending review&quot; sa profile habang hindi pa aprubado. Kapag aprubado,
                lalabas ang verified badge (pag naitaas na ang verification tier ng admin).
              </p>
              <button
                type="button"
                onClick={() => void finish()}
                className="min-h-[44px] w-full max-w-sm rounded-2xl bg-a50 py-3.5 font-bold text-wh shadow-apoy hover:bg-a60 active:scale-[0.98]"
              >
                Bumalik sa profile
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
