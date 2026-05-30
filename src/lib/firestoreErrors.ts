import { FirebaseError } from 'firebase/app';

function readStringProp(obj: object, keys: readonly string[]): string {
  const rec = obj as Record<string, unknown>;
  for (const k of keys) {
    const v = rec[k];
    if (typeof v === 'string' && v.length > 0) return v;
  }
  return '';
}

/** Works even when duplicate Firebase bundles break `instanceof FirebaseError`. */
export function getFirestoreErrorCode(error: unknown): string {
  if (error instanceof FirebaseError) return error.code;
  if (error && typeof error === 'object') {
    return readStringProp(error, ['code', 'errorCode']);
  }
  return '';
}

export function getFirestoreErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (error && typeof error === 'object') {
    const m = readStringProp(error, ['message', 'errorMessage']);
    if (m) return m;
  }
  return String(error ?? '');
}

export function isFirestoreIndexError(error: unknown): boolean {
  const code = getFirestoreErrorCode(error);
  if (
    code === 'failed-precondition' ||
    code === 'unimplemented' ||
    code.includes('failed-precondition') ||
    code.includes('FAILED_PRECONDITION')
  ) {
    return true;
  }
  const msg = getFirestoreErrorMessage(error);
  if (/requires an index|failed-precondition|index.*not.*found|create_composite/i.test(msg)) {
    return true;
  }
  if (error && typeof error === 'object' && 'customData' in error) {
    const nested = (error as { customData?: { message?: string } }).customData?.message;
    if (typeof nested === 'string' && /requires an index|failed-precondition/i.test(nested)) {
      return true;
    }
  }
  return false;
}
