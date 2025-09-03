
'use client';

import MemberLayout from '@/components/member/MemberLayout';
import DietPlanHeader from '@/components/member/diet-plan/DietPlanHeader';
import NutritionOverview from '@/components/member/diet-plan/NutritionOverview';
import MealPlanGrid from '@/components/member/diet-plan/MealPlanGrid';
import CalorieTracker from '@/components/member/diet-plan/CalorieTracker';
import WaterIntakeWidget from '@/components/member/diet-plan/WaterIntakeWidget';
import NutritionGoals from '@/components/member/diet-plan/NutritionGoals';

export default function DietPlanPage() {
  return (
    <MemberLayout>
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-900 to-gray-950">
        <div className="space-y-8 p-6">
          <DietPlanHeader />
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <NutritionOverview />
              <MealPlanGrid />
            </div>
            
            <div className="space-y-6">
              <CalorieTracker />
              <WaterIntakeWidget />
              <NutritionGoals />
            </div>
          </div>
        </div>
      </div>
    </MemberLayout>
  );
}
