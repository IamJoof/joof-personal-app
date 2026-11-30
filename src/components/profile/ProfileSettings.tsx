import { CheckCircle2, User } from 'lucide-react';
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
    'mt-1 w-full rounded-2xl border border-slate-200 bg-[#faf9f6] px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none';

  return (
    <div className="space-y-5">
      <header className="flex items-center gap-3 px-1">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pastel-sage text-slate-800">
          <User className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Profile &amp; Goals</h1>
          <p className="text-xs text-slate-500">
            Biometrics, daily calorie budget &amp; hydration target
          </p>
        </div>
      </header>

      <section
        aria-label="Live metabolic preview"
        className="grid grid-cols-2 gap-2.5 rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm sm:grid-cols-4"
      >
        <div className="rounded-2xl bg-pastel-peach/70 p-2.5 text-center">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">BMR</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{previewBmr} kcal</p>
        </div>
        <div className="rounded-2xl bg-pastel-sky/70 p-2.5 text-center">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">TDEE</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{previewTdee} kcal</p>
        </div>
        <div className="rounded-2xl bg-pastel-sage/80 p-2.5 text-center">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">Target</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">
            {previewBudget.targetCalories} kcal
          </p>
        </div>
        <div className="rounded-2xl bg-pastel-lavender/80 p-2.5 text-center">
          <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">BMI</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-900">{previewBmi.value}</p>
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4 rounded-3xl border border-slate-200/70 bg-white p-4 shadow-sm"
      >
        <div>
          <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700">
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

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="profile-age" className="block text-xs font-medium text-slate-700">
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
            <label htmlFor="profile-sex" className="block text-xs font-medium text-slate-700">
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
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="profile-height" className="block text-xs font-medium text-slate-700">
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
            <label htmlFor="profile-weight" className="block text-xs font-medium text-slate-700">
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
        </div>

        <div>
          <label htmlFor="profile-activity" className="block text-xs font-medium text-slate-700">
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
          <label htmlFor="profile-goal" className="block text-xs font-medium text-slate-700">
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
            className="block text-xs font-medium text-slate-700"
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
            className="block text-xs font-medium text-slate-700"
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

        {error && (
          <p
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800"
          >
            {error}
          </p>
        )}

        {savedNotice && (
          <p
            role="status"
            className="flex items-center gap-1.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Profile saved</span>
          </p>
        )}

        <button
          type="submit"
          className="w-full rounded-2xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
        >
          Save Profile
        </button>
      </form>
    </div>
  );
}
