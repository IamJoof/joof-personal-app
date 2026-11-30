import {
  getEarliestHistoryDateKey,
  getRecentDateKeys,
  getTodayDateKey,
} from '../domain/date';
import type { FoodItem, LoggedFoodItem, LoggedPortion, ServingOption } from '../types/food';
import type { DailyLog, DailyMeals, UserProfile } from '../types/health';
import {
  createEmptyDailyLog,
  DEFAULT_USER_PROFILE,
  type HealthRepository,
  type SaveResult,
} from './healthRepository';

const PROFILE_KEY = 'joof_v2_profile';
const LOG_KEY_PREFIX = 'joof_v2_log_';
const CUSTOM_FOODS_KEY = 'joof_v2_custom_foods';

const MAX_NAME_LENGTH = 100;
const MAX_AGE = 150;
const MAX_HEIGHT_CM = 300;
const MAX_WEIGHT_KG = 500;
const MAX_WATER_ML = 50000;
const MAX_CALORIES = 20000;
const MAX_GRAMS = 10000;
const MAX_MACRO_PER_100G = 100000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isNonNegativeFinite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isPositiveInRange(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= max;
}

function clampNonNegative(value: unknown, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }
  return Math.min(Math.max(value, 0), max);
}

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    return false;
  }
  const maybeError = err as { name?: unknown; code?: unknown };
  return maybeError.name === 'QuotaExceededError' || maybeError.code === 22;
}

function sanitizeLoggedPortion(value: unknown): LoggedPortion | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  if (
    !isPositiveInRange(value.quantity, MAX_GRAMS) ||
    !isPositiveInRange(value.gramsPerUnit, MAX_GRAMS) ||
    !isNonEmptyString(value.unitLabel) ||
    typeof value.isEstimated !== 'boolean'
  ) {
    return undefined;
  }
  return {
    quantity: value.quantity,
    unitLabel: value.unitLabel.trim(),
    gramsPerUnit: value.gramsPerUnit,
    isEstimated: value.isEstimated,
  };
}

function sanitizeServingOption(value: unknown): ServingOption | null {
  if (!isRecord(value)) {
    return null;
  }
  if (
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.label) ||
    !isPositiveInRange(value.grams, MAX_GRAMS) ||
    typeof value.isEstimated !== 'boolean'
  ) {
    return null;
  }
  return {
    id: value.id.trim(),
    label: value.label.trim(),
    grams: value.grams,
    isEstimated: value.isEstimated,
  };
}

function sanitizeLoggedFoodItem(value: unknown): LoggedFoodItem | null {
  if (!isRecord(value)) {
    return null;
  }
  if (
    !isNonEmptyString(value.id) ||
    !isNonEmptyString(value.foodId) ||
    !isNonEmptyString(value.name) ||
    !isPositiveInRange(value.grams, MAX_GRAMS)
  ) {
    return null;
  }
  if (!isRecord(value.nutrition)) {
    return null;
  }
  if (
    !isNonNegativeFinite(value.nutrition.calories) ||
    !isNonNegativeFinite(value.nutrition.protein) ||
    !isNonNegativeFinite(value.nutrition.carbs) ||
    !isNonNegativeFinite(value.nutrition.fat)
  ) {
    return null;
  }

  const sanitized: LoggedFoodItem = {
    id: value.id,
    foodId: value.foodId,
    name: value.name,
    grams: value.grams,
    nutrition: {
      calories: value.nutrition.calories,
      protein: value.nutrition.protein,
      carbs: value.nutrition.carbs,
      fat: value.nutrition.fat,
    },
    loggedAt: typeof value.loggedAt === 'string' ? value.loggedAt : '',
  };

  const portion = sanitizeLoggedPortion(value.portion);
  if (portion) {
    sanitized.portion = portion;
  }

  return sanitized;
}

function toLoggedFoodArray(value: unknown): LoggedFoodItem[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .map(sanitizeLoggedFoodItem)
    .filter((item): item is LoggedFoodItem => item !== null);
}

function sanitizeCustomFood(item: unknown): FoodItem | null {
  if (
    !isRecord(item) ||
    !isNonEmptyString(item.id) ||
    !isNonEmptyString(item.name) ||
    !isRecord(item.per100g)
  ) {
    return null;
  }

  const sanitized: FoodItem = {
    id: item.id,
    name: item.name,
    source: 'custom',
    per100g: {
      calories: clampNonNegative(item.per100g.calories, MAX_MACRO_PER_100G),
      protein: clampNonNegative(item.per100g.protein, MAX_MACRO_PER_100G),
      carbs: clampNonNegative(item.per100g.carbs, MAX_MACRO_PER_100G),
      fat: clampNonNegative(item.per100g.fat, MAX_MACRO_PER_100G),
    },
  };

  if (typeof item.brand === 'string') {
    sanitized.brand = item.brand;
  }

  if (Array.isArray(item.servings)) {
    const validServings = item.servings
      .map(sanitizeServingOption)
      .filter((serving): serving is ServingOption => serving !== null);
    if (validServings.length > 0) {
      sanitized.servings = validServings;
    }
  }

  return sanitized;
}

