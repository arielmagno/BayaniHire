import { doc, getDoc } from 'firebase/firestore';
import { COLLECTIONS } from '../constants/firestore';
import { FALLBACK_SKILL_TAGS } from '../constants/skillTagsFallback';
import { db } from './firebase';

export { FALLBACK_SKILL_TAGS };

export async function fetchSkillTagsFromFirestore(): Promise<string[]> {
  try {
    const ref = doc(db, COLLECTIONS.APP_METADATA, 'skillTags');
    const snap = await getDoc(ref);
    if (!snap.exists()) return [...FALLBACK_SKILL_TAGS];
    const raw = snap.data().tags;
    if (!Array.isArray(raw)) return [...FALLBACK_SKILL_TAGS];
    const tags = raw
      .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      .map((t) => t.trim());
    return tags.length > 0 ? tags : [...FALLBACK_SKILL_TAGS];
  } catch {
    return [...FALLBACK_SKILL_TAGS];
  }
}
