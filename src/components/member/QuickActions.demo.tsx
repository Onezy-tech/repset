"use client";

import React from "react";
import { QuickActions } from "./QuickActions";

/**
 * Demo component for QuickActions
 * This can be used for testing and development
 */
export const QuickActionsDemo: React.FC = () => {
  const handleActionClick = (actionId: string) => {
    console.log(`Action clicked: ${actionId}`);
    // In a real app, this would navigate or trigger specific actions
  };

  const mockTodayActivity = {
    workoutTime: "2h 15m",
    caloriesBurned: 420,
  };

  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-md mx-auto">
        <h1 className="text-2xl font-bold text-white mb-8 text-center">
          QuickActions Component Demo
        </h1>
        
        <QuickActions
          todayActivity={mockTodayActivity}
          onActionClick={handleActionClick}
        />
      </div>
    </div>
  );
};

export default QuickActionsDemo;