function normalizeMeals(value: unknown): DailyMeals {
  if (!isRecord(value)) {
    return { breakfast: [], lunch: [], dinner: [], snacks: [] };
  }
  return {
    breakfast: toLoggedFoodArray(value.breakfast),
    lunch: toLoggedFoodArray(value.lunch),
    dinner: toLoggedFoodArray(value.dinner),
    snacks: toLoggedFoodArray(value.snacks),
  };
}

export class LocalStorageHealthRepository implements HealthRepository {
  private readonly storage: Storage;

  constructor(storage: Storage = window.localStorage) {
    this.storage = storage;
  }

  getProfile(): UserProfile {
    const parsed = this.readJson(PROFILE_KEY);
    if (!isRecord(parsed)) {
      return { ...DEFAULT_USER_PROFILE };
    }

    const trimmedName =
      typeof parsed.name === 'string' ? parsed.name.trim().slice(0, MAX_NAME_LENGTH) : '';

    const merged: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      ...(trimmedName.length > 0 ? { name: trimmedName } : {}),
      ...(isPositiveInRange(parsed.age, MAX_AGE) ? { age: parsed.age } : {}),
      ...(parsed.sex === 'male' || parsed.sex === 'female' ? { sex: parsed.sex } : {}),
      ...(isPositiveInRange(parsed.heightCm, MAX_HEIGHT_CM) ? { heightCm: parsed.heightCm } : {}),
      ...(isPositiveInRange(parsed.weightKg, MAX_WEIGHT_KG) ? { weightKg: parsed.weightKg } : {}),
      ...(parsed.activityLevel === 'sedentary' ||
      parsed.activityLevel === 'light' ||
      parsed.activityLevel === 'moderate' ||
      parsed.activityLevel === 'active' ||
      parsed.activityLevel === 'very_active'
        ? { activityLevel: parsed.activityLevel }
        : {}),
      ...(parsed.goalType === 'lose' ||
      parsed.goalType === 'maintain' ||
      parsed.goalType === 'gain'
        ? { goalType: parsed.goalType }
        : {}),
      ...(isPositiveInRange(parsed.waterTargetMl, MAX_WATER_ML)
        ? { waterTargetMl: parsed.waterTargetMl }
        : {}),
    };

    if (isPositiveInRange(parsed.customTargetCalories, MAX_CALORIES)) {
      merged.customTargetCalories = parsed.customTargetCalories;
    }

    return merged;
  }

  saveProfile(profile: UserProfile): SaveResult {
    return this.writeJson(PROFILE_KEY, profile);
  }

  getDailyLog(dateKey: string): DailyLog {
    const parsed = this.readJson(`${LOG_KEY_PREFIX}${dateKey}`);
    if (!isRecord(parsed)) {
      return createEmptyDailyLog(dateKey);
    }

    const log: DailyLog = {
      dateKey,
      waterMl: clampNonNegative(parsed.waterMl, MAX_WATER_ML),
      exerciseCalories: clampNonNegative(parsed.exerciseCalories, MAX_CALORIES),
      meals: normalizeMeals(parsed.meals),
    };

    if (isPositiveInRange(parsed.weightKg, MAX_WEIGHT_KG)) {
      log.weightKg = parsed.weightKg;
    }

    return log;
  }

  saveDailyLog(dateKey: string, log: DailyLog): SaveResult {
    this.pruneExpiredLogs();
    return this.writeJson(`${LOG_KEY_PREFIX}${dateKey}`, { ...log, dateKey });
  }

  pruneExpiredLogs(todayDateKey: string = getTodayDateKey()): void {
    try {
      const earliestDateKey = getEarliestHistoryDateKey(todayDateKey);
      const expiredKeys: string[] = [];

      for (let index = 0; index < this.storage.length; index += 1) {
        const key = this.storage.key(index);
        if (!key || !key.startsWith(LOG_KEY_PREFIX)) {
          continue;
        }
        const dateKey = key.slice(LOG_KEY_PREFIX.length);
        if (dateKey < earliestDateKey) {
          expiredKeys.push(key);
        }
      }

      for (const key of expiredKeys) {
        this.storage.removeItem(key);
      }
    } catch {
      // Ignore storage errors during background pruning so reads/writes stay resilient
    }
  }

  getRecentLogs(endDateKey: string, days: number): DailyLog[] {
    return getRecentDateKeys(endDateKey, days).map((dateKey) => this.getDailyLog(dateKey));
  }

  getCustomFoods(): FoodItem[] {
    const parsed = this.readJson(CUSTOM_FOODS_KEY);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .map(sanitizeCustomFood)
      .filter((item): item is FoodItem => item !== null);
  }

  saveCustomFood(food: FoodItem): SaveResult {
    const existing = this.getCustomFoods();
    const index = existing.findIndex((item) => item.id === food.id);
    const updated =
      index >= 0
        ? [...existing.slice(0, index), food, ...existing.slice(index + 1)]
        : [...existing, food];
    return this.writeJson(CUSTOM_FOODS_KEY, updated);
  }

  private readJson(key: string): unknown {
    try {
      const raw = this.storage.getItem(key);
      if (raw === null) {
        return null;
      }
      return JSON.parse(raw) as unknown;
    } catch {
      return null;
    }
  }

  private writeJson(key: string, value: unknown): SaveResult {
    try {
      this.storage.setItem(key, JSON.stringify(value));
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: isQuotaExceededError(err) ? 'quota_exceeded' : 'storage_error',
      };
    }
  }
}
