import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import {
  connectFirestoreEmulator,
  doc,
  getDocFromServer,
  initializeFirestore,
  setLogLevel,
} from 'firebase/firestore';
import { connectStorageEmulator, getStorage } from 'firebase/storage';

import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export { app };

// Initialize Firestore with long polling to bypass potential WebSocket issues in the environment.
// Persistence is disabled to prevent locking issues in iframe/sandboxed browsers.
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

export const auth = getAuth(app);
export const storage = getStorage(app);

function isEmulatorPortReachable(host: string, port: number, timeoutMs: number): Promise<boolean> {
  return new Promise((resolve) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      ctrl.abort();
      resolve(false);
    }, timeoutMs);
    fetch(`http://${host}:${port}/`, { method: 'GET', signal: ctrl.signal })
      .then(() => {
        clearTimeout(timer);
        resolve(true);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(false);
      });
  });
}

async function connectEmulatorsWhenReachable(): Promise<void> {
  if (!(import.meta.env.DEV && import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true')) {
    return;
  }

  const firestoreUp = await isEmulatorPortReachable('127.0.0.1', 8288, 1500);
  if (!firestoreUp) {
    console.warn(
      '⚠️ VITE_USE_FIREBASE_EMULATOR is true, pero hindi abot ang Firestore emulator sa 127.0.0.1:8288. Gagamitin ang production Firebase. I-start ang emulator o i-set ang VITE_USE_FIREBASE_EMULATOR=false.',
    );
    return;
  }

  try {
    connectFirestoreEmulator(db, 'localhost', 8288);
    connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
    connectStorageEmulator(storage, 'localhost', 9199);
    console.log('🔧 Using Firebase Emulators (Firestore:8288, Auth:9099, Storage:9199)');
  } catch (error) {
    console.warn('⚠️ Error connecting to emulators (may already be connected):', error);
  }
}

/**
 * Resolves after emulator auto-connect attempt (prod path resolves immediately).
 * `main.tsx` awaits this before importing `App` so Firestore is never used before `connectFirestoreEmulator`.
 */
export const firebaseBootstrap: Promise<void> = connectEmulatorsWhenReachable().then(() => {
  if (import.meta.env.VITE_FIRESTORE_DEBUG === 'true') {
    void testConnection();
  }
});

if (import.meta.env.VITE_FIRESTORE_DEBUG === 'true') {
  setLogLevel('debug');
}

/**
 * Validates connection to Firestore (diagnostics only).
 */
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log('Firestore connection verified.');
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error(
        'Firestore Error: The client is offline. Please check your Firebase configuration or project region.',
      );
    } else {
      console.warn('Firestore connection check failed (expected if rules deny):', error);
    }
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}
