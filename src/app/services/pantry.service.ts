import { Injectable, signal } from '@angular/core';
import {
  collection,
  addDoc,
  doc,
  setDoc,
  onSnapshot,
  query,
  orderBy,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase.config';

export interface PantryItem {
  id?: string;
  ean?: string;
  name: string;
  quantity: number;
  expirationDate: Date;
  location: 'fridge' | 'freezer' | 'pantry';
}

@Injectable({
  providedIn: 'root',
})
export class PantryService {
  // Reaktivní stav pro komponenty
  items = signal<PantryItem[]>([]);

  // 1. Čtení kolekce v reálném čase
  listenToPantry(userId: string) {
    const pantryRef = collection(db, `users/${userId}/pantry`);
    const q = query(pantryRef, orderBy('expirationDate', 'asc'));

    return onSnapshot(q, (snapshot) => {
      const data: PantryItem[] = snapshot.docs.map((docSnap) => {
        const raw = docSnap.data();
        return {
          id: docSnap.id,
          ean: raw['ean'],
          name: raw['name'],
          quantity: raw['quantity'],
          location: raw['location'],
          expirationDate: (raw['expirationDate'] as Timestamp).toDate(),
        };
      });
      this.items.set(data);
    });
  }

  // 2. Zápis do osobní spíže (automaticky vytvoří kolekci, pokud neexistuje)
  async addPantryItem(userId: string, item: Omit<PantryItem, 'id'>) {
    const pantryRef = collection(db, `users/${userId}/pantry`);
    await addDoc(pantryRef, {
      ...item,
      expirationDate: Timestamp.fromDate(item.expirationDate),
      addedAt: Timestamp.now(),
    });
  }

  // 3. Uložení / aktualizace produktu v katalogu podle EAN kódu
  async saveProductToCatalog(ean: string, name: string, brand: string) {
    const productRef = doc(db, 'products', ean);
    await setDoc(
      productRef,
      { name, brand, updatedAt: Timestamp.now() },
      { merge: true }
    );
  }
}