/* eslint-disable @typescript-eslint/explicit-module-boundary-types */
import { Injectable, signal } from '@angular/core';
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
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
  quantity: number;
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
          quantity: Number(raw['quantity']) || 1,
        };
      });
      this.items.set(data);
    });
  }

  async addItem(
    householdId: string,
    item: { name: string; imageUrl?: string; ean?: string; quantity?: number }
  ) {
    const cleanName = item.name.trim();
    const cleanEan = (item.ean || '').trim();
    const addQty = item.quantity || 1;
    if (!cleanName) return;

    const listRef = collection(db, `households/${householdId}/shoppingList`);
    const snapshot = await getDocs(listRef);

    const existingDoc = snapshot.docs.find((d) => {
      const raw = d.data();
      const docEan = String(raw['ean'] || '').trim();
      const docName = String(raw['name'] || '').trim().toLowerCase();

      if (cleanEan && docEan && cleanEan === docEan) {
        return true;
      }
      return docName === cleanName.toLowerCase();
    });

    if (existingDoc) {
      const currentQty = Number(existingDoc.data()['quantity']) || 1;
      await updateDoc(existingDoc.ref, {
        quantity: currentQty + addQty,
        checked: false,
      });
      return;
    }

    await addDoc(listRef, {
      name: cleanName,
      imageUrl: item.imageUrl || '',
      ean: cleanEan,
      checked: false,
      quantity: addQty,
      addedAt: Timestamp.now(),
    });
  }

  async updateQuantity(householdId: string, itemId: string, quantity: number) {
    const safeQty = Math.max(1, Math.floor(quantity));
    const docRef = doc(db, `households/${householdId}/shoppingList/${itemId}`);
    await updateDoc(docRef, { quantity: safeQty });
  }

  async toggleChecked(householdId: string, itemId: string, checked: boolean) {
    const docRef = doc(db, `households/${householdId}/shoppingList/${itemId}`);
    await updateDoc(docRef, { checked });
  }

  async deleteItem(householdId: string, itemId: string) {
    const docRef = doc(db, `households/${householdId}/shoppingList/${itemId}`);
    await deleteDoc(docRef);
  }

  async deleteAllItems(householdId: string) {
    const listRef = collection(db, `households/${householdId}/shoppingList`);
    const snapshot = await getDocs(listRef);
    await Promise.all(snapshot.docs.map((d) => deleteDoc(d.ref)));
  }
}