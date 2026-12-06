import { Injectable } from '@angular/core';

export interface OpenFoodProduct {
  ean: string;
  name: string;
  brands: string;
  imageUrl: string;
  quantity: string;
  nutriscore: string;
  ingredients: string;
  calories: number | null;
  proteins: number | null;
  carbs: number | null;
  sugars: number | null;
  fat: number | null;
  salt: number | null;
}

@Injectable({
  providedIn: 'root',
})
export class OpenFoodService {
  private readonly baseUrl = 'https://world.openfoodfacts.org/api/v2/product';
  private readonly cacheKey = 'freshtrack_ean_cache_v2';

  async getProductByEan(ean: string): Promise<OpenFoodProduct | null> {
    const cleanEan = ean.trim();
    if (!cleanEan) return null;

    const cached = this.getFromCache(cleanEan);
    if (cached) {
      return cached;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    try {
      const fields = [
        'product_name',
        'product_name_cs',
        'brands',
        'quantity',
        'product_quantity',
        'product_quantity_unit',
        'image_front_small_url',
        'image_front_url',
        'image_url',
        'nutriscore_grade',
        'ingredients_text_cs',
        'ingredients_text',
        'nutriments',
      ].join(',');

      const response = await fetch(
        `${this.baseUrl}/${cleanEan}.json?fields=${fields}`,
        {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        }
      );

      if (!response.ok) return null;

      const data = await response.json();
      if (data.status !== 1 || !data.product) {
        return null;
      }

      const p = data.product;
      const n = p.nutriments || {};

      const product: OpenFoodProduct = {
        ean: cleanEan,
        name: p.product_name_cs || p.product_name || 'Neznámý produkt',
        brands: p.brands || '',
        imageUrl:
          p.image_front_small_url || p.image_front_url || p.image_url || '',
        quantity:
          p.quantity ||
          (p.product_quantity
            ? `${p.product_quantity} ${p.product_quantity_unit || ''}`.trim()
            : ''),
        nutriscore: p.nutriscore_grade ? p.nutriscore_grade.toUpperCase() : '',
        ingredients: p.ingredients_text_cs || p.ingredients_text || '',
        calories: this.roundVal(n['energy-kcal_100g'] ?? n['energy-kcal'], 0),
        proteins: this.roundVal(n.proteins_100g, 1),
        carbs: this.roundVal(n.carbohydrates_100g, 1),
        sugars: this.roundVal(n.sugars_100g, 1),
        fat: this.roundVal(n.fat_100g, 1),
        salt: this.roundVal(n.salt_100g, 1),
      };

      this.saveToCache(cleanEan, product);
      return product;
    } catch (error) {
      console.error('Chyba nebo timeout při komunikaci s OpenFoodFacts:', error);
      return null;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /** Uloží nebo aktualizuje produkt v cache, aniž by smazal již stažené nutriční hodnoty */
  cacheProduct(product: {
    ean: string;
    name: string;
    imageUrl?: string;
    quantity?: string;
  }): void {
    const cleanEan = product.ean.trim();
    const cleanName = product.name.trim();
    if (!cleanEan || !cleanName) return;

    const existing = this.getFromCache(cleanEan);

    this.saveToCache(cleanEan, {
      ean: cleanEan,
      name: cleanName,
      brands: existing?.brands ?? '',
      imageUrl: product.imageUrl || existing?.imageUrl || '',
      quantity: product.quantity || existing?.quantity || '',
      nutriscore: existing?.nutriscore ?? '',
      ingredients: existing?.ingredients ?? '',
      calories: existing?.calories ?? null,
      proteins: existing?.proteins ?? null,
      carbs: existing?.carbs ?? null,
      sugars: existing?.sugars ?? null,
      fat: existing?.fat ?? null,
      salt: existing?.salt ?? null,
    });
  }

  private roundVal(val: unknown, decimals = 1): number | null {
    if (val === null || val === undefined || val === '') return null;
    const num = Number(val);
    if (isNaN(num)) return null;
    const factor = Math.pow(10, decimals);
    return Math.round(num * factor) / factor;
  }

  private getFromCache(ean: string): OpenFoodProduct | null {
    try {
      const raw = localStorage.getItem(this.cacheKey);
      if (!raw) return null;
      const map = JSON.parse(raw) as Record<string, OpenFoodProduct>;
      return map[ean] || null;
    } catch {
      return null;
    }
  }

  private saveToCache(ean: string, product: OpenFoodProduct): void {
    try {
      const raw = localStorage.getItem(this.cacheKey);
      const map = raw
        ? (JSON.parse(raw) as Record<string, OpenFoodProduct>)
        : {};
      map[ean] = product;
      localStorage.setItem(this.cacheKey, JSON.stringify(map));
    } catch {
      // Ignorovat při plném úložišti WebView
    }
  }
}