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

  async getProductByEan(ean: string): Promise<OpenFoodProduct | null> {
    const cleanEan = ean.trim();
    if (!cleanEan) return null;

    try {
      // DŮLEŽITÉ: V fields musí být 'nutriments', jinak API nevrátí kalorie!
      const fields = [
        'product_name',
        'product_name_cs',
        'brands',
        'quantity',
        'product_quantity',
        'product_quantity_unit',
        'image_front_url',
        'image_url',
        'nutriscore_grade',
        'ingredients_text_cs',
        'ingredients_text',
        'nutriments',
      ].join(',');

      const response = await fetch(`${this.baseUrl}/${cleanEan}.json?fields=${fields}`);
      if (!response.ok) return null;

      const data = await response.json();
      if (data.status !== 1 || !data.product) {
        return null;
      }

      const p = data.product;
      const n = p.nutriments || {};
return {
  ean: cleanEan,
  name: p.product_name_cs || p.product_name || 'Neznámý produkt',
  brands: p.brands || '',
  imageUrl: p.image_front_url || p.image_url || '',
  quantity:
    p.quantity ||
    (p.product_quantity ? `${p.product_quantity} ${p.product_quantity_unit || ''}`.trim() : ''),
  nutriscore: p.nutriscore_grade ? p.nutriscore_grade.toUpperCase() : '',
  ingredients: p.ingredients_text_cs || p.ingredients_text || '',
  
  // Kalorie zaokrouhlené na celé číslo (0 desetinných míst)
  calories: this.roundVal(n['energy-kcal_100g'] ?? n['energy-kcal'], 0),
  
  // Makra a sůl zaokrouhlené na 1 desetinné místo
  proteins: this.roundVal(n.proteins_100g, 1),
  carbs: this.roundVal(n.carbohydrates_100g, 1),
  sugars: this.roundVal(n.sugars_100g, 1),
  fat: this.roundVal(n.fat_100g, 1),
  salt: this.roundVal(n.salt_100g, 1),
};
    } catch (error) {
      console.error('Chyba při komunikaci s OpenFoodFacts:', error);
      return null;
    }
  }
  // Pomocná metoda pro bezpečné zaokrouhlení (decimals = počet desetinných míst)
private roundVal(val: unknown, decimals: number = 1): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (isNaN(num)) return null;
  const factor = Math.pow(10, decimals);
  return Math.round(num * factor) / factor;
}
}