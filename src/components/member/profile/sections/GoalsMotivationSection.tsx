import { Profile } from "@/types/member/profile";
import React from "react";

const RequiredLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="block text-sm font-medium text-gray-300 mb-2">
    {children} <span className="text-red-500">*</span>
  </label>
);

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="block text-sm font-medium text-gray-300 mb-2">
    {children}
  </label>
);

interface GoalsMotivationSectionProps {
  draft: Profile | null;
  isEditing: boolean;
  onUpdateDraft: (updates: Partial<Profile>) => void;
}

const goalOptions = [
  'Weight Loss', 
  'Muscle Gain', 
  'Strength Building', 
  'Endurance', 
  'General Fitness', 
  'Flexibility',
  'Athletic Performance',
  'Rehabilitation',
  'Stress Relief',
  'Body Composition'
];

export const GoalsMotivationSection: React.FC<GoalsMotivationSectionProps> = ({
  draft,
  isEditing,
  onUpdateDraft
}) => {
  const handleGoalToggle = (goal: string) => {
    const currentGoals = draft?.fitnessGoals || [];
    const updatedGoals = currentGoals.includes(goal) 
      ? currentGoals.filter(g => g !== goal)
      : [...currentGoals, goal];
    
    onUpdateDraft({ fitnessGoals: updatedGoals });
  };

  return (
    <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg rounded-xl p-4 sm:p-6 border border-gray-700/50 transition-all duration-300 hover:border-gray-600/70 hover:shadow-lg hover:shadow-gray-900/20">
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
          <i className={`ri-target-line text-red-500 flex-shrink-0 transition-all duration-300 ${isEditing ? 'animate-pulse' : ''}`}></i>
          <span>Goals & Motivation</span>
        </h2>
      </div>

      <fieldset disabled={!isEditing} className="space-y-4 sm:space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          <div>
            <RequiredLabel>Primary Goal</RequiredLabel>
            {isEditing ? (
              <input
                type="text"
                value={draft?.primaryGoal || ""}
                onChange={(e) => onUpdateDraft({ primaryGoal: e.target.value })}
                required
                className={`w-full px-3 py-3 sm:py-2 bg-gray-700/50 border rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02] ${
                  !draft?.primaryGoal && isEditing ? "border-red-500" : "border-gray-600"
                }`}
                placeholder="e.g., Lose 10kg, Build muscle, Improve endurance"
              />
            ) : (
              <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">
                {draft?.primaryGoal || "Not specified"}
              </div>
            )}
          </div>

          <div>
            <Label>Target Timeline</Label>
            {isEditing ? (
              <select
                value={draft?.targetTimeline || "SIX_MONTHS"}
                onChange={(e) =>
                  onUpdateDraft({
                    targetTimeline: e.target.value as Profile["targetTimeline"],
                  })
                }
                className="w-full px-3 py-3 sm:py-2 pr-8 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02]"
              >
                <option value="THREE_MONTHS">3 Months</option>
                <option value="SIX_MONTHS">6 Months</option>
                <option value="TWELVE_MONTHS">12 Months</option>
              </select>
            ) : (
              <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">
                {draft?.targetTimeline === "THREE_MONTHS" && "3 Months"}
                {draft?.targetTimeline === "SIX_MONTHS" && "6 Months"}
                {draft?.targetTimeline === "TWELVE_MONTHS" && "12 Months"}
                {!draft?.targetTimeline && "6 Months"}
              </div>
            )}
          </div>
        </div>

        <div>
          <Label>Fitness Goals</Label>
          {isEditing ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {goalOptions.map(goal => (
                <label key={goal} className="flex items-center gap-3 cursor-pointer p-3 sm:p-2 rounded-lg hover:bg-gray-700/30 transition-all duration-300 touch-manipulation hover:scale-[1.02]">
                  <input
                    type="checkbox"
                    checked={(draft?.fitnessGoals || []).includes(goal)}
                    onChange={() => handleGoalToggle(goal)}
                    className="w-5 h-5 sm:w-4 sm:h-4 text-red-500 bg-gray-700 border-gray-600 rounded focus:ring-red-500 focus:ring-2 touch-manipulation"
                  />
                  <span className="text-white text-base sm:text-sm">{goal}</span>
                </label>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {(draft?.fitnessGoals || []).length > 0 ? (
                (draft?.fitnessGoals || []).map(goal => (
                  <span key={goal} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-sm border border-red-500/30 hover:bg-red-500/30 transition-all duration-300 hover:scale-105">
                    {goal}
                  </span>
                ))
              ) : (
                <span className="text-gray-400 text-sm">No goals selected</span>
              )}
            </div>
          )}
        </div>

        <div>
          <Label>Previous Challenges</Label>
          {isEditing ? (
            <textarea
              value={draft?.previousChallenges || ""}
              onChange={(e) =>
                onUpdateDraft({ previousChallenges: e.target.value })
              }
              rows={3}
              className="w-full px-3 py-3 sm:py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 resize-none text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02]"
              placeholder="Describe any challenges you've faced in achieving your fitness goals..."
            />
          ) : (
            <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white min-h-[72px] text-base">
              {draft?.previousChallenges || "Not specified"}
            </div>
          )}
        </div>

        <div>
          <Label>Success Measurement</Label>
          {isEditing ? (
            <textarea
              value={draft?.successMeasurement || ""}
              onChange={(e) =>
                onUpdateDraft({ successMeasurement: e.target.value })
              }
              rows={3}
              className="w-full px-3 py-3 sm:py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 resize-none text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02]"
              placeholder="How will you measure success in achieving your goals?"
            />
          ) : (
            <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white min-h-[72px] text-base">
              {draft?.successMeasurement || "Not specified"}
            </div>
          )}
        </div>
      </fieldset>
    </div>
  );
};
