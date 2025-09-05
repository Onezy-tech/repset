import { Profile } from "@/types/member/profile";
import React from "react";

interface NotificationSectionProps {
  draft: Profile | null;
  isEditing: boolean;
  onUpdateDraft: (updates: Partial<Profile>) => void;
}

interface ToggleProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

const Toggle: React.FC<ToggleProps> = ({ checked, onChange, disabled }) => (
  <button
    type="button"
    onClick={() => !disabled && onChange(!checked)}
    className={`inline-flex h-7 w-12 sm:h-6 sm:w-11 items-center rounded-full transition-all duration-300 touch-manipulation ${
      checked ? "bg-red-500" : "bg-gray-600"
    } ${disabled ? "opacity-60 cursor-not-allowed" : "hover:scale-105"}`}
    aria-pressed={checked}
  >
    <span
      className={`inline-block h-6 w-6 sm:h-5 sm:w-5 rounded-full bg-white translate-x-0.5 transition-transform duration-300 ${
        checked ? "translate-x-[20px] sm:translate-x-[22px]" : ""
      }`}
    />
  </button>
);

interface NotifyRowProps {
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

const NotifyRow: React.FC<NotifyRowProps> = ({
  title,
  subtitle,
  value,
  onChange,
  disabled,
}) => (
  <div className="flex items-center justify-between rounded-lg bg-gray-700/30 border border-gray-600/50 px-3 py-4 sm:px-4 sm:py-3 hover:bg-gray-700/40 transition-all duration-300 touch-manipulation hover:scale-[1.02]">
    <div className="flex-1 min-w-0 pr-3">
      <div className="font-medium text-white text-base sm:text-sm">{title}</div>
      <div className="text-sm sm:text-xs text-gray-300">{subtitle}</div>
    </div>
    <div className="flex-shrink-0">
      <Toggle checked={value} onChange={onChange} disabled={disabled} />
    </div>
  </div>
);

export const NotificationSection: React.FC<NotificationSectionProps> = ({
  draft,
  isEditing,
  onUpdateDraft
}) => {
  return (
    <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg rounded-xl p-4 sm:p-6 border border-gray-700/50 transition-all duration-300 hover:border-gray-600/70 hover:shadow-lg hover:shadow-gray-900/20">
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
          <i className={`ri-notification-line text-red-500 flex-shrink-0 transition-all duration-300 ${isEditing ? 'animate-pulse' : ''}`}></i>
          <span>Notification Preferences</span>
        </h2>
      </div>

      <fieldset disabled={!isEditing} className="space-y-3 sm:space-y-4">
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
    </div>
  );
};
