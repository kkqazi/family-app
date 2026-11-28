import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, connectFirestoreEmulator } from 'firebase/firestore';
import { firebaseConfig } from './config.js';

const EMU = import.meta.env.VITE_EMULATORS === '1';
const config = EMU
  ? { apiKey: 'demo-key', authDomain: 'demo-family.firebaseapp.com', projectId: 'demo-family', storageBucket: 'demo-family.appspot.com', appId: 'demo' }
  : firebaseConfig;

export const app = initializeApp(config);
export const auth = getAuth(app);
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});
export const FAMILY = 'main';
export const isEmulator = EMU;

if (EMU) {
  const host = location.hostname;
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, host, 8080);
}
