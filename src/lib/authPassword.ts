/**
 * Firebase password change / add (link email credential for Google-only users).
 */

import {
  EmailAuthProvider,
  linkWithCredential,
  reauthenticateWithCredential,
  updatePassword,
  type User,
} from 'firebase/auth';

export function userHasPasswordProvider(user: User | null | undefined): boolean {
  return Boolean(user?.providerData.some((p) => p.providerId === 'password'));
}

export function userHasGoogleProvider(user: User | null | undefined): boolean {
  return Boolean(user?.providerData.some((p) => p.providerId === 'google.com'));
}

export async function changeAccountPassword(args: {
  user: User;
  currentPassword: string;
  newPassword: string;
}): Promise<void> {
  const email = args.user.email;
  if (!email) {
    throw new Error('NO_EMAIL');
  }
  if (args.newPassword.length < 8) {
    throw new Error('WEAK_PASSWORD');
  }
  const cred = EmailAuthProvider.credential(email, args.currentPassword);
  await reauthenticateWithCredential(args.user, cred);
  await updatePassword(args.user, args.newPassword);
}

/**
 * Add a password to a Google (or other) account so email/password sign-in also works.
 */
export async function addPasswordToAccount(args: {
  user: User;
  newPassword: string;
}): Promise<void> {
  const email = args.user.email;
  if (!email) {
    throw new Error('NO_EMAIL');
  }
  if (args.newPassword.length < 8) {
    throw new Error('WEAK_PASSWORD');
  }
  if (userHasPasswordProvider(args.user)) {
    throw new Error('ALREADY_HAS_PASSWORD');
  }
  const cred = EmailAuthProvider.credential(email, args.newPassword);
  await linkWithCredential(args.user, cred);
}

export function mapPasswordError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: string }).code)
      : String(err);

  if (code.includes('wrong-password') || code.includes('invalid-credential')) {
    return 'Current password is incorrect.';
  }
  if (code.includes('requires-recent-login')) {
    return 'For security, sign out and sign in again, then retry.';
  }
  if (code.includes('WEAK_PASSWORD') || code.includes('weak-password')) {
    return 'Use at least 8 characters.';
  }
  if (code.includes('credential-already-in-use') || code.includes('email-already-in-use')) {
    return 'That email already has a password on another account.';
  }
  if (code.includes('NO_EMAIL')) {
    return 'Add an email to your account first.';
  }
  if (code.includes('ALREADY_HAS_PASSWORD')) {
    return 'This account already has a password.';
  }
  return 'Could not update password. Try again.';
}
