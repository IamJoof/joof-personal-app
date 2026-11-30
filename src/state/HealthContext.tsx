import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  getEarliestHistoryDateKey,
  getTodayDateKey,
  getWeekDateKeys,
  HISTORY_RETENTION_DAYS,
} from '../domain/date';
import { clampNonNegative, rescaleLoggedFoodByGrams } from '../domain/nutrition';
import type { HealthRepository, SaveResult } from '../repositories/healthRepository';
import type { FoodItem, LoggedFoodItem, LoggedPortion } from '../types/food';
import type { DailyLog, MealType, UserProfile } from '../types/health';

export interface HealthContextValue {
  profile: UserProfile;
  selectedDate: string;
  earliestHistoryDate: string;
  dailyLog: DailyLog;
  recentLogs: DailyLog[];
  historyLogs: DailyLog[];
  customFoods: FoodItem[];
  storageWarning: string | null;
  clearStorageWarning: () => void;
  setSelectedDate: (dateKey: string) => void;
  addMealItem: (meal: MealType, item: LoggedFoodItem) => void;
  updateMealItem: (
    meal: MealType,
    itemId: string,
    newGrams: number,
    newPortion?: LoggedPortion,
  ) => void;
  removeMealItem: (meal: MealType, itemId: string) => void;
  addWater: (deltaMl: number) => void;
  setWater: (waterMl: number) => void;
  setWeight: (weightKg: number | undefined) => void;
  setExerciseCalories: (calories: number) => void;
  updateProfile: (profile: UserProfile) => void;
  addCustomFood: (food: FoodItem) => void;
}

export interface HealthProviderProps {
  repository: HealthRepository;
  initialDateKey?: string;
  children: ReactNode;
}

const HealthContext = createContext<HealthContextValue | null>(null);

function formatStorageWarning(error: 'quota_exceeded' | 'storage_error'): string {
  if (error === 'quota_exceeded') {
    return 'Storage quota exceeded. Your latest changes could not be saved locally.';
  }
  return 'Unable to save your latest changes to local storage.';
}

