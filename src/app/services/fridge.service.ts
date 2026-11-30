/* eslint-disable @typescript-eslint/explicit-module-boundary-types */
import { Injectable, signal } from '@angular/core';
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  doc,
  updateDoc,
  deleteDoc,
  addDoc,
  Timestamp,
} from 'firebase/firestore';

import { db } from '../firebase.client';

export interface FridgeItem {
  id?: string;
  name: string;
  imageUrl: string;
  location: string;
  expirationDate: Date;
  openedDate?: Date | null;
  ean?: string;
  amount:string;
}

@Injectable({
  providedIn: 'root',
})
export class FridgeService {
  items = signal<FridgeItem[]>([]);

  // Čtení kolekce v reálném čase
  listenToFridge(userId: string) {
    const ref = collection(db, `users/${userId}/fridge`);
    const q = query(ref, orderBy('expirationDate', 'asc'));

    return onSnapshot(q, (snapshot) => {
      const data: FridgeItem[] = snapshot.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          name: raw['name'],
          imageUrl: raw['imageUrl'] || 'assets/placeholder.png',
          location: raw['location'],
          expirationDate: (raw['expirationDate'] as Timestamp).toDate(),
          openedDate: raw['openedDate']
            ? (raw['openedDate'] as Timestamp).toDate()
            : null,
          ean: raw['ean'],
          amount:raw['amount'],
        };
      });
      this.items.set(data);
    });
  }

  // Označit jako otevřené
  async markAsOpened(userId: string, itemId: string) {
    const docRef = doc(db, `users/${userId}/fridge/${itemId}`);
    await updateDoc(docRef, { openedDate: Timestamp.now() });
  }

  // Přidat na nákupní seznam (vytvoří kolekci shoppingList)
  async addToShoppingList(userId: string, item: FridgeItem) {
    const listRef = collection(db, `users/${userId}/shoppingList`);
    await addDoc(listRef, {
      name: item.name,
      imageUrl: item.imageUrl,
      ean: item.ean || '',
      checked: false,
      addedAt: Timestamp.now(),
    });
  }

  // Vyhodit / smazat
  async deleteItem(userId: string, itemId: string) {
    const docRef = doc(db, `users/${userId}/fridge/${itemId}`);
    await deleteDoc(docRef);
  }
}