import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

import { environment } from '../environments/environment';

const app = !getApps().length ? initializeApp(environment.firebase) : getApp();

export const db = getFirestore(app);
export const auth = getAuth(app);