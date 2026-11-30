import { getRecentDateKeys } from '../domain/date';
import type { FoodItem, LoggedFoodItem } from '../types/food';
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    return false;
  }
  const maybeError = err as { name?: unknown; code?: unknown };
  return maybeError.name === 'QuotaExceededError' || maybeError.code === 22;
}

function toLoggedFoodArray(value: unknown): LoggedFoodItem[] {
  return Array.isArray(value) ? (value as LoggedFoodItem[]) : [];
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

    const merged: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      ...(typeof parsed.name === 'string' ? { name: parsed.name } : {}),
      ...(typeof parsed.age === 'number' && Number.isFinite(parsed.age) ? { age: parsed.age } : {}),
      ...(parsed.sex === 'male' || parsed.sex === 'female' ? { sex: parsed.sex } : {}),
      ...(typeof parsed.heightCm === 'number' && Number.isFinite(parsed.heightCm)
        ? { heightCm: parsed.heightCm }
        : {}),
      ...(typeof parsed.weightKg === 'number' && Number.isFinite(parsed.weightKg)
        ? { weightKg: parsed.weightKg }
        : {}),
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
      ...(typeof parsed.waterTargetMl === 'number' && Number.isFinite(parsed.waterTargetMl)
        ? { waterTargetMl: parsed.waterTargetMl }
        : {}),
    };

    if (
      typeof parsed.customTargetCalories === 'number' &&
      Number.isFinite(parsed.customTargetCalories)
    ) {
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
      waterMl:
        typeof parsed.waterMl === 'number' && Number.isFinite(parsed.waterMl)
          ? parsed.waterMl
          : 0,
      exerciseCalories:
        typeof parsed.exerciseCalories === 'number' && Number.isFinite(parsed.exerciseCalories)
          ? parsed.exerciseCalories
          : 0,
      meals: normalizeMeals(parsed.meals),
    };

    if (typeof parsed.weightKg === 'number' && Number.isFinite(parsed.weightKg)) {
      log.weightKg = parsed.weightKg;
    }

    return log;
  }

  saveDailyLog(dateKey: string, log: DailyLog): SaveResult {
    return this.writeJson(`${LOG_KEY_PREFIX}${dateKey}`, { ...log, dateKey });
  }

  getRecentLogs(endDateKey: string, days: number): DailyLog[] {
    return getRecentDateKeys(endDateKey, days).map((dateKey) => this.getDailyLog(dateKey));
  }

  getCustomFoods(): FoodItem[] {
    const parsed = this.readJson(CUSTOM_FOODS_KEY);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is FoodItem =>
        isRecord(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        isRecord(item.per100g),
    );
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
