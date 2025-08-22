import React from "react";
import { Bell } from "lucide-react";
import { Profile } from "@/types/member/profile";
import { Section } from "../ui/Section";
import { NotifyRow } from "../ui/Toggle";

interface NotificationSectionProps {
  draft: Profile | null;
  isEditing: boolean;
  onUpdateDraft: (updates: Partial<Profile>) => void;
}

export const NotificationSection: React.FC<NotificationSectionProps> = ({
  draft,
  isEditing,
  onUpdateDraft
}) => {
  return (
    <Section title="Notification Preferences" icon={<Bell className="h-5 w-5 text-rose-600" />}>
      <fieldset disabled={!isEditing} className="space-y-4">
        <NotifyRow
          title="Email Notifications"
          subtitle="Receive updates via email"
          value={draft?.notifications?.email || false}
          onChange={(v) =>
            onUpdateDraft({
              notifications: { ...draft?.notifications!, email: v },
            })
          }
          disabled={!isEditing}
        />
        <NotifyRow
          title="SMS Notifications"
          subtitle="Receive text messages"
          value={draft?.notifications?.sms || false}
          onChange={(v) =>
            onUpdateDraft({
              notifications: { ...draft?.notifications!, sms: v },
            })
          }
          disabled={!isEditing}
        />
        <NotifyRow
          title="Push Notifications"
          subtitle="Mobile app notifications"
          value={draft?.notifications?.push || false}
          onChange={(v) =>
            onUpdateDraft({
              notifications: { ...draft?.notifications!, push: v },
            })
          }
          disabled={!isEditing}
        />
        <NotifyRow
          title="Class Reminders"
          subtitle="Reminders before booked classes"
          value={draft?.notifications?.classReminders || false}
          onChange={(v) =>
            onUpdateDraft({
              notifications: { ...draft?.notifications!, classReminders: v },
            })
          }
          disabled={!isEditing}
        />
        <NotifyRow
          title="Workout Reminders"
          subtitle="Daily reminders to stay active"
          value={draft?.notifications?.workoutReminders || false}
          onChange={(v) =>
            onUpdateDraft({
              notifications: { ...draft?.notifications!, workoutReminders: v },
            })
          }
          disabled={!isEditing}
        />
      </fieldset>
    </Section>
  );
};