export function HealthProvider({
  repository,
  initialDateKey,
  children,
}: HealthProviderProps) {
  const [resolvedInitialDate] = useState<string>(() => initialDateKey ?? getTodayDateKey());
  const earliestHistoryDate = useMemo(
    () => getEarliestHistoryDateKey(resolvedInitialDate),
    [resolvedInitialDate],
  );

  const [profile, setProfile] = useState<UserProfile>(() => repository.getProfile());
  const [selectedDate, setSelectedDateState] = useState<string>(resolvedInitialDate);
  const [dailyLog, setDailyLog] = useState<DailyLog>(() =>
    repository.getDailyLog(resolvedInitialDate),
  );
  const [customFoods, setCustomFoods] = useState<FoodItem[]>(() => repository.getCustomFoods());
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  const selectedDateRef = useRef(selectedDate);
  const dailyLogRef = useRef(dailyLog);

  const handleSaveResult = useCallback((result: SaveResult) => {
    if (!result.ok) {
      setStorageWarning(formatStorageWarning(result.error));
    }
  }, []);

  const clearStorageWarning = useCallback(() => {
    setStorageWarning(null);
  }, []);

  const commitDailyLog = useCallback(
    (updater: (current: DailyLog) => DailyLog) => {
      const targetDate = selectedDateRef.current;
      const nextLog = updater(dailyLogRef.current);
      const normalizedLog: DailyLog = { ...nextLog, dateKey: targetDate };

      dailyLogRef.current = normalizedLog;
      setDailyLog(normalizedLog);

      const result = repository.saveDailyLog(targetDate, normalizedLog);
      handleSaveResult(result);
    },
    [repository, handleSaveResult],
  );

  const setSelectedDate = useCallback(
    (dateKey: string) => {
      const clampedDateKey = dateKey < earliestHistoryDate ? earliestHistoryDate : dateKey;
      selectedDateRef.current = clampedDateKey;
      const nextLog = repository.getDailyLog(clampedDateKey);
      dailyLogRef.current = nextLog;
      setSelectedDateState(clampedDateKey);
      setDailyLog(nextLog);
    },
    [repository, earliestHistoryDate],
  );

  const addMealItem = useCallback(
    (meal: MealType, item: LoggedFoodItem) => {
      commitDailyLog((current) => ({
        ...current,
        meals: {
          ...current.meals,
          [meal]: [...current.meals[meal], item],
        },
      }));
    },
    [commitDailyLog],
  );

  const updateMealItem = useCallback(
    (meal: MealType, itemId: string, newGrams: number, newPortion?: LoggedPortion) => {
      if (!Number.isFinite(newGrams) || newGrams <= 0 || newGrams > 10000) {
        return;
      }

      commitDailyLog((current) => ({
        ...current,
        meals: {
          ...current.meals,
          [meal]: current.meals[meal].map((item) => {
            if (item.id !== itemId) {
              return item;
            }
            const rescaled = rescaleLoggedFoodByGrams(item, newGrams);
            return newPortion ? { ...rescaled, portion: newPortion } : rescaled;
          }),
        },
      }));
    },
    [commitDailyLog],
  );

  const removeMealItem = useCallback(
    (meal: MealType, itemId: string) => {
      commitDailyLog((current) => ({
        ...current,
        meals: {
          ...current.meals,
          [meal]: current.meals[meal].filter((item) => item.id !== itemId),
        },
      }));
    },
    [commitDailyLog],
  );

  const addWater = useCallback(
    (deltaMl: number) => {
      const safeDelta = Number.isFinite(deltaMl) ? deltaMl : 0;
      commitDailyLog((current) => ({
        ...current,
        waterMl: clampNonNegative(current.waterMl + safeDelta),
      }));
    },
    [commitDailyLog],
  );

  const setWater = useCallback(
    (waterMl: number) => {
      commitDailyLog((current) => ({
        ...current,
        waterMl: clampNonNegative(waterMl),
      }));
    },
    [commitDailyLog],
  );

  const setWeight = useCallback(
    (weightKg: number | undefined) => {
      if (weightKg === undefined) {
        commitDailyLog((current) => {
          const { weightKg: _removed, ...rest } = current;
          return rest;
        });
        return;
      }

      if (!Number.isFinite(weightKg) || weightKg <= 0) {
        return;
      }

      commitDailyLog((current) => ({
        ...current,
        weightKg,
      }));
    },
    [commitDailyLog],
  );

  const setExerciseCalories = useCallback(
    (calories: number) => {
      commitDailyLog((current) => ({
        ...current,
        exerciseCalories: clampNonNegative(calories),
      }));
    },
    [commitDailyLog],
  );

  const updateProfile = useCallback(
    (nextProfile: UserProfile) => {
      setProfile(nextProfile);
      const result = repository.saveProfile(nextProfile);
      handleSaveResult(result);
    },
    [repository, handleSaveResult],
  );

  const addCustomFood = useCallback(
    (food: FoodItem) => {
      setCustomFoods((prev) => {
        const index = prev.findIndex((existing) => existing.id === food.id);
        if (index >= 0) {
          const next = [...prev];
          next[index] = food;
          return next;
        }
        return [...prev, food];
      });

      const result = repository.saveCustomFood(food);
      handleSaveResult(result);
    },
    [repository, handleSaveResult],
  );

  const recentLogs = useMemo(() => {
    const weekDateKeys = getWeekDateKeys(selectedDate);
    return weekDateKeys.map((dateKey) =>
      dateKey === dailyLog.dateKey ? dailyLog : repository.getDailyLog(dateKey),
    );
  }, [repository, selectedDate, dailyLog]);

  const historyLogs = useMemo(() => {
    return repository
      .getRecentLogs(resolvedInitialDate, HISTORY_RETENTION_DAYS)
      .map((log) => (log.dateKey === dailyLog.dateKey ? dailyLog : log));
  }, [repository, resolvedInitialDate, dailyLog]);

  const value = useMemo<HealthContextValue>(
    () => ({
      profile,
      selectedDate,
      earliestHistoryDate,
      dailyLog,
      recentLogs,
      historyLogs,
      customFoods,
      storageWarning,
      clearStorageWarning,
      setSelectedDate,
      addMealItem,
      updateMealItem,
      removeMealItem,
      addWater,
      setWater,
      setWeight,
      setExerciseCalories,
      updateProfile,
      addCustomFood,
    }),
    [
      profile,
      selectedDate,
      earliestHistoryDate,
      dailyLog,
      recentLogs,
      historyLogs,
      customFoods,
      storageWarning,
      clearStorageWarning,
      setSelectedDate,
      addMealItem,
      updateMealItem,
      removeMealItem,
      addWater,
      setWater,
      setWeight,
      setExerciseCalories,
      updateProfile,
      addCustomFood,
    ],
  );

  return <HealthContext.Provider value={value}>{children}</HealthContext.Provider>;
}

export function useHealth(): HealthContextValue {
  const context = useContext(HealthContext);
  if (!context) {
    throw new Error('useHealth must be used within a HealthProvider');
  }
  return context;
}
