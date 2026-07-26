import { AnimatePresence, motion } from 'framer-motion';
import { Copy, Gift, Share2 } from 'lucide-react';
import React, { useState } from 'react';
import {
  copyReferralCode,
  generateReferralCode,
  REFERRAL_REWARDS,
  shareReferralCode,
} from '../../lib/referralUtils';
interface ReferralProgramSectionProps {
  profileName: string;
  referralCodeStored?: string;
  totalReferrals?: number;
  referralCreditsEarned?: number;
  className?: string;
}

export const ReferralProgramSection: React.FC<ReferralProgramSectionProps> = ({
  profileName,
  referralCodeStored,
  totalReferrals,
  referralCreditsEarned,
  className,
}) => {
  const [showCopied, setShowCopied] = useState(false);
  const referralCode = referralCodeStored || generateReferralCode(profileName || 'Kabayan');

  const handleCopy = async () => {
    const ok = await copyReferralCode(referralCode);
    if (!ok) return;
    setShowCopied(true);
    setTimeout(() => setShowCopied(false), 2000);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      data-presence="value"
      className={`bg-g10 border border-g50 rounded-card p-5 shadow-premium font-body text-i0 ${className ?? ''}`}
    >
      <div className="flex items-center gap-2 mb-3">
        <Gift className="w-5 h-5 text-g50" />
        <h3 className="font-brand font-bold text-lg text-i0">I-refer ang HireHero</h3>
      </div>

      <p className="text-base font-body text-i1 mb-4">
        Kumita ng{' '}
        <span className="font-brand font-bold text-g60">₱{REFERRAL_REWARDS.SIGNUP_BONUS}</span>
        {' '}per signup +{' '}
        <span className="font-brand font-bold text-g60">₱{REFERRAL_REWARDS.FIRST_ACTION_BONUS}</span>{' '}
        kapag gumamit sila ng app pagkatapos mag-sign up.
      </p>

      <div className="relative mb-3">
        <input
          type="text"
          value={referralCode}
          readOnly
          className="w-full px-4 py-3.5 bg-wh border border-g50 rounded-xl font-body font-bold tracking-[0.14em] text-center text-lg text-i0 focus:outline-none focus:ring-2 focus:ring-g50"
        />
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="absolute right-2 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center bg-g50 hover:bg-g60 text-wh rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-d60 focus-visible:ring-offset-2"
          aria-label="Kopyahin ang referral code"
        >
          <Copy className="w-4 h-4" />
        </button>
        <AnimatePresence>
          {showCopied ? (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute -top-10 left-1/2 -translate-x-1/2 bg-pos text-wh px-3 py-1 rounded-full text-xs font-semibold shadow-lg"
            >
              ✓ Nakopya!
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-3">
        <button
          type="button"
          onClick={() => shareReferralCode(referralCode, 'viber')}
          className="flex flex-col items-center gap-1 py-3 bg-d60 hover:bg-d70 text-wh rounded-xl transition-colors shadow-sm"
        >
          <Share2 className="w-5 h-5" />
          <span className="text-sm font-semibold">Viber</span>
        </button>
        <button
          type="button"
          onClick={() => shareReferralCode(referralCode, 'facebook')}
          className="flex flex-col items-center gap-1 py-3 bg-d60 hover:bg-d70 text-wh rounded-xl transition-colors shadow-sm"
        >
          <Share2 className="w-5 h-5" />
          <span className="text-sm font-semibold">Facebook</span>
        </button>
        <button
          type="button"
          onClick={() => shareReferralCode(referralCode, 'whatsapp')}
          className="flex flex-col items-center gap-1 py-3 bg-d60 hover:bg-d70 text-wh rounded-xl transition-colors shadow-sm"
        >
          <Share2 className="w-5 h-5" />
          <span className="text-sm font-semibold">WhatsApp</span>
        </button>
      </div>

      {(totalReferrals !== undefined && totalReferrals > 0) ||
      (referralCreditsEarned !== undefined && referralCreditsEarned > 0) ? (
        <div className="pt-3 border-t border-g30 space-y-1 text-base">
          {totalReferrals !== undefined && totalReferrals > 0 ? (
            <div className="flex items-center justify-between">
              <span className="text-i2">Total na-refer:</span>
              <span className="font-bold text-g60">{totalReferrals} tao</span>
            </div>
          ) : null}
          {referralCreditsEarned !== undefined ? (
            <div className="flex items-center justify-between">
              <span className="text-i2">Kumita mula sa referral:</span>
              <span className="font-bold text-g60">₱{referralCreditsEarned}</span>
            </div>
          ) : null}
        </div>
      ) : null}
    </motion.section>
  );
};
