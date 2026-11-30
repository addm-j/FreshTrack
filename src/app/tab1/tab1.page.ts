/* eslint-disable @typescript-eslint/explicit-module-boundary-types */
import { DatePipe } from '@angular/common';
import type { OnInit, OnDestroy } from '@angular/core';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonIcon,
  IonContent,
} from '@ionic/angular';
import { signOut, onAuthStateChanged } from 'firebase/auth';
import type { Unsubscribe } from 'firebase/firestore';
import { addIcons } from 'ionicons';
import {
  logOutOutline,
  calendarOutline,
  lockOpenOutline,
  pizzaOutline,
  cartOutline,
  trashBinOutline,
} from 'ionicons/icons';

import { auth } from '../firebase.client';
import type { FridgeItem } from '../services/fridge.service';
import { FridgeService } from '../services/fridge.service';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  standalone: true,
  imports: [
    DatePipe,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonIcon,
    IonContent,
  ],
})
export class Tab1Page implements OnInit, OnDestroy {
  fridgeService = inject(FridgeService);
  private router = inject(Router);
  private unsubscribeFridge?: Unsubscribe;
  private unsubscribeAuth?: Unsubscribe;
  userId = '';

  constructor() {
    addIcons({
      logOutOutline,
      calendarOutline,
      lockOpenOutline,
      pizzaOutline,
      cartOutline,
      trashBinOutline,
    });
  }

  ngOnInit() {
    this.unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        this.userId = user.uid;
        this.unsubscribeFridge?.();
        this.unsubscribeFridge = this.fridgeService.listenToFridge(user.uid);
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
    if (item.id && this.userId) {
      await this.fridgeService.markAsOpened(this.userId, item.id);
    }
  }

  async addToCart(item: FridgeItem) {
    if (this.userId) {
      await this.fridgeService.addToShoppingList(this.userId, item);
    }
  }

  async removeItem(item: FridgeItem) {
    if (item.id && this.userId) {
      await this.fridgeService.deleteItem(this.userId, item.id);
    }
  }

  async logout() {
    await signOut(auth);
    await this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  ngOnDestroy() {
    this.unsubscribeFridge?.();
    this.unsubscribeAuth?.();
  }
}