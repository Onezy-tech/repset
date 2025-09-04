import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Profile } from "@/types/member/profile";
import { HeartPulse } from "lucide-react";
import React from "react";
import { Chip } from "../ui/Chip";
import { Input, Label, Textarea } from "../ui/FormControls";
import { Section } from "../ui/Section";

const RequiredLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Label>
    {children} <span className="text-red-500">*</span>
  </Label>
);

interface HealthFitnessSectionProps {
  draft: Profile | null;
  isEditing: boolean;
  onUpdateDraft: (updates: Partial<Profile>) => void;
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
  onUpdateDraft
}) => {
  const heightData = parseMeasurement(draft?.height || "");
  const weightData = parseMeasurement(draft?.weight || "");

  const updateHeight = (value: string, unit: string) => {
    onUpdateDraft({ height: combineMeasurement(value, unit) });
  };

  const updateWeight = (value: string, unit: string) => {
    onUpdateDraft({ weight: combineMeasurement(value, unit) });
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
    <Section title="Health & Fitness Information" icon={<HeartPulse className="h-5 w-5 text-rose-600" />}>
      {/* Helper information box */}
      <div className="mb-5 p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
        <p className="text-sm text-blue-700 dark:text-blue-300">
          💡 <strong>Measurement Tips:</strong> Enter numeric values only and select the appropriate unit from the dropdown. 
          Your measurements will be tracked over time for progress monitoring.
        </p>
      </div>
      
      <fieldset disabled={!isEditing} className="grid md:grid-cols-2 gap-5">
        {/* Height with unit dropdown */}
        <div>
          <RequiredLabel>Height</RequiredLabel>
          <div className="flex gap-2">
            <Input
              placeholder="Enter height"
              value={heightData.value}
              onChange={(e) => updateHeight(e.target.value, heightData.unit || "cm")}
              className={`flex-1 ${!heightData.value && isEditing ? "border-red-300 focus:border-red-500" : ""}`}
              required
            />
            <Select
              value={heightData.unit || "cm"}
              onValueChange={handleHeightUnitChange}
              disabled={!isEditing}
            >
              <SelectTrigger className="w-20">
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
          </div>
          <p className="text-xs text-zinc-500 mt-1">
            Enter in centimeters (cm), feet (ft), or inches (in)
          </p>
        </div>

        {/* Weight with unit dropdown */}
        <div>
          <RequiredLabel>Weight</RequiredLabel>
          <div className="flex gap-2">
            <Input
              placeholder="Enter weight"
              value={weightData.value}
              onChange={(e) => updateWeight(e.target.value, weightData.unit || "kg")}
              className={`flex-1 ${!weightData.value && isEditing ? "border-red-300 focus:border-red-500" : ""}`}
              required
            />
            <Select
              value={weightData.unit || "kg"}
              onValueChange={handleWeightUnitChange}
              disabled={!isEditing}
            >
              <SelectTrigger className="w-20">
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
          </div>
          <p className="text-xs text-zinc-500 mt-1">
            Enter in kilograms (kg), pounds (lbs), or stone (st)
          </p>
        </div>

        <div className="md:col-span-2">
          <Label>Fitness Goals</Label>
          <div className="flex flex-wrap gap-2">
            {goalOptions.map((goal) => {
              const selected = draft?.fitnessGoals?.includes(goal) || false;
              return (
                <Chip
                  key={goal}
                  selected={selected}
                  disabled={!isEditing}
                  onClick={() => {
                    if (!isEditing || !draft) return;
                    onUpdateDraft({
                      fitnessGoals: selected
                        ? draft.fitnessGoals.filter((x) => x !== goal)
                        : [...draft.fitnessGoals, goal],
                    });
                  }}
                >
                  {goal}
                </Chip>
              );
            })}
          </div>
          <p className="text-xs text-zinc-500 mt-1">
            Select all goals that apply to your fitness journey
          </p>
        </div>

        <div className="md:col-span-2">
          <Label>Medical Conditions</Label>
          <Textarea
            value={draft?.medicalConditions || ""}
            onChange={(e) =>
              onUpdateDraft({ medicalConditions: e.target.value })
            }
          />
        </div>

        <div className="md:col-span-2">
          <Label>Previous Injuries</Label>
          <Textarea
            value={draft?.previousInjuries || ""}
            onChange={(e) =>
              onUpdateDraft({ previousInjuries: e.target.value })
            }
          />
        </div>
      </fieldset>
    </Section>
  );
};
