/**
 * Claim or decline a community recommendation invite (consent-first).
 */

import { CheckCircle2, MapPin, Shield, UserRound } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/TranslationContext';
import {
  claimCommunityReferral,
  declineCommunityReferral,
  resolveCommunityReferralClaimToken,
  type CommunityReferralListItem,
} from '../../lib/communityReferralAPI';
import { BrandScreenHeader } from '../ui/BrandScreenHeader';
import { Button } from '../ui/Button';
import { EmptyPanel } from '../ui/EmptyPanel';
import { useErrorToast, useSuccessToast } from '../ui';

export interface ClaimCommunityReferralScreenProps {
  token: string;
  onBack: () => void;
  onSignedOutNeedAuth?: () => void;
  onOpenProfile?: (userId: string) => void;
}

export const ClaimCommunityReferralScreen: React.FC<ClaimCommunityReferralScreenProps> = ({
  token,
  onBack,
  onSignedOutNeedAuth,
  onOpenProfile,
}) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const successToast = useSuccessToast();
  const errorToast = useErrorToast();

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [referral, setReferral] = useState<CommunityReferralListItem | null>(null);
  const [done, setDone] = useState<'claimed' | 'declined' | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        if (!user?.uid) {
          setError('auth');
          return;
        }
        const resolved = await resolveCommunityReferralClaimToken(token);
        if (cancelled) return;
        setReferral(resolved.referral);
        if (resolved.referral.consentState === 'claimed') {
          setDone('claimed');
        } else if (resolved.referral.consentState === 'declined') {
          setDone('declined');
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) {
          setError(err instanceof Error ? err.message : t('community.claimLoadFail'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, user?.uid, t]);

  const handleClaim = async () => {
    if (!user?.uid) {
      onSignedOutNeedAuth?.();
      return;
    }
    setBusy(true);
    try {
      await claimCommunityReferral(token, user.uid);
      setDone('claimed');
      successToast(t('community.claimedTitle'), t('community.claimedDesc'));
    } catch (err) {
      console.error(err);
      errorToast(
        t('community.claimFailTitle'),
        err instanceof Error ? err.message : t('community.claimFailDesc'),
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDecline = async () => {
    if (!user?.uid) {
      onSignedOutNeedAuth?.();
      return;
    }
    setBusy(true);
    try {
      await declineCommunityReferral(token, user.uid);
      setDone('declined');
      successToast(t('community.declinedTitle'), t('community.declinedDesc'));
    } catch (err) {
      console.error(err);
      errorToast(
        t('community.declineFailTitle'),
        err instanceof Error ? err.message : t('community.declineFailDesc'),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-presence="trust" className="flex h-dvh flex-col bg-d5 font-body text-i0">
      <BrandScreenHeader subtitle={t('community.claimSubtitle')} onBack={onBack} />

      <div className="flex-1 overflow-y-auto px-5 py-5">
        {loading ? (
          <div className="rounded-[28px] border border-line bg-wh p-6 shadow-sm">
            <p className="font-body text-sm text-i2">{t('community.loading')}</p>
          </div>
        ) : error === 'auth' ? (
          <EmptyPanel
            title={t('community.signInTitle')}
            description={t('community.signInBody')}
            actionLabel={t('community.signInCta')}
            onAction={onSignedOutNeedAuth}
            tone="operational"
          />
        ) : error ? (
          <EmptyPanel
            title={t('community.claimLoadFail')}
            description={error}
            actionLabel={t('community.backHome')}
            onAction={onBack}
            tone="operational"
          />
        ) : referral ? (
          <div className="space-y-4">
            <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
              <div className="mb-3 flex items-center gap-2 text-d60">
                <Shield className="h-5 w-5" aria-hidden />
                <span className="font-body text-xs font-bold uppercase tracking-wide">
                  {t('community.consentBadge')}
                </span>
              </div>
              <h1 className="font-brand text-[26px] font-extrabold tracking-tight text-i0">
                {referral.providerDisplayName}
              </h1>
              <p className="mt-1 font-body text-sm font-semibold text-d70">{referral.category}</p>
              <p className="mt-3 flex items-start gap-2 font-body text-sm text-i1">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-d60" aria-hidden />
                {referral.serviceArea}
              </p>
              <p className="mt-3 font-body text-sm leading-relaxed text-i2">
                {referral.relationshipContext}
              </p>
              {referral.photoURLs && referral.photoURLs.length > 0 ? (
                <div className="mt-4 flex gap-2 overflow-x-auto">
                  {referral.photoURLs.map((url) => (
                    <img
                      key={url}
                      src={url}
                      alt=""
                      className="h-24 w-24 shrink-0 rounded-2xl border border-line object-cover"
                    />
                  ))}
                </div>
              ) : null}
              <p className="mt-4 rounded-2xl border border-d30/30 bg-d5/50 px-3 py-2.5 font-body text-xs leading-relaxed text-i1">
                {t('community.claimPrivacyNote')}
              </p>
            </div>

            {done === 'claimed' ? (
              <div className="rounded-[28px] border border-pos/30 bg-wh p-5 shadow-sm">
                <div className="flex items-center gap-2 text-pos">
                  <CheckCircle2 className="h-5 w-5" aria-hidden />
                  <p className="font-brand text-[17px] font-bold">{t('community.claimedTitle')}</p>
                </div>
                <p className="mt-2 font-body text-sm text-i2">{t('community.claimedDesc')}</p>
                {user?.uid && onOpenProfile ? (
                  <Button
                    className="mt-4"
                    variant="secondary"
                    fullWidth
                    icon={<UserRound className="h-4 w-4" />}
                    onClick={() => onOpenProfile(user.uid)}
                  >
                    {t('community.openMyProfile')}
                  </Button>
                ) : null}
                <Button className="mt-3" variant="ghost" fullWidth onClick={onBack}>
                  {t('community.done')}
                </Button>
              </div>
            ) : done === 'declined' ? (
              <div className="rounded-[28px] border border-line bg-wh p-5 shadow-sm">
                <p className="font-brand text-[17px] font-bold text-i0">
                  {t('community.declinedTitle')}
                </p>
                <p className="mt-2 font-body text-sm text-i2">{t('community.declinedDesc')}</p>
                <Button className="mt-4" variant="secondary" fullWidth onClick={onBack}>
                  {t('community.done')}
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={busy}
                  onClick={() => void handleClaim()}
                >
                  {t('community.claimCta')}
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  fullWidth
                  disabled={busy}
                  onClick={() => void handleDecline()}
                >
                  {t('community.declineCta')}
                </Button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
