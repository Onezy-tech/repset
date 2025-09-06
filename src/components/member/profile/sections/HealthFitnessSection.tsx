import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useHeightWeight, useSaveHeightWeight } from '@/hooks/useMeasurements';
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

interface HealthFitnessSectionProps {
  draft: Profile | null;
  isEditing: boolean;
  onUpdateDraft: (updates: Partial<Profile>) => void;
  memberProfileId?: string;
}

const goalOptions = [
  "Weight Loss",
  "Muscle Gain",
  "Strength Building",
  "Endurance",
  "Flexibility",
  "General Health",
  "Rehabilitation",
  "Sport Performance",
];

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const workoutTimes = [
  "Morning (6AM - 12PM)",
  "Morning (7AM - 10AM)",
  "Afternoon (12PM - 5PM)",
  "Evening (5PM - 9PM)",
];

// Unit options for measurements
const heightUnits = [
  { value: "cm", label: "cm" },
  { value: "ft", label: "ft" },
  { value: "in", label: "inches" },
];

const weightUnits = [
  { value: "kg", label: "kg" },
  { value: "lbs", label: "lbs" },
  { value: "st", label: "stone" },
];

// Unit conversion functions
const convertHeight = (value: number, fromUnit: string, toUnit: string): number => {
  if (fromUnit === toUnit) return value;
  
  // Convert everything to cm first
  let cmValue: number;
  switch (fromUnit) {
    case "ft":
      cmValue = value * 30.48;
      break;
    case "in":
      cmValue = value * 2.54;
      break;
    case "cm":
    default:
      cmValue = value;
      break;
  }
  
  // Convert from cm to target unit
  switch (toUnit) {
    case "ft":
      return Math.round((cmValue / 30.48) * 100) / 100; // Round to 2 decimal places
    case "in":
      return Math.round((cmValue / 2.54) * 100) / 100;
    case "cm":
    default:
      return Math.round(cmValue * 100) / 100;
  }
};

const convertWeight = (value: number, fromUnit: string, toUnit: string): number => {
  if (fromUnit === toUnit) return value;
  
  // Convert everything to kg first
  let kgValue: number;
  switch (fromUnit) {
    case "lbs":
      kgValue = value * 0.453592;
      break;
    case "st":
      kgValue = value * 6.35029;
      break;
    case "kg":
    default:
      kgValue = value;
      break;
  }
  
  // Convert from kg to target unit
  switch (toUnit) {
    case "lbs":
      return Math.round((kgValue / 0.453592) * 100) / 100;
    case "st":
      return Math.round((kgValue / 6.35029) * 100) / 100;
    case "kg":
    default:
      return Math.round(kgValue * 100) / 100;
  }
};

// Helper function to combine value and unit back to string
const combineMeasurement = (value: string, unit: string) => {
  if (!value || value.trim() === "") {
    // If no value, store just the unit so we remember the user's preference
    return unit ? ` ${unit}` : "";
  }
  return unit ? `${value} ${unit}` : value;
};

// Helper function to parse measurement string and extract value and unit
const parseMeasurement = (measurement: string) => {
  if (!measurement) return { value: "", unit: "" };
  
  // Handle case where there's only a unit (e.g., " ft" when field is cleared)
  if (measurement.trim().match(/^[a-zA-Z]+$/)) {
    return { value: "", unit: measurement.trim() };
  }
  
  // Extract numeric value and unit from strings like "170.18 cm" or "67 kg"
  const match = measurement.match(/^([\d.]*)\s*(.*)$/);
  if (match && match[2]) {
    return { value: match[1], unit: match[2].trim() };
  }
  
  // Fallback: assume it's just a number without unit
  return { value: measurement, unit: "" };
};

