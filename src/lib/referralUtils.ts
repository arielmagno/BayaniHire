/**
 * Referral System Utilities (Phase 2.4 - Revamp 2026)
 *
 * Human-readable referral codes: HERO-[NAME][NN]
 * Example: HERO-ROLLY47, HERO-MARIA23
 */

/**
 * Generate a human-readable referral code from user's name
 * Format: HERO-[NAME][NN] where NAME is cleaned and NN is random 2-digit number
 */
export function generateReferralCode(name: string): string {
  // Clean name: remove non-alphabetic characters, convert to uppercase
  const cleanedName = name
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 10); // Max 10 characters

  // Generate random 2-digit number (10-99)
  const randomNum = Math.floor(Math.random() * 90) + 10;

  return `HERO-${cleanedName}${randomNum}`;
}

/**
 * Validate referral code format.
 * Accepts both the current HERO- prefix and the legacy BAYANI- prefix so
 * codes issued before the rebrand keep working.
 */
export function isValidReferralCode(code: string): boolean {
  const pattern = /^(HERO|BAYANI)-[A-Z]{1,10}\d{2}$/;
  return pattern.test(code);
}

/**
 * Share referral code via different platforms
 */
export function shareReferralCode(
  code: string,
  platform: 'viber' | 'facebook' | 'whatsapp' | 'sms',
): void {
  const message = `Samahan mo ako sa HireHero! Use my referral code ${code} at makakuha ng ₱20 free credits. Download: https://bayanihire.ph/app`;
  const encodedMessage = encodeURIComponent(message);

  let url: string;

  switch (platform) {
    case 'viber':
      // Viber deep link (Android/iOS)
      url = `viber://forward?text=${encodedMessage}`;
      break;

    case 'facebook':
      // Facebook Messenger share
      url = `https://www.facebook.com/sharer/sharer.php?u=https://bayanihire.ph&quote=${encodedMessage}`;
      break;

    case 'whatsapp':
      // WhatsApp share
      url = `https://wa.me/?text=${encodedMessage}`;
      break;

    case 'sms':
      // SMS (native mobile)
      url = `sms:?body=${encodedMessage}`;
      break;
  }

  // Open share dialog
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

/**
 * Copy referral code to clipboard
 */
export async function copyReferralCode(code: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(code);
      return true;
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = code;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();

      try {
        document.execCommand('copy');
        textArea.remove();
        return true;
      } catch (err) {
        textArea.remove();
        return false;
      }
    }
  } catch (error) {
    console.error('Failed to copy referral code:', error);
    return false;
  }
}

/**
 * Calculate referral rewards
 */
export const REFERRAL_REWARDS = {
  SIGNUP_BONUS: 10, // ₱10 when referred user signs up
  FIRST_ACTION_BONUS: 10, // ₱10 when referred user makes first booking/unlock
  TOTAL_PER_REFERRAL: 20, // Total ₱20 per successful referral
  NEW_USER_BONUS: 20, // ₱20 bonus for the new user who signs up with referral code
} as const;

/**
 * Get referral link for sharing
 */
export function getReferralLink(code: string): string {
  return `https://bayanihire.ph/signup?ref=${code}`;
}
