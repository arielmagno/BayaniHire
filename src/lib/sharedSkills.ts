import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';

const COL = 'sharedSkills';

export async function publishSharedSkillLabel(label: string, userId: string): Promise<void> {
  const t = label.trim();
  if (t.length < 2 || t.length > 100) return;
  await addDoc(collection(db, COL), {
    label: t,
    normalized: t.toLowerCase(),
    createdBy: userId,
    createdAt: serverTimestamp(),
  });
}
