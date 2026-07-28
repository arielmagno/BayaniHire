/**
 * Lazy client-side OCR for identity ID soft-checks (tesseract.js).
 * Failures return empty text — caller treats as inconclusive, not a hard error.
 */

import { compareProfileNameToIdText, type IdNameMatchResult } from './idNameMatch';

export type IdOcrScanResult = {
  text: string;
  match: IdNameMatchResult;
};

let workerPromise: Promise<import('tesseract.js').Worker> | null = null;

async function getWorker(): Promise<import('tesseract.js').Worker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('eng');
      return worker;
    })();
  }
  return workerPromise;
}

/** Recognize text from an ID image File; returns raw OCR + name match vs profile. */
export async function scanIdForProfileName(
  file: File,
  profileName: string,
): Promise<IdOcrScanResult> {
  try {
    const worker = await getWorker();
    const { data } = await worker.recognize(file);
    const text = (data.text ?? '').trim();
    return {
      text,
      match: compareProfileNameToIdText(profileName, text),
    };
  } catch (error) {
    console.warn('ID OCR failed (non-blocking):', error);
    return {
      text: '',
      match: compareProfileNameToIdText(profileName, ''),
    };
  }
}

/** Optional teardown — safe to ignore in SPA lifetime. */
export async function terminateIdOcrWorker(): Promise<void> {
  if (!workerPromise) return;
  try {
    const worker = await workerPromise;
    await worker.terminate();
  } catch {
    // ignore
  } finally {
    workerPromise = null;
  }
}
