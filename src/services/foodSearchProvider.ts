import type { FoodItem } from '../types/food';

export interface FoodSearchProvider {
  readonly name: string;
  search(query: string, signal?: AbortSignal): Promise<FoodItem[]>;
}
