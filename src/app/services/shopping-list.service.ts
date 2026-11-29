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

export interface ShoppingItem {
  id?: string;
  name: string;
  amount: string;
  imageUrl?: string;
  ean?: string;
  checked: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ShoppingListService {
  items = signal<ShoppingItem[]>([]);

  listenToShoppingList(userId: string) {
    const ref = collection(db, `users/${userId}/shoppingList`);
    const q = query(ref, orderBy('addedAt', 'desc'));

    return onSnapshot(q, (snapshot) => {
      const data: ShoppingItem[] = snapshot.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          name: raw['name'],
          amount: raw['amount'] || '',
          imageUrl: raw['imageUrl'] || '',
          ean: raw['ean'] || '',
          checked: !!raw['checked'],
        };
      });
      this.items.set(data);
    });
  }

  async addItem(
    userId: string,
    item: { name: string; amount: string; imageUrl?: string; ean?: string }
  ) {
    const listRef = collection(db, `users/${userId}/shoppingList`);
    await addDoc(listRef, {
      name: item.name,
      amount: item.amount,
      imageUrl: item.imageUrl || '',
      ean: item.ean || '',
      checked: false,
      addedAt: Timestamp.now(),
    });
  }

  async toggleChecked(userId: string, itemId: string, checked: boolean) {
    const docRef = doc(db, `users/${userId}/shoppingList/${itemId}`);
    await updateDoc(docRef, { checked });
  }

  async deleteItem(userId: string, itemId: string) {
    const docRef = doc(db, `users/${userId}/shoppingList/${itemId}`);
    await deleteDoc(docRef);
  }
}