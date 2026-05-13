/**
 * Firestore utility functions
 * Helpers for working with Firestore to avoid common errors
 */

/**
 * Remove undefined values from an object before sending to Firestore
 * Firestore throws an error if you try to set a field to undefined
 * 
 * @param obj - Object that may contain undefined values
 * @returns New object with undefined values removed
 */
export function cleanFirestoreData<T extends Record<string, any>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, value]) => value !== undefined)
  ) as Partial<T>;
}

/**
 * Deep clean an object, removing undefined values at all levels
 * Useful for nested objects
 */
export function deepCleanFirestoreData<T extends Record<string, any>>(obj: T): Partial<T> {
  const cleaned: Record<string, any> = {};
  
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) {
      continue;
    }
    
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      // Recursively clean nested objects
      cleaned[key] = deepCleanFirestoreData(value);
    } else {
      cleaned[key] = value;
    }
  }
  
  return cleaned as Partial<T>;
}
