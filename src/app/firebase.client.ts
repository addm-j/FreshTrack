import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

import { environment } from '../environments/environment';

export const firebaseApp = getApps().length
  ? getApp()
  : initializeApp(environment.firebase);

export const db = getFirestore(firebaseApp);
export const auth = getAuth(firebaseApp);