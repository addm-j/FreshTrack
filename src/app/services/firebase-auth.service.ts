import { Injectable, signal } from '@angular/core';
import type { User } from 'firebase/auth';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  arrayRemove,
  arrayUnion,
  doc,
  getDoc,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

import { auth, db } from '../firebase.client';

@Injectable({
  providedIn: 'root',
})
export class FirebaseAuthService {
  readonly currentUser = signal<User | null>(null);
  readonly householdId = signal<string>('');
  readonly membersCount = signal<number>(1);

  private authInitialized: Promise<User | null>;

  constructor() {
    this.authInitialized = new Promise((resolve) => {
      let isFirstEmission = true;
      onAuthStateChanged(auth, async (user) => {
        this.currentUser.set(user);

        if (user) {
          try {
            await this.loadOrCreateHousehold(user);
          } catch (error) {
            console.error('Chyba při načítání domácnosti:', error);
          }
        } else {
          this.householdId.set('');
          this.membersCount.set(1);
        }

        if (isFirstEmission) {
          isFirstEmission = false;
          resolve(user);
        }
      });
    });
  }

  waitForAuthInit(): Promise<User | null> {
    return this.authInitialized;
  }

  private generateCode(length = 6): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  private async createHouseholdDoc(uid: string): Promise<string> {
    const code = this.generateCode(6);
    await setDoc(doc(db, 'households', code), {
      code,
      createdBy: uid,
      createdAt: Timestamp.now(),
      members: [uid],
    });
    return code;
  }

  private async loadOrCreateHousehold(user: User): Promise<void> {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);

    let code = userSnap.data()?.['householdId']
      ? String(userSnap.data()?.['householdId']).trim().toUpperCase()
      : '';

    if (code) {
      const householdRef = doc(db, 'households', code);
      const householdSnap = await getDoc(householdRef);
      if (householdSnap.exists()) {
        const members = householdSnap.data()['members'];
        this.membersCount.set(Array.isArray(members) ? members.length : 1);
      } else {
        await setDoc(householdRef, {
          code,
          createdBy: user.uid,
          createdAt: Timestamp.now(),
          members: [user.uid],
        });
        this.membersCount.set(1);
      }
    } else {
      code = await this.createHouseholdDoc(user.uid);
      await setDoc(
        userRef,
        {
          uid: user.uid,
          email: user.email || '',
          isAnonymous: user.isAnonymous,
          householdId: code,
          updatedAt: Timestamp.now(),
        },
        { merge: true }
      );
      this.membersCount.set(1);
    }

    this.householdId.set(code);
  }

  async joinHousehold(rawCode: string): Promise<void> {
    const user = auth.currentUser;
    const code = rawCode.trim().toUpperCase();
    if (!user) return;
    if (!code) throw new Error('Zadejte prosím kód domácnosti.');
    if (code === this.householdId()) {
      throw new Error('K této domácnosti jste již připojeni.');
    }

    const targetRef = doc(db, 'households', code);
    const targetSnap = await getDoc(targetRef);
    if (!targetSnap.exists()) {
      throw new Error('Domácnost s tímto kódem neexistuje. Zkontrolujte kód.');
    }

    const previousCode = this.householdId();
    if (previousCode) {
      await updateDoc(doc(db, 'households', previousCode), {
        members: arrayRemove(user.uid),
      }).catch(() => {});
    }

    await updateDoc(targetRef, { members: arrayUnion(user.uid) });
    await setDoc(
      doc(db, 'users', user.uid),
      { householdId: code, updatedAt: Timestamp.now() },
      { merge: true }
    );

    const members = targetSnap.data()['members'];
    this.membersCount.set(Array.isArray(members) ? members.length + 1 : 1);
    this.householdId.set(code);
  }

  async createNewHousehold(): Promise<void> {
    const user = auth.currentUser;
    if (!user) return;

    const previousCode = this.householdId();
    if (previousCode) {
      await updateDoc(doc(db, 'households', previousCode), {
        members: arrayRemove(user.uid),
      }).catch(() => {});
    }

    const newCode = await this.createHouseholdDoc(user.uid);
    await setDoc(
      doc(db, 'users', user.uid),
      { householdId: newCode, updatedAt: Timestamp.now() },
      { merge: true }
    );

    this.membersCount.set(1);
    this.householdId.set(newCode);
  }

  private withTimeout<T>(promise: Promise<T>, timeoutMs = 10000): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject({ code: 'auth/timeout' });
      }, timeoutMs);

      promise
        .then((result) => {
          clearTimeout(timer);
          resolve(result);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  }

  async login(email: string, password: string): Promise<User> {
    const credential = await this.withTimeout(
      signInWithEmailAndPassword(auth, email.trim(), password)
    );
    return credential.user;
  }

  async register(email: string, password: string): Promise<User> {
    const credential = await this.withTimeout(
      createUserWithEmailAndPassword(auth, email.trim(), password)
    );
    return credential.user;
  }

  async loginAsGuest(): Promise<User> {
    const credential = await this.withTimeout(signInAnonymously(auth));
    return credential.user;
  }

  async logout(): Promise<void> {
    await signOut(auth);
  }

  mapAuthError(error: unknown): string {
    console.error('Firebase auth chyba:', error);
    const code = (error as { code?: string })?.code ?? '';
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/user-not-found':
      case 'auth/wrong-password':
        return 'Nesprávný e-mail nebo heslo.';
      case 'auth/too-many-requests':
        return 'Příliš mnoho neúspěšných pokusů. Zkuste to prosím za chvíli.';
      case 'auth/timeout':
        return 'Přihlášení trvalo příliš dlouho (10 s). Zkontrolujte připojení k internetu.';
      case 'auth/email-already-in-use':
        return 'Účet s tímto e-mailem již existuje.';
      case 'auth/weak-password':
        return 'Heslo je příliš slabé (zadejte alespoň 6 znaků).';
      case 'auth/invalid-email':
        return 'Neplatný formát e-mailové adresy.';
      case 'auth/network-request-failed':
        return 'Chyba připojení k internetu. Zkontrolujte síť.';
      case 'auth/operation-not-allowed':
      case 'auth/admin-restricted-operation':
        return 'Tento způsob přihlášení není ve Firebase Console povolen.';
      default:
        return 'Přihlášení se nezdařilo. Zkuste to prosím znovu.';
    }
  }
}