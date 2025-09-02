"use client";

import React from "react";
import { MemberLayout, MemberSection, MemberGrid, MemberCard } from "./MemberLayout";

/**
 * Test component to verify MemberLayout responsive behavior
 * This component demonstrates the layout system with sample content
 */
export function MemberLayoutTest() {
  return (
    <MemberLayout>
      {/* Test primary content */}
      <MemberSection 
        title="Dashboard Overview" 
        description="Testing responsive layout system"
      >
        <MemberGrid columns={{ mobile: 1, tablet: 2, desktop: 3 }}>
          <MemberCard>
            <h3 className="font-semibold text-lg mb-2">Subscription Status</h3>
            <p className="text-gray-600">Active membership with 15 days remaining</p>
          </MemberCard>
          
          <MemberCard>
            <h3 className="font-semibold text-lg mb-2">Today's Activities</h3>
            <p className="text-gray-600">2 classes scheduled, 1 workout completed</p>
          </MemberCard>
          
          <MemberCard>
            <h3 className="font-semibold text-lg mb-2">Progress Tracking</h3>
            <p className="text-gray-600">Weight: 75kg, Body Fat: 18%</p>
          </MemberCard>
        </MemberGrid>
      </MemberSection>

      <MemberSection title="Recent Activity">
        <MemberGrid columns={{ mobile: 1, tablet: 1, desktop: 2 }}>
          <MemberCard>
            <h4 className="font-medium mb-2">Last Workout</h4>
            <p className="text-sm text-gray-600">Upper Body Strength - 45 minutes</p>
          </MemberCard>
          
          <MemberCard>
            <h4 className="font-medium mb-2">Next Class</h4>
            <p className="text-sm text-gray-600">HIIT Cardio - Today 6:00 PM</p>
          </MemberCard>
        </MemberGrid>
      </MemberSection>

      <MemberSection title="Quick Actions">
        <MemberGrid columns={{ mobile: 2, tablet: 3, desktop: 4 }}>
          <MemberCard hover={true}>
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
                📊
              </div>
              <p className="text-sm font-medium">Add Measurement</p>
            </div>
          </MemberCard>
          
          <MemberCard hover={true}>
            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
                💪
              </div>
              <p className="text-sm font-medium">Log Workout</p>
            </div>
          </MemberCard>
          
          <MemberCard hover={true}>
            <div className="text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-2">
                🍎
              </div>
              <p className="text-sm font-medium">Track Diet</p>
            </div>
          </MemberCard>
          
          <MemberCard hover={true}>
            <div className="text-center">
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-2">
                📅
              </div>
              <p className="text-sm font-medium">Book Class</p>
            </div>
          </MemberCard>
        </MemberGrid>
      </MemberSection>
    </MemberLayout>
  );
}