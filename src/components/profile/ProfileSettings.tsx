import { Activity, CheckCircle2, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  calculateBMI,
  calculateBMR,
  calculateCalorieBudget,
  calculateTDEE,
} from '../../domain/calculator';
import { useHealth } from '../../state/HealthContext';
import type { ActivityLevel, GoalType, Sex, UserProfile } from '../../types/health';

const ACTIVITY_OPTIONS: Array<{ value: ActivityLevel; label: string }> = [
  { value: 'sedentary', label: 'Sedentary (little or no exercise)' },
  { value: 'light', label: 'Light (1–3 days/week)' },
  { value: 'moderate', label: 'Moderate (3–5 days/week)' },
  { value: 'active', label: 'Active (6–7 days/week)' },
  { value: 'very_active', label: 'Very Active (intense daily training)' },
];

const GOAL_OPTIONS: Array<{ value: GoalType; label: string }> = [
  { value: 'lose', label: 'Lose weight (-500 kcal)' },
  { value: 'maintain', label: 'Maintain weight' },
  { value: 'gain', label: 'Gain weight (+300 kcal)' },
];

const MAX_NAME_LENGTH = 100;
const MAX_AGE = 150;
const MAX_HEIGHT_CM = 300;
const MAX_WEIGHT_KG = 500;
const MAX_WATER_TARGET_ML = 50000;
const MAX_CUSTOM_CALORIES = 20000;

function parsePositiveNumber(raw: string, max?: number): number | null {
  if (raw.trim() === '') {
    return null;
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }
  if (max !== undefined && value > max) {
    return null;
  }
  return value;
}

