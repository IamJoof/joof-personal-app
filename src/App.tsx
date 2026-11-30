import { useMemo, useState } from 'react';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { Dashboard } from './components/dashboard/Dashboard';
import { AppShell } from './components/layout/AppShell';
import type { NavTab } from './components/layout/BottomNav';
import { FoodMeasurerModal } from './components/measurer/FoodMeasurerModal';
import { ProfileSettings } from './components/profile/ProfileSettings';
import type { HealthRepository } from './repositories/healthRepository';
import { LocalStorageHealthRepository } from './repositories/localStorageHealthRepository';
import type { FoodSearchService } from './services/foodSearchService';
import { HealthProvider } from './state/HealthContext';
import type { MealType } from './types/health';

export interface AppProps {
  repository?: HealthRepository;
  searchService?: FoodSearchService;
  initialDateKey?: string;
  debounceMs?: number;
}

export default function App({
  repository,
  searchService,
  initialDateKey,
  debounceMs,
}: AppProps = {}) {
  const repo = useMemo(
    () => repository ?? new LocalStorageHealthRepository(),
    [repository],
  );

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [isMeasurerOpen, setIsMeasurerOpen] = useState(false);
  const [measurerMeal, setMeasurerMeal] = useState<MealType>('breakfast');

  const handleOpenMeasurer = (meal: MealType = 'breakfast') => {
    setMeasurerMeal(meal);
    setIsMeasurerOpen(true);
  };

  return (
    <HealthProvider repository={repo} initialDateKey={initialDateKey}>
      <AppShell
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenMeasurer={() => handleOpenMeasurer('breakfast')}
      >
        {activeTab === 'dashboard' && <Dashboard onOpenMeasurer={handleOpenMeasurer} />}
        {activeTab === 'analytics' && <AnalyticsView />}
        {activeTab === 'profile' && <ProfileSettings />}
      </AppShell>

      <FoodMeasurerModal
        isOpen={isMeasurerOpen}
        initialMeal={measurerMeal}
        onClose={() => setIsMeasurerOpen(false)}
        searchService={searchService}
        debounceMs={debounceMs}
      />
    </HealthProvider>
  );
}
