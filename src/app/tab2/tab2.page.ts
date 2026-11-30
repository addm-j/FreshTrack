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
  personCircleOutline,
  saveOutline,
  searchOutline,
} from 'ionicons/icons';

import { db } from '../firebase.client';
import { FirebaseAuthService } from '../services/firebase-auth.service';
import { OpenFoodService } from '../services/open-food.service';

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
  private router = inject(Router);

  name = '';
  location = 'Lednice';
  expirationDate = '';
  imageUrl = '';
  ean = '';
  amount = '1';

  constructor() {
    addIcons({ barcodeOutline, personCircleOutline, saveOutline, searchOutline });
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
    }
  }

  async saveItem() {
    const hid = this.authService.householdId();
    if (!hid || !this.name || !this.expirationDate) return;

    const fridgeRef = collection(db, `households/${hid}/fridge`);
    await addDoc(fridgeRef, {
      name: this.name.trim(),
      location: this.location,
      imageUrl: this.imageUrl || 'assets/placeholder.png',
      expirationDate: Timestamp.fromDate(new Date(this.expirationDate)),
      ean: this.ean.trim(),
      amount: this.amount,
    });

    this.name = '';
    this.expirationDate = '';
    this.imageUrl = '';
    this.ean = '';
    await this.router.navigateByUrl('/tabs/tab1');
  }
}