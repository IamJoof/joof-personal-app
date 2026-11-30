import type { FoodItem } from '../types/food';

export const SEED_FOODS: FoodItem[] = [
  {
    id: 'seed-chicken-breast',
    name: 'Chicken Breast',
    source: 'seed',
    per100g: { calories: 165, protein: 31, carbs: 0, fat: 3.6 },
    servings: [
      { id: 'breast', label: 'breast', grams: 172, isEstimated: false },
      { id: 'palm-portion', label: 'palm portion', grams: 100, isEstimated: false },
    ],
  },
  {
    id: 'seed-white-rice',
    name: 'White Rice',
    source: 'seed',
    per100g: { calories: 130, protein: 2.7, carbs: 28.2, fat: 0.3 },
    servings: [
      { id: 'cup-cooked', label: 'cup cooked', grams: 158, isEstimated: false },
      { id: 'bowl', label: 'bowl', grams: 250, isEstimated: false },
    ],
  },
  {
    id: 'seed-brown-rice',
    name: 'Brown Rice',
    source: 'seed',
    per100g: { calories: 112, protein: 2.6, carbs: 23.5, fat: 0.9 },
    servings: [
      { id: 'cup-cooked', label: 'cup cooked', grams: 195, isEstimated: false },
      { id: 'bowl', label: 'bowl', grams: 250, isEstimated: false },
    ],
  },
  {
    id: 'seed-egg',
    name: 'Egg',
    source: 'seed',
    per100g: { calories: 155, protein: 12.6, carbs: 1.1, fat: 10.6 },
    servings: [{ id: 'large-egg', label: 'large egg', grams: 50, isEstimated: false }],
  },
  {
    id: 'seed-salmon',
    name: 'Salmon',
    source: 'seed',
    per100g: { calories: 208, protein: 20.4, carbs: 0, fat: 13.4 },
    servings: [
      { id: 'fillet', label: 'fillet', grams: 154, isEstimated: false },
      { id: 'palm-portion', label: 'palm portion', grams: 100, isEstimated: false },
    ],
  },
  {
    id: 'seed-oatmeal',
    name: 'Oatmeal',
    source: 'seed',
    per100g: { calories: 389, protein: 16.9, carbs: 66.3, fat: 6.9 },
    servings: [
      { id: 'half-cup-dry', label: '1/2 cup dry', grams: 40, isEstimated: false },
      { id: 'cup-dry', label: 'cup dry', grams: 81, isEstimated: false },
    ],
  },
  {
    id: 'seed-banana',
    name: 'Banana',
    source: 'seed',
    per100g: { calories: 89, protein: 1.1, carbs: 22.8, fat: 0.3 },
    servings: [{ id: 'medium-banana', label: 'medium banana', grams: 118, isEstimated: false }],
  },
  {
    id: 'seed-apple',
    name: 'Apple',
    source: 'seed',
    per100g: { calories: 52, protein: 0.3, carbs: 13.8, fat: 0.2 },
    servings: [{ id: 'medium-apple', label: 'medium apple', grams: 182, isEstimated: false }],
  },
  {
    id: 'seed-broccoli',
    name: 'Broccoli',
    source: 'seed',
    per100g: { calories: 34, protein: 2.8, carbs: 6.6, fat: 0.4 },
    servings: [
      { id: 'cup-chopped', label: 'cup chopped', grams: 91, isEstimated: false },
      { id: 'stalk', label: 'stalk', grams: 150, isEstimated: false },
    ],
  },
  {
    id: 'seed-avocado',
    name: 'Avocado',
    source: 'seed',
    per100g: { calories: 160, protein: 2, carbs: 8.5, fat: 14.7 },
    servings: [
      { id: 'half-avocado', label: 'half avocado', grams: 75, isEstimated: false },
      { id: 'medium-avocado', label: 'medium avocado', grams: 150, isEstimated: false },
    ],
  },
  {
    id: 'seed-greek-yogurt',
    name: 'Greek Yogurt',
    source: 'seed',
    per100g: { calories: 59, protein: 10.3, carbs: 3.6, fat: 0.4 },
    servings: [
      { id: 'tub', label: 'single-serve tub', grams: 170, isEstimated: false },
      { id: 'cup', label: 'cup', grams: 245, isEstimated: false },
    ],
  },
  {
    id: 'seed-sweet-potato',
    name: 'Sweet Potato',
    source: 'seed',
    per100g: { calories: 86, protein: 1.6, carbs: 20.1, fat: 0.1 },
    servings: [
      { id: 'medium-potato', label: 'medium potato', grams: 130, isEstimated: false },
      { id: 'cup-cubed', label: 'cup cubed', grams: 200, isEstimated: false },
    ],
  },
  {
    id: 'seed-tofu',
    name: 'Tofu',
    source: 'seed',
    per100g: { calories: 76, protein: 8.1, carbs: 1.9, fat: 4.8 },
    servings: [
      { id: 'half-block', label: 'half block', grams: 175, isEstimated: false },
      { id: 'cup-cubed', label: 'cup cubed', grams: 126, isEstimated: false },
    ],
  },
  {
    id: 'seed-ground-beef',
    name: 'Ground Beef',
    source: 'seed',
    per100g: { calories: 250, protein: 26, carbs: 0, fat: 15 },
    servings: [
      { id: 'patty', label: 'patty', grams: 113, isEstimated: false },
      { id: 'palm-portion', label: 'palm portion', grams: 100, isEstimated: false },
    ],
  },
  {
    id: 'seed-tuna',
    name: 'Tuna',
    source: 'seed',
    per100g: { calories: 132, protein: 28, carbs: 0, fat: 1.3 },
    servings: [
      { id: 'can-drained', label: 'can drained', grams: 142, isEstimated: false },
      { id: 'pouch', label: 'pouch', grams: 74, isEstimated: false },
    ],
  },
  {
    id: 'seed-whole-wheat-bread',
    name: 'Whole Wheat Bread',
    source: 'seed',
    per100g: { calories: 247, protein: 13, carbs: 41.3, fat: 3.4 },
    servings: [{ id: 'slice', label: 'slice', grams: 28, isEstimated: false }],
  },
  {
    id: 'seed-almond-butter',
    name: 'Almond Butter',
    source: 'seed',
    per100g: { calories: 614, protein: 21, carbs: 18.8, fat: 55.5 },
    servings: [{ id: 'tbsp', label: 'tbsp', grams: 16, isEstimated: false }],
  },
  {
    id: 'seed-cheddar-cheese',
    name: 'Cheddar Cheese',
    source: 'seed',
    per100g: { calories: 403, protein: 24.9, carbs: 1.3, fat: 33.1 },
    servings: [
      { id: 'slice', label: 'slice', grams: 28, isEstimated: false },
      { id: 'quarter-cup-shredded', label: '1/4 cup shredded', grams: 28, isEstimated: false },
    ],
  },
  {
    id: 'seed-olive-oil',
    name: 'Olive Oil',
    source: 'seed',
    per100g: { calories: 884, protein: 0, carbs: 0, fat: 100 },
    servings: [
      { id: 'tbsp', label: 'tbsp', grams: 14, isEstimated: false },
      { id: 'tsp', label: 'tsp', grams: 5, isEstimated: false },
    ],
  },
  {
    id: 'seed-milk',
    name: 'Milk',
    source: 'seed',
    per100g: { calories: 61, protein: 3.2, carbs: 4.8, fat: 3.3 },
    servings: [{ id: 'cup', label: 'cup', grams: 244, isEstimated: false }],
  },
  {
    id: 'seed-whey-protein',
    name: 'Whey Protein',
    source: 'seed',
    per100g: { calories: 400, protein: 80, carbs: 8, fat: 5 },
    servings: [{ id: 'scoop', label: 'scoop', grams: 30, isEstimated: false }],
  },
  {
    id: 'seed-spinach',
    name: 'Spinach',
    source: 'seed',
    per100g: { calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4 },
    servings: [
      { id: 'cup-raw', label: 'cup raw', grams: 30, isEstimated: false },
      { id: 'handful', label: 'handful', grams: 25, isEstimated: false },
    ],
  },
  {
    id: 'seed-pasta',
    name: 'Pasta',
    source: 'seed',
    per100g: { calories: 131, protein: 5, carbs: 25, fat: 1.1 },
    servings: [
      { id: 'cup-cooked', label: 'cup cooked', grams: 140, isEstimated: false },
      { id: 'bowl', label: 'bowl', grams: 220, isEstimated: false },
    ],
  },
  {
    id: 'seed-black-beans',
    name: 'Black Beans',
    source: 'seed',
    per100g: { calories: 132, protein: 8.9, carbs: 23.7, fat: 0.5 },
    servings: [
      { id: 'half-cup', label: '1/2 cup', grams: 86, isEstimated: false },
      { id: 'cup', label: 'cup', grams: 172, isEstimated: false },
    ],
  },
  {
    id: 'seed-strawberries',
    name: 'Strawberries',
    source: 'seed',
    per100g: { calories: 32, protein: 0.7, carbs: 7.7, fat: 0.3 },
    servings: [
      { id: 'cup-halves', label: 'cup halves', grams: 152, isEstimated: false },
      { id: 'medium-berry', label: 'medium berry', grams: 12, isEstimated: false },
    ],
  },
];
