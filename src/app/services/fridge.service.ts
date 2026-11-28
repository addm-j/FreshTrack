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
import { db } from '../firebase.config';

export interface FridgeItem {
  id?: string;
  name: string;
  imageUrl: string;
  location: string;
  amount: string;
  expirationDate: Date;
  openedDate?: Date | null;
  ean?: string;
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
          amount: raw['amount'],
          expirationDate: (raw['expirationDate'] as Timestamp).toDate(),
          openedDate: raw['openedDate']
            ? (raw['openedDate'] as Timestamp).toDate()
            : null,
          ean: raw['ean'],
        };
      });
      this.items.set(data);
    });
  }

  // Modré tlačítko: Označit jako otevřené
  async markAsOpened(userId: string, itemId: string) {
    const docRef = doc(db, `users/${userId}/fridge/${itemId}`);
    await updateDoc(docRef, { openedDate: Timestamp.now() });
  }

  // Zelené tlačítko: Přidat na nákupní seznam (vytvoří kolekci shoppingList)
  async addToShoppingList(userId: string, item: FridgeItem) {
    const listRef = collection(db, `users/${userId}/shoppingList`);
    await addDoc(listRef, {
      name: item.name,
      amount: item.amount,
      imageUrl: item.imageUrl,
      ean: item.ean || '',
      checked: false,
      addedAt: Timestamp.now(),
    });
  }

  // Červené tlačítko: Vyhodit / smazat
  async deleteItem(userId: string, itemId: string) {
    const docRef = doc(db, `users/${userId}/fridge/${itemId}`);
    await deleteDoc(docRef);
  }
}