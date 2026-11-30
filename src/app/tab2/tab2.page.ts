/* eslint-disable @typescript-eslint/explicit-module-boundary-types */
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonIcon,
  IonList,
  IonItem,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonButtons,
} from '@ionic/angular';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { addIcons } from 'ionicons';
import {
  barcodeOutline,
  cartOutline,
  personCircleOutline,
  saveOutline,
  searchOutline,
} from 'ionicons/icons';

import { db } from '../firebase.client';
import { FirebaseAuthService } from '../services/firebase-auth.service';
import { OpenFoodService } from '../services/open-food.service';
import { ShoppingListService } from '../services/shopping-list.service';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonIcon,
    IonList,
    IonItem,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonButtons,
  ],
})
export class Tab2Page {
  private authService = inject(FirebaseAuthService);
  private openFoodService = inject(OpenFoodService);
  private shoppingListService = inject(ShoppingListService);
  private router = inject(Router);

  name = '';
  location = 'Lednice';
  expirationDate = '';
  imageUrl = '';
  ean = '';
  amount = '1';

  constructor() {
    addIcons({
      barcodeOutline,
      cartOutline,
      personCircleOutline,
      saveOutline,
      searchOutline,
    });
  }

  async scanBarcode() {
    try {
      const { barcodes } = await BarcodeScanner.scan();
      if (barcodes.length > 0 && barcodes[0].rawValue) {
        await this.onBarcodeScanned(barcodes[0].rawValue);
      }
    } catch (error) {
      console.error('Chyba skenování:', error);
    }
  }

  async onBarcodeScanned(ean: string) {
    this.ean = ean;
    const product = await this.openFoodService.getProductByEan(ean);

    if (product) {
      this.name = product.name;
      this.imageUrl = product.imageUrl;
      this.amount = product.quantity;
    }
  }

  async saveItem() {
    const hid = this.authService.householdId();
    if (!hid || !this.name.trim() || !this.expirationDate) return;

    const fridgeRef = collection(db, `households/${hid}/fridge`);
    await addDoc(fridgeRef, {
      name: this.name.trim(),
      location: this.location,
      imageUrl: this.imageUrl || 'assets/placeholder.png',
      expirationDate: Timestamp.fromDate(new Date(this.expirationDate)),
      ean: this.ean.trim(),
      amount: this.amount,
    });

    this.resetForm();
    await this.router.navigateByUrl('/tabs/tab1');
  }

  async addToShoppingList() {
    const hid = this.authService.householdId();
    if (!hid || !this.name.trim()) return;

    const parsedQty = /^\d+$/.test(this.amount.trim())
      ? Number(this.amount.trim())
      : 1;

    await this.shoppingListService.addItem(hid, {
      name: this.name.trim(),
      imageUrl: this.imageUrl || '',
      ean: this.ean.trim(),
      quantity: parsedQty,
    });

    this.resetForm();
    await this.router.navigateByUrl('/tabs/tab3');
  }

  private resetForm() {
    this.name = '';
    this.expirationDate = '';
    this.imageUrl = '';
    this.ean = '';
    this.amount = '1';
  }
}