import {
  createEmptyDailyLog,
  DEFAULT_USER_PROFILE,
} from './healthRepository';
import { InMemoryHealthRepository } from './inMemoryHealthRepository';
import { LocalStorageHealthRepository } from './localStorageHealthRepository';
import type { FoodItem } from '../types/food';
import type { DailyLog, UserProfile } from '../types/health';

function createMockStorage(initial: Record<string, string> = {}): Storage {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

const sampleFood: FoodItem = {
  id: 'custom-chicken',
  name: 'Grilled Chicken Breast',
  brand: 'Home',
  source: 'custom',
  per100g: {
    calories: 165,
    protein: 31,
    carbs: 0,
    fat: 3.6,
  },
};

describe('LocalStorageHealthRepository', () => {
  it('returns defaults when storage is empty', () => {
    const storage = createMockStorage();
    const repo = new LocalStorageHealthRepository(storage);

    expect(repo.getProfile()).toEqual(DEFAULT_USER_PROFILE);
    expect(repo.getDailyLog('2026-01-03')).toEqual(createEmptyDailyLog('2026-01-03'));
    expect(repo.getCustomFoods()).toEqual([]);
  });

  it('round-trips profile, daily log, and custom foods under versioned joof_v2_* keys', () => {
    const storage = createMockStorage();
    const repo = new LocalStorageHealthRepository(storage);

    const profile: UserProfile = {
      ...DEFAULT_USER_PROFILE,
      name: 'Alex',
      weightKg: 74.5,
      customTargetCalories: 1950,
    };
    const log: DailyLog = {
      dateKey: '2026-01-03',
      waterMl: 1750,
      weightKg: 74.2,
      exerciseCalories: 320,
      meals: {
        breakfast: [
          {
            id: 'entry-1',
            foodId: 'seed-oats',
            name: 'Rolled Oats',
            grams: 80,
            nutrition: { calories: 311, protein: 13.5, carbs: 53, fat: 5.5 },
            loggedAt: '2026-01-03T08:00:00.000Z',
          },
        ],
        lunch: [],
        dinner: [],
        snacks: [],
      },
    };

    expect(repo.saveProfile(profile)).toEqual({ ok: true });
    expect(repo.saveDailyLog('2026-01-03', log)).toEqual({ ok: true });
    expect(repo.saveCustomFood(sampleFood)).toEqual({ ok: true });

    expect(storage.getItem('joof_v2_profile')).not.toBeNull();
    expect(storage.getItem('joof_v2_log_2026-01-03')).not.toBeNull();
    expect(storage.getItem('joof_v2_custom_foods')).not.toBeNull();

    expect(repo.getProfile()).toEqual(profile);
    expect(repo.getDailyLog('2026-01-03')).toEqual(log);
    expect(repo.getCustomFoods()).toEqual([sampleFood]);
  });

  it('replaces existing custom food with the same id without creating duplicates', () => {
    const storage = createMockStorage();
    const repo = new LocalStorageHealthRepository(storage);

    repo.saveCustomFood(sampleFood);
    const updatedFood: FoodItem = {
      ...sampleFood,
      name: 'Grilled Chicken Breast (Updated)',
      per100g: { calories: 170, protein: 32, carbs: 0, fat: 3.5 },
    };
    repo.saveCustomFood(updatedFood);

    const foods = repo.getCustomFoods();
    expect(foods).toHaveLength(1);
    expect(foods[0]).toEqual(updatedFood);
  });

  it('recovers safely to defaults when stored JSON is corrupted or has an invalid shape', () => {
    const storage = createMockStorage({
      joof_v2_profile: '{not-valid-json',
      'joof_v2_log_2026-01-03': '<<<broken',
      joof_v2_custom_foods: '{"not":"an-array"}',
    });
    const repo = new LocalStorageHealthRepository(storage);

    expect(repo.getProfile()).toEqual(DEFAULT_USER_PROFILE);
    expect(repo.getDailyLog('2026-01-03')).toEqual(createEmptyDailyLog('2026-01-03'));
    expect(repo.getCustomFoods()).toEqual([]);
  });

  it('merges partial stored profile and partial daily log meals with safe defaults', () => {
    const storage = createMockStorage({
      joof_v2_profile: JSON.stringify({ name: 'Joofie', weightKg: 68 }),
      'joof_v2_log_2026-01-03': JSON.stringify({
        waterMl: 500,
        meals: {
          lunch: [
            {
              id: 'entry-lunch',
              foodId: 'custom-chicken',
              name: 'Grilled Chicken Breast',
              grams: 150,
              nutrition: { calories: 248, protein: 46.5, carbs: 0, fat: 5.4 },
              loggedAt: '2026-01-03T12:30:00.000Z',
            },
          ],
        },
      }),
    });
    const repo = new LocalStorageHealthRepository(storage);

    expect(repo.getProfile()).toEqual({
      ...DEFAULT_USER_PROFILE,
      name: 'Joofie',
      weightKg: 68,
    });

    const log = repo.getDailyLog('2026-01-03');
    expect(log.dateKey).toBe('2026-01-03');
    expect(log.waterMl).toBe(500);
    expect(log.exerciseCalories).toBe(0);
    expect(log.meals.breakfast).toEqual([]);
    expect(log.meals.lunch).toHaveLength(1);
    expect(log.meals.dinner).toEqual([]);
    expect(log.meals.snacks).toEqual([]);
  });

  it('returns quota_exceeded without throwing when setItem throws QuotaExceededError', () => {
    const storage = createMockStorage();
    const quotaError = new DOMException('Quota exceeded', 'QuotaExceededError');
    storage.setItem = () => {
      throw quotaError;
    };
    const repo = new LocalStorageHealthRepository(storage);

    expect(repo.saveProfile(DEFAULT_USER_PROFILE)).toEqual({
      ok: false,
      error: 'quota_exceeded',
    });
    expect(repo.saveDailyLog('2026-01-03', createEmptyDailyLog('2026-01-03'))).toEqual({
      ok: false,
      error: 'quota_exceeded',
    });
    expect(repo.saveCustomFood(sampleFood)).toEqual({
      ok: false,
      error: 'quota_exceeded',
    });
  });

  it('returns quota_exceeded for legacy error code 22 and storage_error for other write failures', () => {
    const legacyQuotaStorage = createMockStorage();
    legacyQuotaStorage.setItem = () => {
      throw { code: 22 };
    };
    const legacyRepo = new LocalStorageHealthRepository(legacyQuotaStorage);
    expect(legacyRepo.saveProfile(DEFAULT_USER_PROFILE)).toEqual({
      ok: false,
      error: 'quota_exceeded',
    });

    const genericErrorStorage = createMockStorage();
    genericErrorStorage.setItem = () => {
      throw new Error('SecurityError');
    };
    const genericRepo = new LocalStorageHealthRepository(genericErrorStorage);
    expect(genericRepo.saveProfile(DEFAULT_USER_PROFILE)).toEqual({
      ok: false,
      error: 'storage_error',
    });
  });

  it('returns 7 recent logs in chronological order across year boundaries', () => {
    const storage = createMockStorage();
    const repo = new LocalStorageHealthRepository(storage);

    const savedLog: DailyLog = {
      ...createEmptyDailyLog('2025-12-31'),
      waterMl: 2000,
    };
    repo.saveDailyLog('2025-12-31', savedLog);

    const logs = repo.getRecentLogs('2026-01-03', 7);
    expect(logs.map((item) => item.dateKey)).toEqual([
      '2025-12-28',
      '2025-12-29',
      '2025-12-30',
      '2025-12-31',
      '2026-01-01',
      '2026-01-02',
      '2026-01-03',
    ]);
    expect(logs[3].waterMl).toBe(2000);
    expect(logs[0].waterMl).toBe(0);
  });

  it('filters tampered meal array entries cleanly without throwing', () => {
    const validEntry = {
      id: 'entry-valid',
      foodId: 'seed-oats',
      name: 'Rolled Oats',
      grams: 80,
      nutrition: { calories: 311, protein: 13.5, carbs: 53, fat: 5.5 },
      loggedAt: '2026-01-03T08:00:00.000Z',
    };
    const storage = createMockStorage({
      'joof_v2_log_2026-01-03': JSON.stringify({
        waterMl: 500,
        exerciseCalories: 100,
        meals: {
          breakfast: [
            null,
            { id: 'bad', name: 'x' },
            { ...validEntry, id: 'bad-grams-neg', grams: -50 },
            { ...validEntry, id: 'bad-grams-huge', grams: 10001 },
            {
              ...validEntry,
              id: 'bad-nutrition',
              nutrition: { calories: -10, protein: 1, carbs: 1, fat: 1 },
            },
            validEntry,
          ],
          lunch: ['not-an-object', 42],
          dinner: [],
          snacks: [],
        },
      }),
    });
    const repo = new LocalStorageHealthRepository(storage);

    const log = repo.getDailyLog('2026-01-03');
    expect(log.meals.breakfast).toEqual([validEntry]);
    expect(log.meals.lunch).toEqual([]);
  });

  it('sanitizes tampered custom foods with non-numeric macros, non-string brand, or forged source', () => {
    const storage = createMockStorage({
      joof_v2_custom_foods: JSON.stringify([
        null,
        { id: '', name: 'Empty id', per100g: { calories: 100, protein: 10, carbs: 10, fat: 2 } },
        {
          id: 'custom-1',
          name: 'Tampered Bar',
          brand: 123,
          source: 'usda',
          per100g: { calories: 'bad', protein: -5, carbs: 250000, fat: 12.5 },
        },
      ]),
    });
    const repo = new LocalStorageHealthRepository(storage);

    const foods = repo.getCustomFoods();
    expect(foods).toHaveLength(1);
    expect(foods[0]).toEqual({
      id: 'custom-1',
      name: 'Tampered Bar',
      source: 'custom',
      per100g: {
        calories: 0,
        protein: 0,
        carbs: 100000,
        fat: 12.5,
      },
    });
    expect(foods[0].brand).toBeUndefined();
  });

  it('falls back to safe clamped or default values for negative and out-of-range profile and daily log numbers', () => {
    const storage = createMockStorage({
      joof_v2_profile: JSON.stringify({
        name: '   ',
        age: -5,
        heightCm: 500,
        weightKg: -70,
        waterTargetMl: 999999,
        customTargetCalories: -100,
      }),
      'joof_v2_log_2026-01-03': JSON.stringify({
        waterMl: -500,
        exerciseCalories: -250,
        weightKg: -65,
        meals: {},
      }),
      'joof_v2_log_2026-01-04': JSON.stringify({
        waterMl: 999999,
        exerciseCalories: 999999,
        weightKg: 999,
        meals: {},
      }),
    });
    const repo = new LocalStorageHealthRepository(storage);

    const profile = repo.getProfile();
    expect(profile.name).toBe(DEFAULT_USER_PROFILE.name);
    expect(profile.age).toBe(DEFAULT_USER_PROFILE.age);
    expect(profile.heightCm).toBe(DEFAULT_USER_PROFILE.heightCm);
    expect(profile.weightKg).toBe(DEFAULT_USER_PROFILE.weightKg);
    expect(profile.waterTargetMl).toBe(DEFAULT_USER_PROFILE.waterTargetMl);
    expect(profile.customTargetCalories).toBeUndefined();

    const negLog = repo.getDailyLog('2026-01-03');
    expect(negLog.waterMl).toBe(0);
    expect(negLog.exerciseCalories).toBe(0);
    expect(negLog.weightKg).toBeUndefined();

    const hugeLog = repo.getDailyLog('2026-01-04');
    expect(hugeLog.waterMl).toBe(50000);
    expect(hugeLog.exerciseCalories).toBe(20000);
    expect(hugeLog.weightKg).toBeUndefined();
  });

  it('prunes daily logs older than 30 days while preserving logs within the 30-day window and non-log keys', () => {
    const storage = createMockStorage({
      joof_v2_profile: JSON.stringify(DEFAULT_USER_PROFILE),
      joof_v2_custom_foods: JSON.stringify([sampleFood]),
      other_app_key: 'keep-me',
      'joof_v2_log_2026-10-15': JSON.stringify(createEmptyDailyLog('2026-10-15')),
      'joof_v2_log_2026-10-31': JSON.stringify(createEmptyDailyLog('2026-10-31')),
      'joof_v2_log_2026-11-01': JSON.stringify(createEmptyDailyLog('2026-11-01')),
      'joof_v2_log_2026-11-30': JSON.stringify(createEmptyDailyLog('2026-11-30')),
    });
    const repo = new LocalStorageHealthRepository(storage);

    repo.pruneExpiredLogs('2026-11-30');

    expect(storage.getItem('joof_v2_log_2026-10-15')).toBeNull();
    expect(storage.getItem('joof_v2_log_2026-10-31')).toBeNull();
    expect(storage.getItem('joof_v2_log_2026-11-01')).not.toBeNull();
    expect(storage.getItem('joof_v2_log_2026-11-30')).not.toBeNull();
    expect(storage.getItem('joof_v2_profile')).not.toBeNull();
    expect(storage.getItem('joof_v2_custom_foods')).not.toBeNull();
    expect(storage.getItem('other_app_key')).toBe('keep-me');
  });

  it('automatically prunes expired logs on saveDailyLog without breaking saves when pruning throws', () => {
    const storage = createMockStorage({
      'joof_v2_log_2020-01-01': JSON.stringify(createEmptyDailyLog('2020-01-01')),
    });
    const repo = new LocalStorageHealthRepository(storage);

    const todayLog = createEmptyDailyLog('2026-11-30');
    expect(repo.saveDailyLog('2026-11-30', todayLog)).toEqual({ ok: true });
    expect(storage.getItem('joof_v2_log_2020-01-01')).toBeNull();
    expect(storage.getItem('joof_v2_log_2026-11-30')).not.toBeNull();

    const throwingPruneStorage = createMockStorage();
    throwingPruneStorage.key = () => {
      throw new Error('Storage read error');
    };
    const safeRepo = new LocalStorageHealthRepository(throwingPruneStorage);
    expect(safeRepo.saveDailyLog('2026-11-30', todayLog)).toEqual({ ok: true });
  });

  it('persists valid portion on logged items, preserves legacy gram-only items, and strips malformed portion', () => {
    const validPortionEntry = {
      id: 'entry-portion',
      foodId: 'seed-white-rice',
      name: 'White Rice',
      grams: 158,
      nutrition: { calories: 205, protein: 4.3, carbs: 44.6, fat: 0.5 },
      loggedAt: '2026-01-03T12:00:00.000Z',
      portion: {
        quantity: 1,
        unitLabel: 'cup cooked',
        gramsPerUnit: 158,
        isEstimated: false,
      },
    };
    const legacyEntry = {
      id: 'entry-legacy',
      foodId: 'seed-egg',
      name: 'Egg',
      grams: 100,
      nutrition: { calories: 155, protein: 12.6, carbs: 1.1, fat: 10.6 },
      loggedAt: '2026-01-03T08:00:00.000Z',
    };
    const malformedPortionEntry = {
      id: 'entry-bad-portion',
      foodId: 'seed-banana',
      name: 'Banana',
      grams: 118,
      nutrition: { calories: 105, protein: 1.3, carbs: 26.9, fat: 0.4 },
      loggedAt: '2026-01-03T10:00:00.000Z',
      portion: {
        quantity: -2,
        unitLabel: '',
        gramsPerUnit: 'bad',
        isEstimated: 'nope',
      },
    };

    const storage = createMockStorage({
      'joof_v2_log_2026-01-03': JSON.stringify({
        waterMl: 0,
        exerciseCalories: 0,
        meals: {
          breakfast: [legacyEntry, malformedPortionEntry],
          lunch: [validPortionEntry],
          dinner: [],
          snacks: [],
        },
      }),
    });
    const repo = new LocalStorageHealthRepository(storage);
    const log = repo.getDailyLog('2026-01-03');

    expect(log.meals.lunch).toEqual([validPortionEntry]);
    expect(log.meals.breakfast).toHaveLength(2);
    expect(log.meals.breakfast[0]).toEqual(legacyEntry);
    expect(log.meals.breakfast[1]).toEqual({
      id: 'entry-bad-portion',
      foodId: 'seed-banana',
      name: 'Banana',
      grams: 118,
      nutrition: { calories: 105, protein: 1.3, carbs: 26.9, fat: 0.4 },
      loggedAt: '2026-01-03T10:00:00.000Z',
    });
    expect(log.meals.breakfast[1].portion).toBeUndefined();
  });

  it('persists valid servings on custom foods and strips malformed servings safely', () => {
    const storage = createMockStorage({
      joof_v2_custom_foods: JSON.stringify([
        {
          id: 'custom-with-servings',
          name: 'Protein Shake',
          source: 'custom',
          per100g: { calories: 400, protein: 80, carbs: 10, fat: 5 },
          servings: [
            { id: 'scoop', label: 'scoop', grams: 30, isEstimated: false },
            { id: '', label: 'bad', grams: -5, isEstimated: false },
            null,
          ],
        },
        {
          id: 'custom-bad-servings',
          name: 'Plain Bar',
          source: 'custom',
          per100g: { calories: 200, protein: 20, carbs: 20, fat: 5 },
          servings: 'not-an-array',
        },
      ]),
    });
    const repo = new LocalStorageHealthRepository(storage);
    const foods = repo.getCustomFoods();

    expect(foods).toHaveLength(2);
    expect(foods[0].servings).toEqual([
      { id: 'scoop', label: 'scoop', grams: 30, isEstimated: false },
    ]);
    expect(foods[1].servings).toBeUndefined();
  });
});

describe('InMemoryHealthRepository', () => {
  it('supports seeded state, defensive copies, and simulated write failures', () => {
    const repo = new InMemoryHealthRepository({
      initialProfile: { ...DEFAULT_USER_PROFILE, name: 'Seeded' },
      initialLogs: {
        '2026-01-03': { ...createEmptyDailyLog('2026-01-03'), waterMl: 1000 },
      },
      initialCustomFoods: [sampleFood],
    });

    const profileCopy = repo.getProfile();
    profileCopy.name = 'MutatedOutside';
    expect(repo.getProfile().name).toBe('Seeded');

    const logCopy = repo.getDailyLog('2026-01-03');
    logCopy.waterMl = 9999;
    logCopy.meals.breakfast.push({
      id: 'mutated',
      foodId: 'x',
      name: 'x',
      grams: 10,
      nutrition: { calories: 10, protein: 1, carbs: 1, fat: 1 },
      loggedAt: '2026-01-03T00:00:00.000Z',
    });
    expect(repo.getDailyLog('2026-01-03').waterMl).toBe(1000);
    expect(repo.getDailyLog('2026-01-03').meals.breakfast).toEqual([]);

    const failingRepo = new InMemoryHealthRepository({
      failWritesWith: 'quota_exceeded',
    });
    expect(failingRepo.saveProfile(DEFAULT_USER_PROFILE)).toEqual({
      ok: false,
      error: 'quota_exceeded',
    });
    expect(failingRepo.saveDailyLog('2026-01-03', createEmptyDailyLog('2026-01-03'))).toEqual({
      ok: false,
      error: 'quota_exceeded',
    });
    expect(failingRepo.saveCustomFood(sampleFood)).toEqual({
      ok: false,
      error: 'quota_exceeded',
    });
  });
});
