/**
 * Recommender / recipient list of community referrals.
 */

import { ChevronRight, UserPlus } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from '../../context/TranslationContext';
import {
  listMyCommunityReferrals,
  listReceivedCommunityReferrals,
  type CommunityReferralListItem,
} from '../../lib/communityReferralAPI';
import type { CommunityReferralConsentState } from '../../types/communityReferral';
import type { TranslationKey } from '../../locales/translations';
import { BrandScreenHeader } from '../ui/BrandScreenHeader';
import { Button } from '../ui/Button';
import { EmptyPanel } from '../ui/EmptyPanel';

export interface CommunityReferralsScreenProps {
  onBack: () => void;
  onRecommend: () => void;
  onOpenClaimedProfile?: (userId: string) => void;
}

function statusKey(state: CommunityReferralConsentState): TranslationKey {
  switch (state) {
    case 'pending_invite':
      return 'community.statusPending';
    case 'invited':
      return 'community.statusInvited';
    case 'claimed':
      return 'community.statusClaimed';
    case 'declined':
      return 'community.statusDeclined';
    case 'expired':
      return 'community.statusExpired';
    default:
      return 'community.statusInvited';
  }
}

export const CommunityReferralsScreen: React.FC<CommunityReferralsScreenProps> = ({
  onBack,
  onRecommend,
  onOpenClaimedProfile,
}) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [tab, setTab] = useState<'sent' | 'forMe'>('sent');
  const [rows, setRows] = useState<CommunityReferralListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    setError(false);
    try {
      const data =
        tab === 'sent'
          ? await listMyCommunityReferrals(user.uid)
          : await listReceivedCommunityReferrals(user.uid);
      setRows(data);
    } catch (err) {
      console.error(err);
      setError(true);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [tab, user?.uid]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div data-presence="operational" className="flex h-dvh flex-col bg-bg font-body text-i0">
      <BrandScreenHeader subtitle={t('community.listSubtitle')} onBack={onBack} />

      <div className="px-5 pt-3">
        <div className="grid grid-cols-2 gap-1 rounded-[28px] border border-line bg-wh p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => setTab('sent')}
            className={`min-h-11 rounded-2xl font-body text-sm font-bold transition-colors ${
              tab === 'sent' ? 'bg-d60 text-wh' : 'text-i2 hover:bg-d5'
            }`}
          >
            {t('community.tabSent')}
          </button>
          <button
            type="button"
            onClick={() => setTab('forMe')}
            className={`min-h-11 rounded-2xl font-body text-sm font-bold transition-colors ${
              tab === 'forMe' ? 'bg-d60 text-wh' : 'text-i2 hover:bg-d5'
            }`}
          >
            {t('community.tabForMe')}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4 pb-28">
        {loading ? (
          <p className="font-body text-sm text-i2">{t('community.loading')}</p>
        ) : error ? (
          <EmptyPanel
            title={t('community.listFailTitle')}
            description={t('community.listFailDesc')}
            actionLabel={t('community.retry')}
            onAction={() => void load()}
            tone="operational"
          />
        ) : rows.length === 0 ? (
          <EmptyPanel
            title={t('community.emptyTitle')}
            description={t('community.emptyDesc')}
            actionLabel={t('community.recommendCta')}
            onAction={onRecommend}
            tone="operational"
          />
        ) : (
          <ul className="space-y-3">
            {rows.map((row) => {
              const canOpen =
                row.consentState === 'claimed' &&
                !!row.claimedProviderUserId &&
                onOpenClaimedProfile;
              return (
                <li key={row.id}>
                  <button
                    type="button"
                    disabled={!canOpen}
                    onClick={() => {
                      if (canOpen && row.claimedProviderUserId) {
                        onOpenClaimedProfile(row.claimedProviderUserId);
                      }
                    }}
                    className="flex w-full items-start gap-3 rounded-[28px] border border-line bg-wh p-4 text-left shadow-sm disabled:cursor-default"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-d5 text-d60">
                      <UserPlus className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-brand text-[15px] font-bold text-i0">
                        {row.providerDisplayName}
                      </span>
                      <span className="mt-0.5 block font-body text-xs text-i2">
                        {row.category} · {row.serviceArea}
                      </span>
                      <span className="mt-2 inline-flex rounded-full bg-d5 px-2.5 py-1 font-body text-[10px] font-bold uppercase tracking-wide text-d70">
                        {t(statusKey(row.consentState))}
                      </span>
                    </span>
                    {canOpen ? (
                      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-i3" aria-hidden />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="border-t border-line bg-wh px-5 py-4 pb-safe">
        <Button variant="primary" size="lg" fullWidth onClick={onRecommend}>
          {t('community.recommendCta')}
        </Button>
      </div>
    </div>
  );
};
