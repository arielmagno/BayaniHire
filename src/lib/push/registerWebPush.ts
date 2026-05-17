import { app } from '../firebase';
import { mergeWebPushTokenForUser } from './registerWebPushToken';

/**
 * Registers FCM web push for the signed-in user when VAPID + browser support exist.
 * Safe to call on every login; failures are silent (non-blocking).
 */
export async function tryRegisterWebPushForUser(uid: string): Promise<void> {
  if (typeof window === 'undefined' || !uid) return;

  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
  if (typeof vapidKey !== 'string' || vapidKey.length < 20) {
    return;
  }

  try {
    const { isSupported, getMessaging, getToken } = await import('firebase/messaging');
    if (!(await isSupported())) return;

    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/',
    });
    await registration.update();

    const messaging = getMessaging(app);
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    if (token) {
      await mergeWebPushTokenForUser(uid, token);
    }
  } catch (e) {
    console.warn('[push] registration skipped:', e);
  }
}
