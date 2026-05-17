import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { COLLECTIONS } from '../../constants/firestore';
import { db } from '../firebase';

const MAX_TOKENS = 25;

/** Register or refresh the current device FCM token (web) for downstream Cloud Functions pushes. */
export async function mergeWebPushTokenForUser(uid: string, token: string): Promise<void> {
  const trimmed = token.trim();
  if (!trimmed) return;

  const ref = doc(db, COLLECTIONS.PUSH_TOKENS, uid);
  await runTransaction(db, async (txn) => {
    const snap = await txn.get(ref);
    const prev = snap.exists() ? ((snap.data().tokens as string[] | undefined) ?? []) : [];
    const merged = [trimmed, ...prev.filter((t) => t !== trimmed)].slice(0, MAX_TOKENS);
    txn.set(
      ref,
      {
        tokens: merged,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  });
}
