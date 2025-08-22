import React from "react";
import { HeartPulse } from "lucide-react";
import { Profile } from "@/types/member/profile";
import { Section } from "../ui/Section";
import { Label, Input, Textarea } from "../ui/FormControls";
import { Chip } from "../ui/Chip";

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

export const HealthFitnessSection: React.FC<HealthFitnessSectionProps> = ({
  draft,
  isEditing,
  onUpdateDraft
}) => {
  return (
    <Section title="Health & Fitness Information" icon={<HeartPulse className="h-5 w-5 text-rose-600" />}>
      <fieldset disabled={!isEditing} className="grid md:grid-cols-2 gap-5">
        <div>
          <Label>Height</Label>
          <Input
            value={draft?.height || ""}
            onChange={(e) => onUpdateDraft({ height: e.target.value })}
          />
        </div>
        <div>
          <Label>Weight</Label>
          <Input
            value={draft?.weight || ""}
            onChange={(e) => onUpdateDraft({ weight: e.target.value })}
          />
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
