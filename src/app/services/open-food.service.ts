import { Injectable } from '@angular/core';

export interface OpenFoodProduct {
  ean: string;
  name: string;
  imageUrl: string;
  quantity:string;
  calories:string;

}

@Injectable({
  providedIn: 'root',
})
export class OpenFoodService {
  private readonly baseUrl = 'https://world.openfoodfacts.org/api/v2/product';

  async getProductByEan(ean: string): Promise<OpenFoodProduct | null> {
    const cleanEan = ean.trim();
    if (!cleanEan) return null;

    try {
      const response = await fetch(
        `${this.baseUrl}/${cleanEan}.json?fields=product_name,product_name_cs,quantity,image_front_url,image_url`
      );

      if (!response.ok) return null;

      const data = await response.json();
      if (data.status !== 1 || !data.product) {
        return null; // Produkt nebyl v databázi nalezen
      }

      const p = data.product;
const n = p.nutriments || {};

    return {
      ean: cleanEan,
      name: p.product_name_cs || p.product_name || 'Neznámý produkt',
      imageUrl: p.image_front_url || p.image_url || '',
      // Gramáž / objem balení (např. "500 g", "1 l")
      quantity: p.quantity || (p.product_quantity ? `${p.product_quantity} ${p.product_quantity_unit || ''}`.trim() : ''),
      // Kalorie (kcal na 100 g / 100 ml)
      calories: n['energy-kcal_100g'] ?? n['energy-kcal'] ?? null,
    };
    } catch (error) {
      console.error('Chyba při komunikaci s OpenFoodFacts:', error);
      return null;
    }
  }
}