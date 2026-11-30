/* eslint-disable @typescript-eslint/explicit-module-boundary-types */
import { Injectable, signal } from '@angular/core';
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore';

import { db } from '../firebase.client';

export interface ShoppingItem {
  id?: string;
  name: string;
  imageUrl?: string;
  ean?: string;
  checked: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ShoppingListService {
  items = signal<ShoppingItem[]>([]);

  listenToShoppingList(householdId: string) {
    const ref = collection(db, `households/${householdId}/shoppingList`);
    const q = query(ref, orderBy('addedAt', 'desc'));

    return onSnapshot(q, (snapshot) => {
      const data: ShoppingItem[] = snapshot.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          name: raw['name'],
          imageUrl: raw['imageUrl'] || '',
          ean: raw['ean'] || '',
          checked: !!raw['checked'],
        };
      });
      this.items.set(data);
    });
  }

  async addItem(
    householdId: string,
    item: { name: string; imageUrl?: string; ean?: string }
  ) {
    const listRef = collection(db, `households/${householdId}/shoppingList`);
    await addDoc(listRef, {
      name: item.name,
      imageUrl: item.imageUrl || '',
      ean: item.ean || '',
      checked: false,
      addedAt: Timestamp.now(),
    });
  }

  async toggleChecked(householdId: string, itemId: string, checked: boolean) {
    const docRef = doc(db, `households/${householdId}/shoppingList/${itemId}`);
    await updateDoc(docRef, { checked });
  }

  async deleteItem(householdId: string, itemId: string) {
    const docRef = doc(db, `households/${householdId}/shoppingList/${itemId}`);
    await deleteDoc(docRef);
  }
}