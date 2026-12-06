/* eslint-disable @typescript-eslint/explicit-module-boundary-types */
import { ChangeDetectorRef, Component, NgZone, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonList,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { Timestamp, addDoc, collection } from 'firebase/firestore';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  barcodeOutline,
  cartOutline,
  checkmarkCircleOutline,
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
    IonSpinner,
  ],
})
export class Tab2Page {
  private authService = inject(FirebaseAuthService);
  private openFoodService = inject(OpenFoodService);
  private shoppingListService = inject(ShoppingListService);
  private router = inject(Router);
  private ngZone = inject(NgZone);
  private cdr = inject(ChangeDetectorRef);

  name = '';
  location = 'Lednice';
  expirationDate = '';
  imageUrl = '';
  ean = '';
  amount = '1';

  isSearching = false;
  lookupStatus: { type: 'success' | 'warning'; message: string } | null = null;

  constructor() {
    addIcons({
      barcodeOutline,
      cartOutline,
      personCircleOutline,
      saveOutline,
      searchOutline,
      checkmarkCircleOutline,
      alertCircleOutline,
    });
  }

  async scanBarcode() {
    try {
      const { barcodes } = await BarcodeScanner.scan();
      if (barcodes.length > 0 && barcodes[0].rawValue) {
        const scannedCode = barcodes[0].rawValue.trim();
        await this.ngZone.run(() => this.onBarcodeScanned(scannedCode));
      }
    } catch (error) {
      console.error('Chyba skenování:', error);
    }
  }

  async onBarcodeScanned(rawEan?: string) {
    const cleanEan = (rawEan ?? this.ean).trim();
    if (!cleanEan || this.isSearching) return;

    this.ngZone.run(() => {
      this.ean = cleanEan;
      this.isSearching = true;
      this.lookupStatus = null;
      this.cdr.detectChanges();
    });

    try {
      const product = await this.openFoodService.getProductByEan(cleanEan);

      this.ngZone.run(() => {
        if (product) {
          this.name = product.name;
          this.imageUrl = product.imageUrl;
          if (product.quantity) {
            this.amount = product.quantity;
          }
          this.lookupStatus = {
            type: 'success',
            message: `Produkt nalezen: ${product.name}`,
          };
        } else {
          this.lookupStatus = {
            type: 'warning',
            message:
              'Produkt nebyl v databázi nalezen. Zadejte název ručně – pro příště se uloží.',
          };
        }
        this.isSearching = false;
        this.cdr.detectChanges();
      });
    } catch {
      this.ngZone.run(() => {
        this.isSearching = false;
        this.lookupStatus = {
          type: 'warning',
          message: 'Nepodařilo se spojit s databází. Vyplňte údaje ručně.',
        };
        this.cdr.detectChanges();
      });
    }
  }

  async saveItem() {
    const hid = this.authService.householdId();
    if (!hid || !this.name.trim() || !this.expirationDate) return;

    const cleanName = this.name.trim();
    const cleanEan = this.ean.trim();

    if (cleanEan) {
      this.openFoodService.cacheProduct({
        ean: cleanEan,
        name: cleanName,
        imageUrl: this.imageUrl,
        quantity: this.amount,
      });
    }

    const fridgeRef = collection(db, `households/${hid}/fridge`);
    await addDoc(fridgeRef, {
      name: cleanName,
      location: this.location,
      imageUrl: this.imageUrl || 'assets/placeholder.png',
      expirationDate: Timestamp.fromDate(new Date(this.expirationDate)),
      ean: cleanEan,
      amount: this.amount,
    });

    this.resetForm();
    await this.router.navigateByUrl('/tabs/tab1');
  }

  async addToShoppingList() {
    const hid = this.authService.householdId();
    if (!hid || !this.name.trim()) return;

    const cleanName = this.name.trim();
    const cleanEan = this.ean.trim();

    if (cleanEan) {
      this.openFoodService.cacheProduct({
        ean: cleanEan,
        name: cleanName,
        imageUrl: this.imageUrl,
        quantity: this.amount,
      });
    }

    const parsedQty = /^\d+$/.test(this.amount.trim())
      ? Number(this.amount.trim())
      : 1;

    await this.shoppingListService.addItem(hid, {
      name: cleanName,
      imageUrl: this.imageUrl || '',
      ean: cleanEan,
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
    this.lookupStatus = null;
    this.cdr.detectChanges();
  }
}