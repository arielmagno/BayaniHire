/**
 * Recommend someone you trust — consent-first community referral form.
 * Natural conversational prompts; email invite workflow; barangay place search.
 */

import { Camera, Lock, Mail, MapPin, Plus, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/TranslationContext';
import { SKILLS_DATABASE } from '../../constants/skillsCatalog';
import {
  createCommunityReferral,
  uploadCommunityReferralPhoto,
} from '../../lib/communityReferralAPI';
import type { PlaceSuggestion } from '../../lib/phLocationSearch';
import { searchPhilippinePlaces } from '../../lib/phLocationSearch';
import { copyReferralCode } from '../../lib/referralUtils';
import { BrandScreenHeader } from '../ui/BrandScreenHeader';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { useErrorToast, useSuccessToast } from '../ui';

const CATEGORIES = Object.keys(SKILLS_DATABASE);

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export interface RecommendSomeoneScreenProps {
  onBack: () => void;
  onViewList?: () => void;
  initialRequestContext?: string;
}

export const RecommendSomeoneScreen: React.FC<RecommendSomeoneScreenProps> = ({
  onBack,
  onViewList,
  initialRequestContext = '',
}) => {
  const { user, profile } = useAuth();
  const { t } = useTranslation();
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0] ?? 'Home Services');
  const [serviceArea, setServiceArea] = useState('');
  const [relationshipContext, setRelationshipContext] = useState('');
  const [performanceStory, setPerformanceStory] = useState(initialRequestContext);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [claimUrl, setClaimUrl] = useState<string | null>(null);
  const [mailtoHref, setMailtoHref] = useState<string | null>(null);

  const [areaSuggestions, setAreaSuggestions] = useState<PlaceSuggestion[]>([]);
  const [areaSuggestBusy, setAreaSuggestBusy] = useState(false);
  const [areaFocused, setAreaFocused] = useState(false);

  const canSubmit =
    displayName.trim().length >= 2 &&
    category.trim().length > 0 &&
    serviceArea.trim().length >= 2 &&
    relationshipContext.trim().length >= 8 &&
    performanceStory.trim().length >= 8 &&
    isValidEmail(email) &&
    !submitting;

  useEffect(() => {
    const q = serviceArea.trim();
    if (!areaFocused || q.length < 2) {
      setAreaSuggestions([]);
      return;
    }
    const id = window.setTimeout(async () => {
      setAreaSuggestBusy(true);
      try {
        const rows = await searchPhilippinePlaces(q);
        setAreaSuggestions(rows);
      } catch {
        setAreaSuggestions([]);
      } finally {
        setAreaSuggestBusy(false);
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [serviceArea, areaFocused]);

  const onPickPhotos = (files: FileList | null) => {
    if (!files?.length) return;
    const nextFiles = [...photoFiles];
    const nextPreviews = [...photoPreviews];
    Array.from(files).forEach((file) => {
      if (nextFiles.length >= 3) return;
      if (!file.type.startsWith('image/')) return;
      nextFiles.push(file);
      nextPreviews.push(URL.createObjectURL(file));
    });
    setPhotoFiles(nextFiles);
    setPhotoPreviews(nextPreviews);
  };

  const removePhoto = (index: number) => {
    URL.revokeObjectURL(photoPreviews[index] ?? '');
    setPhotoFiles((prev) => prev.filter((_, i) => i !== index));
    setPhotoPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!user?.uid || !canSubmit) return;
    setSubmitting(true);
    try {
      const photoURLs: string[] = [];
      for (const file of photoFiles) {
        photoURLs.push(await uploadCommunityReferralPhoto(user.uid, file));
      }

      const result = await createCommunityReferral({
        recommenderId: user.uid,
        recommenderName: profile?.name || user.displayName || 'A HireHero client',
        recipientUserId: user.uid,
        requestContext: performanceStory.trim(),
        providerDisplayName: displayName.trim(),
        category: category.trim(),
        serviceArea: serviceArea.trim(),
        relationshipContext: relationshipContext.trim(),
        photoURLs,
        privateContact: {
          email: email.trim(),
          phoneNumber: phone.trim() || undefined,
        },
      });

      setClaimUrl(result.claimUrl);
      setMailtoHref(result.mailtoHref);
      successToast(t('community.createdTitle'), t('community.createdDesc'));

      // Open the prepared email so the referred worker gets notified to sign up.
      window.setTimeout(() => {
        window.location.href = result.mailtoHref;
      }, 400);
    } catch (err) {
      console.error(err);
      errorToast(
        t('community.createFailTitle'),
        err instanceof Error ? err.message : t('community.createFailDesc'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const shareInvite = async () => {
    if (!claimUrl) return;
    const message = t('community.shareMessage', { name: displayName.trim(), url: claimUrl });
    try {
      if (navigator.share) {
        await navigator.share({ title: 'HireHero', text: message, url: claimUrl });
        return;
      }
    } catch {
      /* fall through */
    }
    const ok = await copyReferralCode(claimUrl);
    if (ok) successToast(t('community.linkCopiedTitle'), t('community.linkCopiedDesc'));
    else errorToast(t('community.copyFailTitle'), t('community.copyFailDesc'));
  };

  if (claimUrl) {
    return (
      <div data-presence="trust" className="flex h-dvh flex-col bg-d5 font-body text-i0">
        <BrandScreenHeader subtitle={t('community.successSubtitle')} onBack={onBack} />
        <div className="flex-1 overflow-y-auto px-5 py-6">
          <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-g10 text-g60">
              <Mail className="h-6 w-6" aria-hidden />
            </div>
            <h1 className="font-brand text-[26px] font-extrabold tracking-tight text-i0">
              {t('community.successTitle')}
            </h1>
            <p className="mt-2 font-body text-sm leading-relaxed text-i2">
              {t('community.successBody', { name: displayName.trim(), email: email.trim() })}
            </p>
            <p className="mt-4 break-all rounded-2xl border border-line bg-bg px-3 py-3 font-body text-xs text-i1">
              {claimUrl}
            </p>
            <div className="mt-5 space-y-3">
              {mailtoHref ? (
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  onClick={() => {
                    window.location.href = mailtoHref;
                  }}
                >
                  {t('community.sendEmailInvite')}
                </Button>
              ) : null}
              <Button variant="secondary" size="md" fullWidth onClick={() => void shareInvite()}>
                {t('community.shareInvite')}
              </Button>
              <Button variant="outline" size="md" fullWidth onClick={onViewList ?? onBack}>
                {t('community.viewMyReferrals')}
              </Button>
              <Button variant="ghost" size="md" fullWidth onClick={onBack}>
                {t('community.done')}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-presence="focused" className="flex h-dvh flex-col bg-bg font-body text-i0">
      <BrandScreenHeader subtitle={t('community.formSubtitle')} onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-5 py-4 pb-32">
        <div className="mb-5 rounded-[28px] border border-g30/40 bg-g10 px-4 py-3.5">
          <div className="flex gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-g60" aria-hidden />
            <div>
              <p className="font-brand text-[15px] font-bold text-i0">
                {t('community.introTitle')}
              </p>
              <p className="mt-1 font-body text-sm leading-relaxed text-i1">
                {t('community.introBody')}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Input
            label={t('community.fieldName')}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder={t('community.fieldNamePh')}
            helperText={t('community.fieldNameHint')}
            autoComplete="name"
          />

          <div>
            <label className="mb-2 block font-body text-sm font-semibold text-i1">
              {t('community.fieldCategory')}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-14 w-full rounded-xl border-2 border-line bg-wh px-4 font-body text-[16px] text-i0 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <p className="mt-1.5 font-body text-sm text-i2">{t('community.fieldCategoryHint')}</p>
          </div>

          <div className="relative">
            <Input
              label={t('community.fieldArea')}
              value={serviceArea}
              onChange={(e) => setServiceArea(e.target.value)}
              onFocus={() => setAreaFocused(true)}
              onBlur={() => window.setTimeout(() => setAreaFocused(false), 180)}
              placeholder={t('community.fieldAreaPh')}
              helperText={t('community.fieldAreaHint')}
              icon={<MapPin className="h-4 w-4" />}
              autoComplete="off"
            />
            {areaFocused && (areaSuggestBusy || areaSuggestions.length > 0) ? (
              <div className="absolute z-20 mt-1 max-h-52 w-full overflow-auto rounded-2xl border border-line bg-wh shadow-lg">
                {areaSuggestBusy && areaSuggestions.length === 0 ? (
                  <p className="px-4 py-3 font-body text-sm text-i2">{t('community.areaSearching')}</p>
                ) : (
                  areaSuggestions.map((place) => (
                    <button
                      key={`${place.label}-${place.lat}-${place.lng}`}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setServiceArea(place.label);
                        setAreaSuggestions([]);
                        setAreaFocused(false);
                      }}
                      className="flex w-full items-start gap-3 border-b border-line/30 px-4 py-3 text-left transition-colors hover:bg-d5/40 last:border-0"
                    >
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-d60" aria-hidden />
                      <span className="font-body text-sm font-semibold leading-snug text-i0">
                        {place.label}
                      </span>
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>

          <div>
            <label className="mb-2 block font-body text-sm font-semibold text-i1">
              {t('community.fieldRelationship')}
            </label>
            <textarea
              value={relationshipContext}
              onChange={(e) => setRelationshipContext(e.target.value)}
              rows={3}
              placeholder={t('community.fieldRelationshipPh')}
              className="w-full rounded-xl border-2 border-line bg-wh px-4 py-3 font-body text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            />
            <p className="mt-1.5 font-body text-sm text-i2">{t('community.fieldRelationshipHint')}</p>
          </div>

          <div>
            <label className="mb-2 block font-body text-sm font-semibold text-i1">
              {t('community.fieldPerformance')}
            </label>
            <textarea
              value={performanceStory}
              onChange={(e) => setPerformanceStory(e.target.value)}
              rows={3}
              placeholder={t('community.fieldPerformancePh')}
              className="w-full rounded-xl border-2 border-line bg-wh px-4 py-3 font-body text-[16px] text-i0 placeholder:text-i3 focus:border-d60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
            />
            <p className="mt-1.5 font-body text-sm text-i2">{t('community.fieldPerformanceHint')}</p>
          </div>

          <Input
            label={t('community.fieldEmail')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('community.fieldEmailPh')}
            helperText={t('community.fieldEmailHint')}
            type="email"
            inputMode="email"
            autoComplete="email"
            error={email.trim() && !isValidEmail(email) ? t('community.fieldEmailInvalid') : undefined}
          />

          <Input
            label={t('community.fieldPhone')}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t('community.fieldPhonePh')}
            helperText={t('community.fieldPhoneHint')}
            inputMode="tel"
            autoComplete="tel"
          />

          <div>
            <p className="mb-2 font-body text-sm font-semibold text-i1">
              {t('community.fieldPhotos')}
            </p>
            <p className="mb-2 font-body text-xs text-i2">{t('community.fieldPhotosHint')}</p>
            <div className="flex flex-wrap gap-2">
              {photoPreviews.map((src, index) => (
                <div key={src} className="relative h-20 w-20 overflow-hidden rounded-2xl border border-line">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removePhoto(index)}
                    aria-label={t('community.removePhoto')}
                    className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-i0/70 text-wh"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {photoFiles.length < 3 ? (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-line bg-wh text-d60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2"
                >
                  {photoFiles.length === 0 ? (
                    <Camera className="h-5 w-5" />
                  ) : (
                    <Plus className="h-5 w-5" />
                  )}
                  <span className="font-body text-[10px] font-semibold">{t('community.addPhoto')}</span>
                </button>
              ) : null}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={(e) => {
                onPickPhotos(e.target.files);
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </div>

      <div className="border-t border-line bg-wh px-5 py-4 pb-safe">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={submitting}
          disabled={!canSubmit}
          onClick={() => void handleSubmit()}
        >
          {t('community.submit')}
        </Button>
      </div>
    </div>
  );
};
