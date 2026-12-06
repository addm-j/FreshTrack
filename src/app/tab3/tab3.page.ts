/* eslint-disable @typescript-eslint/explicit-module-boundary-types */
import type { OnDestroy } from '@angular/core';
import { Component, effect, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonThumbnail,
  IonTitle,
  IonToolbar,
  AlertController
} from '@ionic/angular';
import type { Unsubscribe } from 'firebase/firestore';
import { addIcons } from 'ionicons';
import {
  addOutline,
  cartOutline,
  personCircleOutline,
  removeOutline,
  trashOutline,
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
  private alertCtrl = inject(AlertController);
  private unsubscribeList?: Unsubscribe;
  newItemName = '';

  constructor() {
    addIcons({
      personCircleOutline,
      addOutline,
      removeOutline,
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

  async changeQuantity(item: ShoppingItem, delta: number) {
    const hid = this.authService.householdId();
    if (!item.id || !hid) return;

    const nextQty = (item.quantity || 1) + delta;
    if (nextQty < 1) return;

    await this.shoppingListService.updateQuantity(hid, item.id, nextQty);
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
      const alert = await this.alertCtrl.create({
        header: 'Smazat položku?',
        message: `Opravdu chcete odstranit "${item.name}" z nákupního seznamu?`,
        buttons: [
          {
            text: 'Zrušit',
            role: 'cancel',
          },
          {
            text: 'Smazat',
            role: 'destructive',
            handler: async () => {
              await this.shoppingListService.deleteItem(hid, item.id!);
            },
          },
        ],
      });

      await alert.present(); 
    }
  }

  async removeAllItems() {
    const hid = this.authService.householdId();
    const count = this.shoppingListService.items().length;
    if (!hid || count === 0) return;

    const alert = await this.alertCtrl.create({
      header: 'Smazat celý seznam?',
      message: `Opravdu chcete odstranit všechny položky (${count}) z nákupního seznamu?`,
      buttons: [
        {
          text: 'Zrušit',
          role: 'cancel',
        },
        {
          text: 'Smazat vše',
          role: 'destructive',
          handler: async () => {
            await this.shoppingListService.deleteAllItems(hid);
          },
        },
      ],
    });

    await alert.present();
  }

  ngOnDestroy() {
    this.unsubscribeList?.();
  }
}