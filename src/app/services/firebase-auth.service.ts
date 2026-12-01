import { Injectable, signal } from '@angular/core';
import type { User } from 'firebase/auth';
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  linkWithCredential,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import type { Unsubscribe } from 'firebase/firestore';
import {
  Timestamp,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

import { auth, db } from '../firebase.client';

export interface CreatedHousehold {
  code: string;
  createdAt: Date;
  membersCount: number;
}

@Injectable({
  providedIn: 'root',
})
export class FirebaseAuthService {
  readonly currentUser = signal<User | null>(null);
  readonly isAnonymous = signal<boolean>(false);
  readonly userEmail = signal<string>('');
  readonly householdId = signal<string>('');
  readonly membersCount = signal<number>(1);
  readonly createdHouseholds = signal<CreatedHousehold[]>([]);

  private authInitialized: Promise<User | null>;
  private unsubscribeCreatedHouseholds?: Unsubscribe;
  private registrationPromise: Promise<void> | null = null;

  constructor() {
    this.authInitialized = new Promise((resolve) => {
      let isFirstEmission = true;
      onAuthStateChanged(auth, async (user) => {
        this.currentUser.set(user);
        this.isAnonymous.set(!!user?.isAnonymous);
        this.userEmail.set(user?.email || '');
        this.unsubscribeCreatedHouseholds?.();

        if (this.registrationPromise) {
          await this.registrationPromise;
        } else if (user) {
          try {
            await this.loadOrCreateHousehold(user);
            this.listenToCreatedHouseholds(user.uid);
          } catch (error) {
            console.error('Chyba při načítání domácnosti:', error);
          }
        } else {
          this.householdId.set('');
          this.membersCount.set(1);
          this.createdHouseholds.set([]);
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

  private listenToCreatedHouseholds(uid: string): void {
    const q = query(
      collection(db, 'households'),
      where('createdBy', '==', uid)
    );

    this.unsubscribeCreatedHouseholds = onSnapshot(q, (snapshot) => {
      const list: CreatedHousehold[] = snapshot.docs
        .map((d) => {
          const raw = d.data();
          const createdAt =
            raw['createdAt'] instanceof Timestamp
              ? raw['createdAt'].toDate()
              : new Date();
          const members = raw['members'];
          return {
            code: String(raw['code'] || d.id),
            createdAt,
            membersCount: Array.isArray(members) ? members.length : 1,
          };
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      this.createdHouseholds.set(list);
    });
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
    if (previousCode && previousCode !== code) {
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

    const currentMembers: string[] = Array.isArray(targetSnap.data()['members'])
      ? targetSnap.data()['members']
      : [];
    const nextCount = currentMembers.includes(user.uid)
      ? currentMembers.length
      : currentMembers.length + 1;

    this.membersCount.set(nextCount);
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

  async deleteHousehold(code: string): Promise<void> {
    const user = auth.currentUser;
    if (!user || !code) return;

    const householdRef = doc(db, 'households', code);
    const snap = await getDoc(householdRef);
    if (!snap.exists()) return;

    if (snap.data()['createdBy'] !== user.uid) {
      throw new Error('Smazat můžete pouze domácnost, kterou jste sami vytvořili.');
    }

    const wasActive = this.householdId() === code;

    for (const sub of ['fridge', 'shoppingList']) {
      const subSnap = await getDocs(
        collection(db, `households/${code}/${sub}`)
      );
      await Promise.all(subSnap.docs.map((d) => deleteDoc(d.ref)));
    }

    await deleteDoc(householdRef);

    if (wasActive) {
      const remaining = this.createdHouseholds().filter((h) => h.code !== code);
      if (remaining.length > 0) {
        await this.joinHousehold(remaining[0].code);
      } else {
        const newCode = await this.createHouseholdDoc(user.uid);
        await setDoc(
          doc(db, 'users', user.uid),
          { householdId: newCode, updatedAt: Timestamp.now() },
          { merge: true }
        );
        this.membersCount.set(1);
        this.householdId.set(newCode);
      }
    }
  }

  async upgradeGuestAccount(email: string, password: string): Promise<User> {
    const user = auth.currentUser;
    if (!user || !user.isAnonymous) {
      throw new Error('Tento účet je již registrovaný.');
    }

    const trimmedEmail = email.trim();
    const credential = EmailAuthProvider.credential(trimmedEmail, password);
    const result = await this.withTimeout(linkWithCredential(user, credential));

    await setDoc(
      doc(db, 'users', result.user.uid),
      {
        email: trimmedEmail,
        isAnonymous: false,
        updatedAt: Timestamp.now(),
      },
      { merge: true }
    );

    this.currentUser.set(result.user);
    this.isAnonymous.set(false);
    this.userEmail.set(result.user.email || trimmedEmail);

    return result.user;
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

  async register(
    email: string,
    password: string,
    rawHouseholdCode = ''
  ): Promise<User> {
    const cleanCode = rawHouseholdCode.trim().toUpperCase();
    let resolveRegistration!: () => void;
    this.registrationPromise = new Promise<void>((resolve) => {
      resolveRegistration = resolve;
    });

    try {
      const credential = await this.withTimeout(
        createUserWithEmailAndPassword(auth, email.trim(), password)
      );
      const user = credential.user;

      if (cleanCode) {
        const targetRef = doc(db, 'households', cleanCode);
        const targetSnap = await getDoc(targetRef);

        if (!targetSnap.exists()) {
          await deleteUser(user).catch(() => {});
          throw new Error(
            'Domácnost s tímto kódem neexistuje. Zkontrolujte kód nebo pole nechte prázdné.'
          );
        }

        await updateDoc(targetRef, { members: arrayUnion(user.uid) });
        await setDoc(
          doc(db, 'users', user.uid),
          {
            uid: user.uid,
            email: user.email || email.trim(),
            isAnonymous: false,
            householdId: cleanCode,
            updatedAt: Timestamp.now(),
          },
          { merge: true }
        );

        const currentMembers: string[] = Array.isArray(
          targetSnap.data()['members']
        )
          ? targetSnap.data()['members']
          : [];
        const nextCount = currentMembers.includes(user.uid)
          ? currentMembers.length
          : currentMembers.length + 1;

        this.membersCount.set(nextCount);
        this.householdId.set(cleanCode);
      } else {
        await this.loadOrCreateHousehold(user);
      }

      this.listenToCreatedHouseholds(user.uid);
      return user;
    } finally {
      this.registrationPromise = null;
      resolveRegistration();
    }
  }

  async loginAsGuest(): Promise<User> {
    const credential = await this.withTimeout(signInAnonymously(auth));
    return credential.user;
  }

  async logout(): Promise<void> {
    this.unsubscribeCreatedHouseholds?.();
    await signOut(auth);
  }

  mapAuthError(error: unknown): string {
    console.error('Firebase auth chyba:', error);
    if (error instanceof Error && !('code' in error) && error.message) {
      return error.message;
    }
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
      case 'auth/credential-already-in-use':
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
        return 'Operace se nezdařila. Zkuste to prosím znovu.';
    }
  }
}