export function ProfileSettings() {
  const { profile, updateProfile } = useHealth();

  const [name, setName] = useState(profile.name);
  const [ageInput, setAgeInput] = useState(String(profile.age));
  const [sex, setSex] = useState<Sex>(profile.sex);
  const [heightInput, setHeightInput] = useState(String(profile.heightCm));
  const [weightInput, setWeightInput] = useState(String(profile.weightKg));
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(profile.activityLevel);
  const [goalType, setGoalType] = useState<GoalType>(profile.goalType);
  const [customTargetInput, setCustomTargetInput] = useState(
    profile.customTargetCalories !== undefined ? String(profile.customTargetCalories) : '',
  );
  const [waterTargetInput, setWaterTargetInput] = useState(String(profile.waterTargetMl));

  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const previewAge = parsePositiveNumber(ageInput, MAX_AGE) ?? 0;
  const previewHeight = parsePositiveNumber(heightInput, MAX_HEIGHT_CM) ?? 0;
  const previewWeight = parsePositiveNumber(weightInput, MAX_WEIGHT_KG) ?? 0;
  const previewCustomTarget =
    parsePositiveNumber(customTargetInput, MAX_CUSTOM_CALORIES) ?? undefined;

  const previewBmr = calculateBMR(previewWeight, previewHeight, previewAge, sex);
  const previewTdee = calculateTDEE(previewBmr, activityLevel);
  const previewBudget = calculateCalorieBudget(previewTdee, goalType, previewCustomTarget);
  const previewBmi = calculateBMI(previewWeight, previewHeight);

  const clearFeedback = () => {
    if (error) setError(null);
    if (savedNotice) setSavedNotice(false);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavedNotice(false);

    const trimmedName = name.trim().slice(0, MAX_NAME_LENGTH);
    if (!trimmedName) {
      setError('Please enter your name.');
      return;
    }

    const parsedAge = parsePositiveNumber(ageInput, MAX_AGE);
    if (parsedAge === null) {
      setError(`Age must be a positive number up to ${MAX_AGE}.`);
      return;
    }

    const parsedHeight = parsePositiveNumber(heightInput, MAX_HEIGHT_CM);
    if (parsedHeight === null) {
      setError(`Height must be a positive number up to ${MAX_HEIGHT_CM} cm.`);
      return;
    }

    const parsedWeight = parsePositiveNumber(weightInput, MAX_WEIGHT_KG);
    if (parsedWeight === null) {
      setError(`Weight must be a positive number up to ${MAX_WEIGHT_KG} kg.`);
      return;
    }

    const parsedWaterTarget = parsePositiveNumber(waterTargetInput, MAX_WATER_TARGET_ML);
    if (parsedWaterTarget === null) {
      setError(`Daily water target must be a positive number up to ${MAX_WATER_TARGET_ML} ml.`);
      return;
    }

    let parsedCustomTarget: number | undefined;
    if (customTargetInput.trim() !== '') {
      const candidate = parsePositiveNumber(customTargetInput, MAX_CUSTOM_CALORIES);
      if (candidate === null) {
        setError(
          `Custom daily calorie target must be a positive number up to ${MAX_CUSTOM_CALORIES} when provided.`,
        );
        return;
      }
      parsedCustomTarget = Math.round(candidate);
    }

    const nextProfile: UserProfile = {
      name: trimmedName,
      age: Math.round(parsedAge),
      sex,
      heightCm: parsedHeight,
      weightKg: parsedWeight,
      activityLevel,
      goalType,
      waterTargetMl: Math.round(parsedWaterTarget),
      ...(parsedCustomTarget !== undefined
        ? { customTargetCalories: parsedCustomTarget }
        : {}),
    };

    setError(null);
    updateProfile(nextProfile);
    setSavedNotice(true);
  };

  const inputClass =
    'mt-1.5 w-full rounded-2xl border border-slate-200/90 bg-[#f6f7f5] px-3.5 py-2.5 text-sm text-slate-900 tabular-nums transition-colors motion-reduce:transition-none focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-white/15 dark:bg-[#1c2b25] dark:text-[#eef5f0] dark:placeholder:text-[#6f857a] dark:focus:bg-[#21332c]';

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3.5 px-1">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/20">
          <User className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#1a1d1a] dark:text-[#eef5f0]">
            Profile &amp; Goals
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-[#94a89e]">
            Biometrics, daily calorie budget &amp; hydration target
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5 rounded-3xl border border-emerald-200/60 bg-white/95 p-5 shadow-[0_8px_28px_-8px_rgba(26,29,26,0.08)] dark:border-emerald-500/20 dark:bg-[#16221d]/95 dark:shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)] sm:p-6 lg:col-span-8"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 dark:text-[#c7d6ce]">
                Name
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={MAX_NAME_LENGTH}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFeedback();
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="profile-age" className="block text-xs font-medium text-slate-700 dark:text-[#c7d6ce]">
                Age
              </label>
              <input
                id="profile-age"
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_AGE}
                value={ageInput}
                onChange={(e) => {
                  setAgeInput(e.target.value);
                  clearFeedback();
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="profile-sex" className="block text-xs font-medium text-slate-700 dark:text-[#c7d6ce]">
                Sex
              </label>
              <select
                id="profile-sex"
                value={sex}
                onChange={(e) => {
                  setSex(e.target.value as Sex);
                  clearFeedback();
                }}
                className={inputClass}
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </div>

            <div>
              <label htmlFor="profile-height" className="block text-xs font-medium text-slate-700 dark:text-[#c7d6ce]">
                Height (cm)
              </label>
              <input
                id="profile-height"
                type="number"
                inputMode="decimal"
                min={1}
                max={MAX_HEIGHT_CM}
                value={heightInput}
                onChange={(e) => {
                  setHeightInput(e.target.value);
                  clearFeedback();
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="profile-weight" className="block text-xs font-medium text-slate-700 dark:text-[#c7d6ce]">
                Weight (kg)
              </label>
              <input
                id="profile-weight"
                type="number"
                inputMode="decimal"
                min={0.1}
                max={MAX_WEIGHT_KG}
                step="0.1"
                value={weightInput}
                onChange={(e) => {
                  setWeightInput(e.target.value);
                  clearFeedback();
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="profile-activity"
                className="block text-xs font-medium text-slate-700 dark:text-[#c7d6ce]"
              >
                Activity Level
              </label>
              <select
                id="profile-activity"
                value={activityLevel}
                onChange={(e) => {
                  setActivityLevel(e.target.value as ActivityLevel);
                  clearFeedback();
                }}
                className={inputClass}
              >
                {ACTIVITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="profile-goal" className="block text-xs font-medium text-slate-700 dark:text-[#c7d6ce]">
                Goal Type
              </label>
              <select
                id="profile-goal"
                value={goalType}
                onChange={(e) => {
                  setGoalType(e.target.value as GoalType);
                  clearFeedback();
                }}
                className={inputClass}
              >
                {GOAL_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-custom-target"
                className="block text-xs font-medium text-slate-700 dark:text-[#c7d6ce]"
              >
                Custom Daily Calorie Target (optional)
              </label>
              <input
                id="profile-custom-target"
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_CUSTOM_CALORIES}
                placeholder="Leave blank to auto-calculate"
                value={customTargetInput}
                onChange={(e) => {
                  setCustomTargetInput(e.target.value);
                  clearFeedback();
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="profile-water-target"
                className="block text-xs font-medium text-slate-700 dark:text-[#c7d6ce]"
              >
                Daily Water Target (ml)
              </label>
              <input
                id="profile-water-target"
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_WATER_TARGET_ML}
                value={waterTargetInput}
                onChange={(e) => {
                  setWaterTargetInput(e.target.value);
                  clearFeedback();
                }}
                className={inputClass}
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-400/30 dark:bg-rose-950/50 dark:text-rose-200"
            >
              {error}
            </p>
          )}

          {savedNotice && (
            <p
              role="status"
              className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-950/50 dark:text-emerald-200"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Profile saved</span>
            </p>
          )}

          <div className="pt-1">
            <button
              type="submit"
              className="w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 text-sm font-semibold text-white shadow-md shadow-emerald-600/20 transition-all hover:from-emerald-600 hover:to-teal-700 active:scale-[0.99] motion-reduce:transition-none motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:w-auto sm:px-8"
            >
              Save Profile
            </button>
          </div>
        </form>

        <section
          aria-label="Live metabolic preview"
          className="space-y-4 rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-[#f2fbf5] via-white to-[#eef7f2]/70 p-5 shadow-[0_8px_28px_-8px_rgba(26,29,26,0.08)] dark:border-emerald-500/20 dark:from-[#15251e] dark:via-[#16221d] dark:to-[#13201b] dark:shadow-[0_10px_28px_-10px_rgba(0,0,0,0.45)] lg:sticky lg:top-6 lg:col-span-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-[#eef5f0]">Metabolic Calibration</h2>
              <p className="text-xs text-slate-500 dark:text-[#94a89e]">Live targets from your biometrics</p>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 p-4 text-center text-white shadow-md shadow-emerald-600/20">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-100">
              Target Calories
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums">
              {previewBudget.targetCalories}{' '}
              <span className="text-sm font-semibold text-emerald-100">kcal</span>
            </p>
            {previewCustomTarget !== undefined && (
              <p className="mt-1.5 inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-medium text-white">
                Custom target active
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/60 bg-white/90 px-3.5 py-3 shadow-sm dark:border-emerald-500/20 dark:bg-[#1c2b25]">
              <p className="text-xs font-medium text-slate-600 dark:text-[#94a89e]">Basal Metabolic Rate (BMR)</p>
              <p className="shrink-0 text-sm font-bold text-slate-900 tabular-nums dark:text-[#eef5f0]">
                {previewBmr} kcal
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/60 bg-white/90 px-3.5 py-3 shadow-sm dark:border-emerald-500/20 dark:bg-[#1c2b25]">
              <p className="text-xs font-medium text-slate-600 dark:text-[#94a89e]">
                Total Daily Energy Expenditure (TDEE)
              </p>
              <p className="shrink-0 text-sm font-bold text-slate-900 tabular-nums dark:text-[#eef5f0]">
                {previewTdee} kcal
              </p>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-violet-200/60 bg-white/90 px-3.5 py-3 shadow-sm dark:border-violet-400/20 dark:bg-[#1c2b25]">
              <p className="text-xs font-medium text-slate-600 dark:text-[#94a89e]">Body Mass Index (BMI)</p>
              <p className="shrink-0 text-sm font-bold text-slate-900 tabular-nums dark:text-[#eef5f0]">
                {previewBmi.value}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-emerald-200/70 bg-emerald-50/75 px-3.5 py-2.5 text-xs dark:border-emerald-500/25 dark:bg-emerald-950/40">
            <span className="font-medium text-emerald-900 dark:text-emerald-200">Healthy weight range</span>
            <span className="font-semibold text-emerald-950 tabular-nums dark:text-emerald-100">
              {previewBmi.healthyMinKg}–{previewBmi.healthyMaxKg} kg
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
