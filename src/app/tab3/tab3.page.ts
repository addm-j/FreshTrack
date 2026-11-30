/* eslint-disable @typescript-eslint/explicit-module-boundary-types */
import type { OnInit, OnDestroy } from '@angular/core';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
  IonContent,
  IonList,
  IonItem,
  IonLabel,
  IonCheckbox,
  IonInput,
  IonThumbnail,
} from '@ionic/angular';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import type { Unsubscribe } from 'firebase/firestore';
import { addIcons } from 'ionicons';
import {
  logOutOutline,
  addOutline,
  trashOutline,
  cartOutline,
} from 'ionicons/icons';

import { auth } from '../firebase.client';
import type {
  ShoppingItem} from '../services/shopping-list.service';
import {
  ShoppingListService
} from '../services/shopping-list.service';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  standalone: true,
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonCheckbox,
    IonInput,
    IonThumbnail,
  ],
})
export class Tab3Page implements OnInit, OnDestroy {
  shoppingListService = inject(ShoppingListService);
  private router = inject(Router);
 



  private unsubscribeList?: Unsubscribe;
  private unsubscribeAuth?: Unsubscribe;
  userId = '';

  newItemName = '';

  constructor() {
    addIcons({
      logOutOutline,
      addOutline,
      trashOutline,
      cartOutline,
    });
  }

  ngOnInit() {
    this.unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        this.userId = user.uid;
        this.unsubscribeList?.();
        this.unsubscribeList =
          this.shoppingListService.listenToShoppingList(user.uid);
      }
    });
  }

  async addItem() {
    const name = this.newItemName.trim();
    if (!name || !this.userId) return;

    await this.shoppingListService.addItem(this.userId, {
      name,
    });
    this.newItemName = '';
  }

  async toggleChecked(item: ShoppingItem) {
    if (item.id && this.userId) {
      await this.shoppingListService.toggleChecked(
        this.userId,
        item.id,
        !item.checked
      );
    }
  }

  async removeItem(item: ShoppingItem) {
    if (item.id && this.userId) {
      await this.shoppingListService.deleteItem(this.userId, item.id);
    }
  }

  async logout() {
    await signOut(auth);
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  ngOnDestroy() {
    this.unsubscribeList?.();
    this.unsubscribeAuth?.();
  }
}