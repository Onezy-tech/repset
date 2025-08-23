import React from "react";
import { Dumbbell } from "lucide-react";
import { Profile } from "@/types/member/profile";
import { Section } from "../ui/Section";
import { Label, Input, Select, Textarea } from "../ui/FormControls";

const RequiredLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Label>
    {children} <span className="text-red-500">*</span>
  </Label>
);

interface GoalsMotivationSectionProps {
  draft: Profile | null;
  isEditing: boolean;
  onUpdateDraft: (updates: Partial<Profile>) => void;
}

export const GoalsMotivationSection: React.FC<GoalsMotivationSectionProps> = ({
  draft,
  isEditing,
  onUpdateDraft
}) => {
  return (
    <Section title="Goals & Motivation" icon={<Dumbbell className="h-5 w-5 text-rose-600" />}>
      <fieldset disabled={!isEditing} className="grid md:grid-cols-2 gap-5">
        <div>
          <RequiredLabel>Primary Goal</RequiredLabel>
          <Input
            value={draft?.primaryGoal || ""}
            onChange={(e) => onUpdateDraft({ primaryGoal: e.target.value })}
            required
            className={!draft?.primaryGoal && isEditing ? "border-red-300 focus:border-red-500" : ""}
            placeholder="e.g., Lose 10kg, Build muscle, Improve endurance"
          />
        </div>
        <div>
          <Label>Target Timeline</Label>
          <Select
            value={draft?.targetTimeline || "SIX_MONTHS"}
            onChange={(e) =>
              onUpdateDraft({
                targetTimeline: e.target.value as Profile["targetTimeline"],
              })
            }
          >
            <option value="THREE_MONTHS">3 Months</option>
            <option value="SIX_MONTHS">6 Months</option>
            <option value="TWELVE_MONTHS">12 Months</option>
          </Select>
        </div>

        <div className="md:col-span-2">
          <Label>Previous Challenges</Label>
          <Textarea
            value={draft?.previousChallenges || ""}
            onChange={(e) =>
              onUpdateDraft({ previousChallenges: e.target.value })
            }
          />
        </div>

        <div className="md:col-span-2">
          <Label>Success Measurement</Label>
          <Textarea
            value={draft?.successMeasurement || ""}
            onChange={(e) =>
              onUpdateDraft({ successMeasurement: e.target.value })
            }
          />
        </div>
      </fieldset>
    </Section>
  );
};
