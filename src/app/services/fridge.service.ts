import { Injectable, inject, signal } from '@angular/core';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  getDoc
} from 'firebase/firestore';

import { db } from '../firebase.client';
import { ShoppingListService } from './shopping-list.service';
import { NotificationService } from './notification.service'; // <-- PŘIDÁNO

export interface FridgeItem {
  id?: string;
  name: string;
  imageUrl: string;
  location: string;
  expirationDate: Date;
  openedDate?: Date | null;
  ean?: string;
  amount: string;
}

@Injectable({
  providedIn: 'root',
})
export class FridgeService {
  private shoppingListService = inject(ShoppingListService);
  private notificationService = inject(NotificationService); // <-- PŘIDÁNO
  items = signal<FridgeItem[]>([]);

  listenToFridge(householdId: string) {
    const ref = collection(db, `households/${householdId}/fridge`);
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
          amount: raw['amount'],
        };
      });

      this.items.set(data);
      
      // Automaticky přeplánuje notifikace při každé změně v lednici (přidání, úprava, smazání)
      this.notificationService.syncExpirationNotifications(data); // <-- PŘIDÁNO
    });
  }

  async markAsOpened(householdId: string, itemId: string) {
    const docRef = doc(db, `households/${householdId}/fridge/${itemId}`);
    const snap = await getDoc(docRef);

    if (snap.exists()) {
      const isOpened = !!snap.data()['openedDate'];
      await updateDoc(docRef, {
        openedDate: isOpened ? null : Timestamp.now(),
      });
    }
  }

  async addToShoppingList(householdId: string, item: FridgeItem) {
    await this.shoppingListService.addItem(householdId, {
      name: item.name,
      imageUrl: item.imageUrl,
      ean: item.ean || '',
      quantity: 1,
    });
  }

  async deleteItem(householdId: string, itemId: string) {
    const docRef = doc(db, `households/${householdId}/fridge/${itemId}`);
    await deleteDoc(docRef);
  }
}