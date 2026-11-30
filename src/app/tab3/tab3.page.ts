/* eslint-disable @typescript-eslint/explicit-module-boundary-types */
import type { OnDestroy } from '@angular/core';
import { Component, effect, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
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
import type { Unsubscribe } from 'firebase/firestore';
import { addIcons } from 'ionicons';
import {
  personCircleOutline,
  addOutline,
  trashOutline,
  cartOutline,
} from 'ionicons/icons';

import { FirebaseAuthService } from '../services/firebase-auth.service';
import type { ShoppingItem } from '../services/shopping-list.service';
import { ShoppingListService } from '../services/shopping-list.service';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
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
export class Tab3Page implements OnDestroy {
  shoppingListService = inject(ShoppingListService);
  authService = inject(FirebaseAuthService);

  private unsubscribeList?: Unsubscribe;
  newItemName = '';

  constructor() {
    addIcons({
      personCircleOutline,
      addOutline,
      trashOutline,
      cartOutline,
    });

    effect(() => {
      const hid = this.authService.householdId();
      this.unsubscribeList?.();
      if (hid) {
        this.unsubscribeList =
          this.shoppingListService.listenToShoppingList(hid);
      }
    });
  }

  async addItem() {
    const name = this.newItemName.trim();
    const hid = this.authService.householdId();
    if (!name || !hid) return;

    await this.shoppingListService.addItem(hid, {
      name,
    });
    this.newItemName = '';
  }

  async toggleChecked(item: ShoppingItem) {
    const hid = this.authService.householdId();
    if (item.id && hid) {
      await this.shoppingListService.toggleChecked(
        hid,
        item.id,
        !item.checked
      );
    }
  }

  async removeItem(item: ShoppingItem) {
    const hid = this.authService.householdId();
    if (item.id && hid) {
      await this.shoppingListService.deleteItem(hid, item.id);
    }
  }

  ngOnDestroy() {
    this.unsubscribeList?.();
  }
}