export const HealthFitnessSection: React.FC<HealthFitnessSectionProps> = ({
  draft,
  isEditing,
  onUpdateDraft,
  memberProfileId
}) => {
  // Get real measurement data from the measurement system
  const { heightWeight, isLoading: measurementLoading } = useHeightWeight(
    memberProfileId || '',
    { enabled: !!memberProfileId }
  );
  
  const { saveHeightWeight, isLoading: savingMeasurements } = useSaveHeightWeight();
  
  const heightData = parseMeasurement(draft?.height || "");
  const weightData = parseMeasurement(draft?.weight || "");

  const updateHeight = (value: string, unit: string) => {
    onUpdateDraft({ height: combineMeasurement(value, unit) });
    
    // Also save to measurement system if we have a valid value and member profile ID
    if (value && value.trim() !== '' && !isNaN(parseFloat(value)) && memberProfileId) {
      const numValue = parseFloat(value);
      saveHeightWeight({
        memberProfileId,
        height: { value: numValue, unit: unit || 'cm' }
      }).catch(error => {
        // Failed to save height measurement - measurement will only be saved locally in profile
        void error; // Prevent unused variable error
      });
    }
  };

  const updateWeight = (value: string, unit: string) => {
    onUpdateDraft({ weight: combineMeasurement(value, unit) });
    
    // Also save to measurement system if we have a valid value and member profile ID
    if (value && value.trim() !== '' && !isNaN(parseFloat(value)) && memberProfileId) {
      const numValue = parseFloat(value);
      saveHeightWeight({
        memberProfileId,
        weight: { value: numValue, unit: unit || 'kg' }
      }).catch(error => {
        // Failed to save weight measurement - measurement will only be saved locally in profile
        void error; // Prevent unused variable error
      });
    }
  };

  // Handle unit change with conversion
  const handleHeightUnitChange = (newUnit: string) => {
    const currentValue = heightData.value ? parseFloat(heightData.value) : NaN;
    const currentUnit = heightData.unit || "cm";
    
    // If there's no value or it's empty, just change the unit without conversion
    if (!heightData.value || heightData.value.trim() === "" || isNaN(currentValue)) {
      updateHeight("", newUnit);
      return;
    }
    
    // Only convert if there's a valid number and units are different
    if (currentUnit !== newUnit) {
      const convertedValue = convertHeight(currentValue, currentUnit, newUnit);
      updateHeight(convertedValue.toString(), newUnit);
    } else {
      updateHeight(heightData.value, newUnit);
    }
  };

  const handleWeightUnitChange = (newUnit: string) => {
    const currentValue = weightData.value ? parseFloat(weightData.value) : NaN;
    const currentUnit = weightData.unit || "kg";
    
    // If there's no value or it's empty, just change the unit without conversion
    if (!weightData.value || weightData.value.trim() === "" || isNaN(currentValue)) {
      updateWeight("", newUnit);
      return;
    }
    
    // Only convert if there's a valid number and units are different
    if (currentUnit !== newUnit) {
      const convertedValue = convertWeight(currentValue, currentUnit, newUnit);
      updateWeight(convertedValue.toString(), newUnit);
    } else {
      updateWeight(weightData.value, newUnit);
    }
  };

  return (
    <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg rounded-xl p-4 sm:p-6 border border-gray-700/50 transition-all duration-300 hover:border-gray-600/70 hover:shadow-lg hover:shadow-gray-900/20">
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
          <i className={`ri-heart-pulse-line text-red-500 flex-shrink-0 transition-all duration-300 ${isEditing ? 'animate-pulse' : ''}`}></i>
          <span>Health, Fitness & Lifestyle</span>
        </h2>
      </div>

      {/* Helper information box */}
      <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
        <p className="text-xs sm:text-sm text-blue-300">
          <i className="ri-lightbulb-line mr-2 flex-shrink-0"></i>
          <strong>Measurement Tips:</strong> Enter numeric values only and select the appropriate unit from the dropdown. 
          Your measurements will be tracked over time for progress monitoring.
        </p>
      </div>
      
      <fieldset disabled={!isEditing} className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        {/* Height with unit dropdown */}
        <div>
          <RequiredLabel>Height</RequiredLabel>
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <input
                  type="text"
                  placeholder="Enter height"
                  value={heightData.value}
                  onChange={(e) => updateHeight(e.target.value, heightData.unit || "cm")}
                  className={`flex-1 px-3 py-3 sm:py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02] ${!heightData.value ? "border-red-500" : ""}`}
                  required
                />
                <Select
                  value={heightData.unit || "cm"}
                  onValueChange={handleHeightUnitChange}
                  disabled={!isEditing}
                >
                  <SelectTrigger className="w-16 sm:w-20 bg-gray-700/50 border-gray-600 text-white min-h-[48px] sm:min-h-[40px] touch-manipulation">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {heightUnits.map((unit) => (
                      <SelectItem key={unit.value} value={unit.value}>
                        {unit.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </>
            ) : (
              <div className="flex gap-2 w-full">
                <div className="flex-1 px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">
                  {heightData.value ? `${heightData.value} ${heightData.unit || "cm"}` : "Not set"}
                </div>
              </div>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Enter in centimeters (cm), feet (ft), or inches (in)
          </p>
        </div>

        {/* Weight with unit dropdown */}
        <div>
          <RequiredLabel>Weight</RequiredLabel>
          <div className="flex gap-2">
            {isEditing ? (
              <>
                <input
                  type="text"
                  placeholder="Enter weight"
                  value={weightData.value}
                  onChange={(e) => updateWeight(e.target.value, weightData.unit || "kg")}
                  className={`flex-1 px-3 py-3 sm:py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02] ${!weightData.value ? "border-red-500" : ""}`}
                  required
                />
                <Select
                  value={weightData.unit || "kg"}
                  onValueChange={handleWeightUnitChange}
                  disabled={!isEditing}
                >
                  <SelectTrigger className="w-16 sm:w-20 bg-gray-700/50 border-gray-600 text-white min-h-[48px] sm:min-h-[40px] touch-manipulation">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {weightUnits.map((unit) => (
                      <SelectItem key={unit.value} value={unit.value}>
                        {unit.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </>
            ) : (
              <div className="flex gap-2 w-full">
                <div className="flex-1 px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">
                  {weightData.value ? `${weightData.value} ${weightData.unit || "kg"}` : "Not set"}
                </div>
              </div>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Enter in kilograms (kg), pounds (lbs), or stone (st)
          </p>
        </div>

        <div className="sm:col-span-2">
          <Label>Fitness Goals</Label>
          {isEditing ? (
            <div className="space-y-3 sm:space-y-2">
              {goalOptions.map((goal) => {
                const selected = draft?.fitnessGoals?.includes(goal) || false;
                return (
                  <label key={goal} className="flex items-center gap-3 cursor-pointer touch-manipulation">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => {
                        if (!draft) return;
                        onUpdateDraft({
                          fitnessGoals: selected
                            ? draft.fitnessGoals.filter((x) => x !== goal)
                            : [...draft.fitnessGoals, goal],
                        });
                      }}
                      className="w-5 h-5 sm:w-4 sm:h-4 text-red-500 bg-gray-700 border-gray-600 rounded focus:ring-red-500 touch-manipulation"
                    />
                    <span className="text-white text-base sm:text-sm">{goal}</span>
                  </label>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {draft?.fitnessGoals?.length ? (
                draft.fitnessGoals.map((goal) => (
                  <span key={goal} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-sm border border-red-500/30">
                    {goal}
                  </span>
                ))
              ) : (
                <span className="text-gray-400 text-sm">No goals selected</span>
              )}
            </div>
          )}
          <p className="text-xs text-gray-400 mt-1">
            Select all goals that apply to your fitness journey
          </p>
        </div>

        <div className="sm:col-span-2">
          <Label>Medical Conditions</Label>
          {isEditing ? (
            <textarea
              value={draft?.medicalConditions || ""}
              onChange={(e) => onUpdateDraft({ medicalConditions: e.target.value })}
              rows={3}
              placeholder="Enter any medical conditions..."
              className="w-full px-3 py-3 sm:py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 resize-none text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02]"
            />
          ) : (
            <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white min-h-[76px] text-base">
              {draft?.medicalConditions || "No medical conditions specified"}
            </div>
          )}
        </div>

        <div className="sm:col-span-2">
          <Label>Previous Injuries</Label>
          {isEditing ? (
            <textarea
              value={draft?.previousInjuries || ""}
              onChange={(e) => onUpdateDraft({ previousInjuries: e.target.value })}
              rows={3}
              placeholder="Enter any previous injuries..."
              className="w-full px-3 py-3 sm:py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 resize-none text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02]"
            />
          ) : (
            <div className={`px-3 py-3 sm:py-2 rounded-lg min-h-[76px] text-base ${
              draft?.previousInjuries 
                ? "bg-yellow-500/10 border border-yellow-500/30 text-yellow-400" 
                : "bg-gray-700/30 text-white"
            }`}>
              {draft?.previousInjuries ? (
                <>
                  <i className="ri-alert-line mr-2 flex-shrink-0"></i>
                  {draft.previousInjuries}
                </>
              ) : (
                "No previous injuries specified"
              )}
            </div>
          )}
        </div>

        {/* Lifestyle & Schedule Section */}
        <div className="sm:col-span-2 mt-6 sm:mt-8 pt-4 sm:pt-6 border-t border-gray-700/50">
          <h3 className="text-base sm:text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <i className={`ri-time-line text-red-500 flex-shrink-0 transition-all duration-300 ${isEditing ? 'animate-pulse' : ''}`}></i>
            <span>Lifestyle & Schedule</span>
          </h3>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div>
              <Label>Occupation</Label>
              {isEditing ? (
                <input
                  type="text"
                  value={draft?.occupation || ""}
                  onChange={(e) => onUpdateDraft({ occupation: e.target.value })}
                  placeholder="Enter your occupation"
                  className="w-full px-3 py-3 sm:py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02]"
                />
              ) : (
                <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">
                  {draft?.occupation || "Not specified"}
                </div>
              )}
            </div>

            <div>
              <Label>Preferred Workout Time</Label>
              {isEditing ? (
                <Select
                  value={draft?.preferredWorkoutTime || ""}
                  onValueChange={(value) => onUpdateDraft({ preferredWorkoutTime: value })}
                >
                  <SelectTrigger className="bg-gray-700/50 border-gray-600 text-white min-h-[48px] sm:min-h-[40px] touch-manipulation">
                    <SelectValue placeholder="Select time" />
                  </SelectTrigger>
                  <SelectContent>
                    {workoutTimes.map((time) => (
                      <SelectItem key={time} value={time}>{time}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">
                  {draft?.preferredWorkoutTime || "Not specified"}
                </div>
              )}
            </div>

            <div>
              <Label>Sleep Hours</Label>
              {isEditing ? (
                <Select
                  value={draft?.sleepHours || "SEVEN_TO_EIGHT"}
                  onValueChange={(value) => onUpdateDraft({ sleepHours: value as Profile["sleepHours"] })}
                >
                  <SelectTrigger className="bg-gray-700/50 border-gray-600 text-white min-h-[48px] sm:min-h-[40px] touch-manipulation">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FIVE_TO_SIX">5-6 hours</SelectItem>
                    <SelectItem value="SIX_TO_SEVEN">6-7 hours</SelectItem>
                    <SelectItem value="SEVEN_TO_EIGHT">7-8 hours</SelectItem>
                    <SelectItem value="EIGHT_PLUS">8+ hours</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">
                  {draft?.sleepHours === "FIVE_TO_SIX" && "5-6 hours"}
                  {draft?.sleepHours === "SIX_TO_SEVEN" && "6-7 hours"}
                  {draft?.sleepHours === "SEVEN_TO_EIGHT" && "7-8 hours"}
                  {draft?.sleepHours === "EIGHT_PLUS" && "8+ hours"}
                  {!draft?.sleepHours && "Not specified"}
                </div>
              )}
            </div>

            <div>
              <Label>Stress Level</Label>
              {isEditing ? (
                <Select
                  value={draft?.stressLevel || "MODERATE"}
                  onValueChange={(value) => onUpdateDraft({ stressLevel: value as Profile["stressLevel"] })}
                >
                  <SelectTrigger className="bg-gray-700/50 border-gray-600 text-white min-h-[48px] sm:min-h-[40px] touch-manipulation">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MODERATE">Moderate</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">
                  {draft?.stressLevel === "LOW" && "Low"}
                  {draft?.stressLevel === "MODERATE" && "Moderate"}
                  {draft?.stressLevel === "HIGH" && "High"}
                  {!draft?.stressLevel && "Not specified"}
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <Label>Available Days</Label>
              {isEditing ? (
                <div className="flex flex-wrap gap-2">
                  {days.map((day) => {
                    const selected = draft?.availableDays?.includes(day) || false;
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => {
                          if (!draft) return;
                          onUpdateDraft({
                            availableDays: selected
                              ? draft.availableDays.filter((x) => x !== day)
                              : [...(draft.availableDays || []), day],
                          });
                        }}
                        className={`px-4 py-2 sm:px-3 sm:py-1 rounded-full text-sm border transition-all duration-300 hover:scale-105 touch-manipulation min-h-[44px] sm:min-h-[32px] flex items-center justify-center ${
                          selected
                            ? "bg-red-500/20 text-red-400 border-red-500/50 hover:bg-red-500/30"
                            : "bg-gray-700/50 text-gray-300 border-gray-600 hover:border-gray-500 hover:bg-gray-700/70"
                        }`}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {draft?.availableDays?.length ? (
                    draft.availableDays.map((day) => (
                      <span key={day} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-sm border border-red-500/30">
                        {day}
                      </span>
                    ))
                  ) : (
                    <span className="text-gray-400 text-sm">No days selected</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </fieldset>
    </div>
  );
};
