/* eslint-disable @typescript-eslint/explicit-module-boundary-types */
import { DatePipe } from '@angular/common';
import type { OnDestroy } from '@angular/core';
import { Component, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
  IonContent,
  AlertController
} from '@ionic/angular';
import type { Unsubscribe } from 'firebase/firestore';
import { addIcons } from 'ionicons';
import {
  personCircleOutline,
  calendarOutline,
  lockOpenOutline,
  pizzaOutline,
  cartOutline,
  trashBinOutline,
  locationOutline,
  cubeOutline,
} from 'ionicons/icons';

import { FirebaseAuthService } from '../services/firebase-auth.service';
import type { FridgeItem } from '../services/fridge.service';
import { FridgeService } from '../services/fridge.service';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  standalone: true,
  imports: [
    DatePipe,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
  ],
})
export class Tab1Page implements OnDestroy {
  fridgeService = inject(FridgeService);
  authService = inject(FirebaseAuthService);
  private unsubscribeFridge?: Unsubscribe;
  private alertCtrl = inject(AlertController);

  constructor() {
    addIcons({
      personCircleOutline,
      calendarOutline,
      lockOpenOutline,
      pizzaOutline,
      cartOutline,
      trashBinOutline,
      locationOutline,
      cubeOutline,
    });

    effect(() => {
      const hid = this.authService.householdId();
      this.unsubscribeFridge?.();
      if (hid) {
        this.unsubscribeFridge = this.fridgeService.listenToFridge(hid);
      }
    });
  }

  getStatusClass(expirationDate: Date): string {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exp = new Date(expirationDate);
    exp.setHours(0, 0, 0, 0);

    const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'status-expired';
    if (diffDays <= 3) return 'status-warning';
    return 'status-ok';
  }

  async openItem(item: FridgeItem) {
 const hid = this.authService.householdId();
  if (!item.id || !hid) return;

  const isOpened = !!item.openedDate;

  const alert = await this.alertCtrl.create({
    header: isOpened ? 'Zavřít položku?' : 'Otevřít položku?',
    message: isOpened
      ? `Opravdu chcete označit "${item.name}" jako neotevřené?`
      : `Opravdu chcete označit "${item.name}" jako otevřené?`,
    buttons: [
      {
        text: 'Zrušit',
        role: 'cancel',
      },
      {
        text: isOpened ? 'Ano, zavřít' : 'Ano, otevřít',
        handler: async () => {
          await this.fridgeService.markAsOpened(hid, item.id!);
        },
      },
    ],
  });

  await alert.present();
  }

  async addToCart(item: FridgeItem) {
    const hid = this.authService.householdId();
    if (hid) {
      await this.fridgeService.addToShoppingList(hid, item);

      const alert = await this.alertCtrl.create({
        header: 'Přidáno',
        message: `Položka ${item.name} byla přidána do nákupního seznamu.`,
        buttons: ['OK'],
      });
      await alert.present();
    }
  }

  async removeItem(item: FridgeItem) {
    const hid = this.authService.householdId();
    if (!item.id || !hid) return;

    const alert = await this.alertCtrl.create({
      header: 'Smazat položku?',
      message: `Opravdu chcete odstranit "${item.name}" z lednice?`,
      buttons: [
        {
          text: 'Zrušit',
          role: 'cancel',
        },
        {
          text: 'Smazat',
          role: 'destructive', // Na iOS zvýrazní tlačítko červeně
          handler: async () => {
            await this.fridgeService.deleteItem(hid, item.id!);
          },
        },
      ],
    });

    await alert.present();
  }

  ngOnDestroy() {
    this.unsubscribeFridge?.();
  }
}