import React from "react";
import { Clock } from "lucide-react";
import { Profile } from "@/types/member/profile";
import { Section } from "../ui/Section";
import { Label, Input, Select } from "../ui/FormControls";
import { Chip } from "../ui/Chip";

interface LifestyleScheduleSectionProps {
  draft: Profile | null;
  isEditing: boolean;
  onUpdateDraft: (updates: Partial<Profile>) => void;
}

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const workoutTimes = [
  "Morning (6AM - 12PM)",
  "Morning (7AM - 10AM)",
  "Afternoon (12PM - 5PM)",
  "Evening (5PM - 9PM)",
];

export const LifestyleScheduleSection: React.FC<LifestyleScheduleSectionProps> = ({
  draft,
  isEditing,
  onUpdateDraft
}) => {
  return (
    <Section title="Lifestyle & Schedule" icon={<Clock className="h-5 w-5 text-rose-600" />}>
      <fieldset disabled={!isEditing} className="grid md:grid-cols-2 gap-5">
        <div>
          <Label>Occupation</Label>
          <Input
            value={draft?.occupation || ""}
            onChange={(e) => onUpdateDraft({ occupation: e.target.value })}
          />
        </div>

        <div>
          <Label>Preferred Workout Time</Label>
          <Select
            value={draft?.preferredWorkoutTime || ""}
            onChange={(e) =>
              onUpdateDraft({ preferredWorkoutTime: e.target.value })
            }
          >
            <option value="">Select time</option>
            {workoutTimes.map((time) => (
              <option key={time} value={time}>{time}</option>
            ))}
          </Select>
        </div>

        <div>
          <Label>Sleep Hours</Label>
          <Select
            value={draft?.sleepHours || "SEVEN_TO_EIGHT"}
            onChange={(e) =>
              onUpdateDraft({
                sleepHours: e.target.value as Profile["sleepHours"],
              })
            }
          >
            <option value="FIVE_TO_SIX">5-6 hours</option>
            <option value="SIX_TO_SEVEN">6-7 hours</option>
            <option value="SEVEN_TO_EIGHT">7-8 hours</option>
            <option value="EIGHT_PLUS">8+ hours</option>
          </Select>
        </div>

        <div>
          <Label>Stress Level</Label>
          <Select
            value={draft?.stressLevel || "MODERATE"}
            onChange={(e) =>
              onUpdateDraft({
                stressLevel: e.target.value as Profile["stressLevel"],
              })
            }
          >
            <option value="LOW">Low</option>
            <option value="MODERATE">Moderate</option>
            <option value="HIGH">High</option>
          </Select>
        </div>

        <div className="md:col-span-2">
          <Label>Available Days</Label>
          <div className="flex flex-wrap gap-2">
            {days.map((day) => {
              const selected = draft?.availableDays?.includes(day) || false;
              return (
                <Chip
                  key={day}
                  selected={selected}
                  disabled={!isEditing}
                  onClick={() => {
                    if (!isEditing || !draft) return;
                    onUpdateDraft({
                      availableDays: selected
                        ? draft.availableDays.filter((x) => x !== day)
                        : [...draft.availableDays, day],
                    });
                  }}
                >
                  {day}
                </Chip>
              );
            })}
          </div>
        </div>
      </fieldset>
    </Section>
  );
};
