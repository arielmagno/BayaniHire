/**
 * UpgradeSheet — GCash / Maya checkout bottom sheet for HireHero Pro.
 *
 * Shown from the nearby-profile paywall (swipe deck + discover grid).
 * Flow: PayMongo PaymentIntent → PaymentMethod (gcash | paymaya) → attach →
 * redirect to the e-wallet's hosted checkout (next_action.redirect.url).
 *
 * IMPORTANT — entitlement is NOT granted client-side. Payment success must be
 * confirmed by a PayMongo webhook (Cloud Function) that verifies the event
 * signature and writes `premiumTier: 'pro'` to the user document. Until that
 * function is deployed, completed payments will not auto-unlock; see
 * functions/ TODO. Client-side unlocking would be trivially spoofable.
 *
 * App Store note: e-wallet checkout is fine for the web/PWA build. Inside the
 * iOS/Android store builds, digital subscriptions must go through IAP
 * (Apple 3.1.1 / Play Billing) — gate this sheet per-platform at release.
 */

import { AnimatePresence, motion } from 'framer-motion';
import { Check, Crown, X } from 'lucide-react';
import { SHEET_TRANSITION, UI_TRANSITION } from '../../lib/motion';
import React, { useState } from 'react';
import { useTranslation } from '../../context/TranslationContext';
import {
  PAYMENT_METHODS,
  SUBSCRIPTION_TIERS,
  type PaymentMethodId,
} from '../../lib/payments/constants';
import {
  attachPaymentMethod,
  createPaymentIntent,
  isPayMongoClientLive,
} from '../../lib/payments/paymongo';
import type { UserProfile } from '../../types/matching';
import { useErrorToast, useInfoToast } from './Toast';

interface UpgradeSheetProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  onSeeAllPlans?: () => void;
}

type WalletKey = 'gcash' | 'maya';

const WALLETS: Array<{ key: WalletKey; label: string }> = [
  { key: 'gcash', label: PAYMENT_METHODS.gcash.name },
  { key: 'maya', label: PAYMENT_METHODS.maya.name },
];

export const UpgradeSheet: React.FC<UpgradeSheetProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSeeAllPlans,
}) => {
  const { t } = useTranslation();
  const infoToast = useInfoToast();
  const errorToast = useErrorToast();
  const [payingWith, setPayingWith] = useState<WalletKey | null>(null);

  const pro = SUBSCRIPTION_TIERS.pro;
  const benefits = [t('upgrade.benefit1'), t('upgrade.benefit2'), t('upgrade.benefit3')];

  const startCheckout = async (wallet: WalletKey) => {
    if (payingWith) return;
    if (!isPayMongoClientLive()) {
      infoToast(t('upgrade.notConfiguredTitle'), t('upgrade.notConfiguredDesc'));
      return;
    }
    setPayingWith(wallet);
    try {
      const intent = await createPaymentIntent(
        pro.priceCentavos,
        `HireHero Pro — monthly subscription`,
        { userId: currentUser?.id ?? 'unknown', tier: 'pro' },
      );
      // PayMongo's API expects its own method ids ('gcash' | 'paymaya'),
      // which for Maya differs from our constants key.
      const payMongoMethodId = PAYMENT_METHODS[wallet].id as PaymentMethodId;
      const attached = await attachPaymentMethod(
        intent.id,
        payMongoMethodId,
        {
          name: currentUser?.name ?? 'HireHero user',
          email: currentUser?.email ?? '',
          phone: currentUser?.phone ?? '',
        },
        `${window.location.origin}/profile?upgrade=return`,
      );
      const redirectUrl = attached.next_action?.redirect?.url;
      if (!redirectUrl) {
        throw new Error('No checkout URL returned');
      }
      infoToast(t('upgrade.redirecting'), '');
      window.location.assign(redirectUrl);
    } catch (err) {
      console.error('Upgrade checkout failed:', err);
      errorToast(
        t('upgrade.failedTitle'),
        err instanceof Error ? err.message : t('toast.tryAgain'),
      );
      setPayingWith(null);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={UI_TRANSITION}
            onClick={onClose}
            className="fixed inset-0 z-[900] bg-d90/80"
            aria-hidden
          />
          <motion.div
            role="dialog"
            data-presence="value"
            aria-modal="true"
            aria-label={t('upgrade.title')}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SHEET_TRANSITION}
            className="fixed inset-x-0 bottom-0 z-[901] rounded-t-[28px] bg-wh shadow-toast"
            style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}
          >
            <div className="mx-auto max-w-lg px-6 pt-3">
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" />

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-g50 text-wh">
                    <Crown className="h-6 w-6" />
                  </span>
                  <div>
                    <h2 className="font-brand text-xl font-extrabold leading-tight text-i0">
                      {t('upgrade.title')}
                    </h2>
                    <p className="font-body text-sm text-i2">
                      {t('upgrade.plan')} ·{' '}
                      <span className="font-bold text-i0">{pro.priceDisplay}</span>
                      {t('upgrade.perMonth')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t('settings.close')}
                  className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full bg-bg text-i1 transition-colors duration-150 hover:bg-d5 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <ul className="mt-5 space-y-2.5">
                {benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-pos-bg text-pos">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                    <span className="font-body text-sm leading-snug text-i1">{benefit}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-6 font-body text-[11px] font-bold uppercase tracking-[0.16em] text-i3">
                {t('upgrade.payWith')}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {WALLETS.map(({ key, label }, index) => {
                  const isPrimary = index === 0;
                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={payingWith !== null}
                      onClick={() => void startCheckout(key)}
                      className={
                        isPrimary
                          ? 'flex h-14 items-center justify-center gap-2 rounded-2xl border-2 border-a50 bg-a50 font-brand text-base font-extrabold text-wh transition-colors duration-150 hover:bg-a60 hover:border-a60 active:scale-[0.97] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2'
                          : 'flex h-14 items-center justify-center gap-2 rounded-2xl border-2 border-d60 bg-wh font-brand text-base font-extrabold text-d60 transition-colors duration-150 hover:bg-d5 active:scale-[0.97] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2'
                      }
                    >
                      {payingWith === key ? (
                        <span
                          className={
                            isPrimary
                              ? 'h-5 w-5 animate-spin rounded-full border-2 border-wh border-t-transparent'
                              : 'h-5 w-5 animate-spin rounded-full border-2 border-d60 border-t-transparent'
                          }
                        />
                      ) : null}
                      {label}
                    </button>
                  );
                })}
              </div>

              {onSeeAllPlans && (
                <button
                  type="button"
                  onClick={onSeeAllPlans}
                  className="mt-4 min-h-11 w-full rounded-xl py-2 text-center font-body text-sm font-bold text-d60 transition-colors duration-150 hover:bg-d5 hover:text-d70 focus:outline-none focus:ring-2 focus:ring-d60 focus:ring-offset-2 active:scale-[0.98]"
                >
                  {t('upgrade.allPlans')}
                </button>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default UpgradeSheet;
