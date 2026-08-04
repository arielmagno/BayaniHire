/**
 * Phone / SMS OTP authentication (P1-1) — phone-first signup for the target user.
 *
 * Uses Firebase Phone Auth. Requires (one-time, in the Firebase console):
 *   - Authentication → Sign-in method → Phone: ENABLED
 *   - Authorized domains includes your hosting domain (bayanihire.web.app + localhost)
 * See PRODUCTION_SETUP.md.
 *
 * Success is picked up by the global onAuthStateChanged listener in AuthContext,
 * which creates/loads the profile — no extra callback wiring needed.
 */
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from 'firebase/auth';
import { auth } from './firebase';

/** Normalize a PH mobile number to E.164 (+639XXXXXXXXX), or null if invalid. */
export function toE164PH(phone: string): string | null {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  if (/^09\d{9}$/.test(cleaned)) return `+63${cleaned.slice(1)}`;
  if (/^639\d{9}$/.test(cleaned)) return `+${cleaned}`;
  if (/^\+639\d{9}$/.test(cleaned)) return cleaned;
  return null;
}

let verifier: RecaptchaVerifier | null = null;

/** Lazily create (and reuse) an invisible reCAPTCHA verifier bound to a container. */
function getRecaptchaVerifier(containerId: string): RecaptchaVerifier {
  if (verifier) return verifier;
  verifier = new RecaptchaVerifier(auth, containerId, { size: 'invisible' });
  return verifier;
}

/** Reset the verifier (call when the auth UI closes or after a failed attempt). */
export function clearRecaptcha(): void {
  try {
    verifier?.clear();
  } catch {
    // ignore
  }
  verifier = null;
}

/**
 * Send an OTP to a PH mobile number. Returns a ConfirmationResult whose
 * `.confirm(code)` completes sign-in. Throws on an invalid number.
 */
export async function startPhoneSignIn(
  phone: string,
  recaptchaContainerId: string,
): Promise<ConfirmationResult> {
  const e164 = toE164PH(phone);
  if (!e164) {
    throw new Error('Enter a valid Philippine mobile number (e.g. 0917 123 4567).');
  }
  const rv = getRecaptchaVerifier(recaptchaContainerId);
  try {
    return await signInWithPhoneNumber(auth, e164, rv);
  } catch (err) {
    // A failed send can leave the widget in a bad state — reset for the retry.
    clearRecaptcha();
    throw err;
  }
}
