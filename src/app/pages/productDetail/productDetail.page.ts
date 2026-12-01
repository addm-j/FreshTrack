import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonBackButton,
  IonContent,
  IonSpinner,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonList,
  IonItem,
  IonLabel,
  IonNote,
  IonBadge,
  IonIcon,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { flameOutline, scaleOutline, barcodeOutline, nutritionOutline } from 'ionicons/icons';

import { OpenFoodService, type OpenFoodProduct } from '../../services/open-food.service';

@Component({
  selector: 'app-product-detail',
  templateUrl: './productDetail.page.html',
  styleUrls: ['./productDetail.page.scss'],
  standalone: true,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    IonSpinner,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonList,
    IonItem,
    IonLabel,
    IonNote,
    IonBadge,
    IonIcon,
  ],
})
export class ProductDetailPage implements OnInit {
  private route = inject(ActivatedRoute);
  private openFoodService = inject(OpenFoodService);

  product = signal<OpenFoodProduct | null>(null);
  isLoading = signal<boolean>(true);

  constructor() {
    addIcons({
      flameOutline,
      scaleOutline,
      barcodeOutline,
      nutritionOutline,
    });
  }

  async ngOnInit() {
    const ean = this.route.snapshot.paramMap.get('ean');
    if (ean) {
      const result = await this.openFoodService.getProductByEan(ean);
      this.product.set(result);
    }
    this.isLoading.set(false);
  }
}