import { getRecentDateKeys } from '../domain/date';
import type { FoodItem, LoggedFoodItem } from '../types/food';
import type { DailyLog, UserProfile } from '../types/health';
import {
  createEmptyDailyLog,
  DEFAULT_USER_PROFILE,
  type HealthRepository,
  type SaveResult,
} from './healthRepository';

export interface InMemoryHealthRepositoryOptions {
  initialProfile?: UserProfile;
  initialLogs?: Record<string, DailyLog>;
  initialCustomFoods?: FoodItem[];
  failWritesWith?: 'quota_exceeded' | 'storage_error';
}

function cloneProfile(profile: UserProfile): UserProfile {
  return { ...profile };
}

function cloneLoggedItem(item: LoggedFoodItem): LoggedFoodItem {
  return {
    ...item,
    nutrition: { ...item.nutrition },
    ...(item.portion ? { portion: { ...item.portion } } : {}),
  };
}

function cloneDailyLog(log: DailyLog): DailyLog {
  return {
    ...log,
    meals: {
      breakfast: log.meals.breakfast.map(cloneLoggedItem),
      lunch: log.meals.lunch.map(cloneLoggedItem),
      dinner: log.meals.dinner.map(cloneLoggedItem),
      snacks: log.meals.snacks.map(cloneLoggedItem),
    },
  };
}

function cloneFoodItem(food: FoodItem): FoodItem {
  return {
    ...food,
    per100g: { ...food.per100g },
    ...(food.servings ? { servings: food.servings.map((serving) => ({ ...serving })) } : {}),
  };
}

export class InMemoryHealthRepository implements HealthRepository {
  private profile: UserProfile;
  private readonly logs: Map<string, DailyLog>;
  private customFoods: FoodItem[];
  private readonly failWritesWith?: 'quota_exceeded' | 'storage_error';

  constructor(options: InMemoryHealthRepositoryOptions = {}) {
    this.profile = cloneProfile(options.initialProfile ?? DEFAULT_USER_PROFILE);
    this.logs = new Map<string, DailyLog>();
    if (options.initialLogs) {
      for (const [dateKey, log] of Object.entries(options.initialLogs)) {
        this.logs.set(dateKey, cloneDailyLog({ ...log, dateKey }));
      }
    }
    this.customFoods = (options.initialCustomFoods ?? []).map(cloneFoodItem);
    this.failWritesWith = options.failWritesWith;
  }

  getProfile(): UserProfile {
    return cloneProfile(this.profile);
  }

  saveProfile(profile: UserProfile): SaveResult {
    if (this.failWritesWith) {
      return { ok: false, error: this.failWritesWith };
    }
    this.profile = cloneProfile(profile);
    return { ok: true };
  }

  getDailyLog(dateKey: string): DailyLog {
    const existing = this.logs.get(dateKey);
    return existing ? cloneDailyLog(existing) : createEmptyDailyLog(dateKey);
  }

  saveDailyLog(dateKey: string, log: DailyLog): SaveResult {
    if (this.failWritesWith) {
      return { ok: false, error: this.failWritesWith };
    }
    this.logs.set(dateKey, cloneDailyLog({ ...log, dateKey }));
    return { ok: true };
  }

  getRecentLogs(endDateKey: string, days: number): DailyLog[] {
    return getRecentDateKeys(endDateKey, days).map((dateKey) => this.getDailyLog(dateKey));
  }

  getCustomFoods(): FoodItem[] {
    return this.customFoods.map(cloneFoodItem);
  }

  saveCustomFood(food: FoodItem): SaveResult {
    if (this.failWritesWith) {
      return { ok: false, error: this.failWritesWith };
    }
    const cloned = cloneFoodItem(food);
    const index = this.customFoods.findIndex((item) => item.id === cloned.id);
    if (index >= 0) {
      this.customFoods[index] = cloned;
    } else {
      this.customFoods.push(cloned);
    }
    return { ok: true };
  }
}
