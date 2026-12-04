import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import {
  disableNetwork,
  doc,
  enableNetwork,
  Firestore,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

function hasValidFirebaseConfig(): boolean {
  return Boolean(
    firebaseConfig?.apiKey &&
      firebaseConfig?.projectId &&
      firebaseConfig.projectId !== 'remixed-project-id' &&
      firebaseConfig?.appId &&
      firebaseConfig?.firestoreDatabaseId
  );
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function initFirestoreClient(): Firestore {
  try {
    // Auto-detect long-polling only when proxies block WebChannel streams,
    // avoiding forced 20s long-poll hangs that trip Firestore's 10s offline timer.
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = initFirestoreClient();
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function ensureFirestoreNetwork(): Promise<void> {
  try {
    await enableNetwork(db);
  } catch {
    // Ignore if network cannot be enabled while offline
  }
}

export async function signInWithGooglePopup() {
  await ensureFirestoreNetwork();
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return signOut(auth);
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (!hasValidFirebaseConfig()) {
    console.error('Please check your Firebase configuration.');
    return false;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    await disableNetwork(db).catch(() => {});
    return false;
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timedOutSymbol = Symbol('firestore_timeout');

  try {
    await ensureFirestoreNetwork();
    const result = await Promise.race([
      getDocFromServer(doc(db, 'test', 'connection')).then(() => 'ok' as const),
      new Promise<typeof timedOutSymbol>((resolve) => {
        timeoutId = setTimeout(() => resolve(timedOutSymbol), 5000);
      }),
    ]);

    if (result === timedOutSymbol) {
      await disableNetwork(db).catch(() => {});
      return false;
    }

    // In unauthenticated sandbox mode, pause idle background sockets after verifying reachability
    // so long-lived tabs on unstable networks cannot trip the 10s offline banner.
    if (!auth.currentUser) {
      await disableNetwork(db).catch(() => {});
    }
    return true;
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    const isOffline =
      msg.includes('the client is offline') ||
      msg.includes('Could not reach Cloud Firestore backend');
    if (!isOffline) {
      // Server responded (e.g. permission-denied), confirming live connectivity.
      if (!auth.currentUser) {
        await disableNetwork(db).catch(() => {});
      }
      return true;
    }
    await disableNetwork(db).catch(() => {});
    return false;
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

if (typeof window !== 'undefined') {
  void testFirestoreConnection();
  window.addEventListener('online', () => {
    if (auth.currentUser) {
      void testFirestoreConnection();
    }
  });
}
