"use client";

import React, { useMemo, useState } from "react";
import {
  Calendar,
  Edit3,
  Mail,
  Phone,
  User2,
  HeartPulse,
  Bell,
  Dumbbell,
  Clock,
} from "lucide-react";
import Image from "next/image";
import clsx from "clsx";

/* -------------------- Types -------------------- */
type NotificationPrefs = {
  email: boolean;
  sms: boolean;
  push: boolean;
  classReminders: boolean;
  workoutReminders: boolean;
};

type Profile = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dob: string;
  gender: "Male" | "Female" | "Other";
  address: string;
  emergencyContact: string;
  emergencyPhone: string;

  height: string;
  weight: string;
  fitnessGoals: string[];
  medicalConditions: string;
  previousInjuries: string;

  occupation: string;
  preferredWorkoutTime: string;
  sleepHours: "5-6 hours" | "6-7 hours" | "7-8 hours" | "8+ hours";
  stressLevel: "Low" | "Moderate" | "High";
  availableDays: string[];

  primaryGoal: string;
  targetTimeline: "3 Months" | "6 Months" | "12 Months";
  previousChallenges: string;
  successMeasurement: string;

  notifications: NotificationPrefs;
};

/* -------------------- Data -------------------- */
const initialProfile: Profile = {
  firstName: "Sarah",
  lastName: "Johnson",
  email: "sarah.j@email.com",
  phone: "+1 (555) 123-4567",
  dob: "15-03-1992",
  gender: "Female",
  address: "123 Fitness Street, Gym City, GC 12345",
  emergencyContact: "John Johnson",
  emergencyPhone: "+1 (555) 987-6543",

  height: `5'6"`,
  weight: "140 lbs",
  fitnessGoals: ["Weight Loss", "Muscle Gain", "General Health"],
  medicalConditions: "None",
  previousInjuries: "Previous knee injury (2020) - fully recovered",

  occupation: "Marketing Manager",
  preferredWorkoutTime: "Morning (7AM - 10AM)",
  sleepHours: "7-8 hours",
  stressLevel: "Moderate",
  availableDays: ["Monday", "Wednesday", "Friday", "Saturday"],

  primaryGoal: "Improve Overall Health",
  targetTimeline: "6 Months",
  previousChallenges: "Inconsistent schedule due to work commitments",
  successMeasurement:
    "Increased energy levels, consistent workout routine, improved strength",

  notifications: {
    email: true,
    sms: false,
    push: true,
    classReminders: true,
    workoutReminders: true,
  },
};

/* -------------------- Small UI helpers -------------------- */
const Section = ({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
    <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2">
      {icon}
      <h3 className="text-lg font-semibold">{title}</h3>
    </div>
    <div className="p-6">{children}</div>
  </div>
);

const Label = ({ children }: { children: React.ReactNode }) => (
  <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200 mb-1">
    {children}
  </label>
);

/** Single source of truth for control styles (readable when disabled) */
const baseControl =
  "w-full rounded-lg border px-3 py-2 transition text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 " +
  "bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 " +
  "disabled:opacity-100 disabled:bg-zinc-50 dark:disabled:bg-zinc-800 " +
  "disabled:text-zinc-900 dark:disabled:text-zinc-100 disabled:cursor-not-allowed disabled:placeholder:text-zinc-400";

const Input = ({
  disabled,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input {...props} disabled={disabled} className={clsx(baseControl, className)} />
);

const Select = ({
  disabled,
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <select
    {...props}
    disabled={disabled}
    className={clsx(baseControl, "pr-8", className)}
  >
    {children}
  </select>
);

const Textarea = ({
  disabled,
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea
    {...props}
    disabled={disabled}
    className={clsx(baseControl, "min-h-[72px]", className)}
  />
);

const Chip = ({
  selected,
  children,
  onClick,
  disabled,
}: {
  selected?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={clsx(
      "px-3 py-1.5 rounded-full text-sm border transition",
      selected
        ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-800"
        : "bg-zinc-50 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
      disabled && "opacity-60 cursor-not-allowed"
    )}
  >
    {children}
  </button>
);

const Toggle = ({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) => (
  <button
    type="button"
    onClick={() => !disabled && onChange(!checked)}
    className={clsx(
      "inline-flex h-6 w-11 items-center rounded-full transition",
      checked ? "bg-emerald-500" : "bg-zinc-300 dark:bg-zinc-700",
      disabled && "opacity-60 cursor-not-allowed"
    )}
    aria-pressed={checked}
  >
    <span
      className={clsx(
        "inline-block h-5 w-5 rounded-full bg-white translate-x-0.5 transition",
        checked && "translate-x-[22px]"
      )}
    />
  </button>
);

/* -------------------- Page -------------------- */
export default function ProfilePage() {
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [draft, setDraft] = useState<Profile>(initialProfile);

  const stats = useMemo(
    () => ({ since: "Jan 2024", checkins: 47, classes: 23, level: "Intermediate" }),
    []
  );

  const startEdit = () => {
    setDraft(profile);
    setIsEditing(true);
  };
  const save = () => {
    // TODO: call API later
    setProfile(draft);
    setIsEditing(false);
  };
  const cancel = () => {
    setDraft(profile);
    setIsEditing(false);
  };

  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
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

  return (
    <div className="min-h-screen px-4 md:px-6 py-6">
      <h1 className="text-3xl font-bold mb-6">Profile Settings</h1>

      <div className="grid grid-cols-1 lg:grid-cols-[320px,1fr] gap-6">
        {/* Left card */}
        <aside className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6">
          <div className="flex flex-col items-center gap-3">
            <div className="relative h-24 w-24">
              <Image
                alt="Profile"
                src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?q=80&w=300"
                fill
                className="object-cover rounded-full"
              />
              <div className="absolute -bottom-1 -right-1 bg-rose-600 text-white p-1 rounded-full">
                <CameraBadge />
              </div>
            </div>

            <div className="text-center">
              <div className="text-xl font-semibold text-rose-600">Sarah Johnson</div>
              <div className="text-sm text-zinc-500">Premium Member</div>
            </div>

            <span className="text-xs px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">
              Active
            </span>
          </div>

          <div className="my-6 h-px bg-zinc-200 dark:bg-zinc-800" />

          <dl className="space-y-3 text-sm">
            <Row label="Member Since" value={stats.since} />
            <Row label="Check-ins" value={`${stats.checkins} times`} />
            <Row label="Classes Attended" value={`${stats.classes} classes`} />
            <Row label="Fitness Level" value={stats.level} />
          </dl>
        </aside>

        {/* Right content */}
        <main className="space-y-6">
          {/* Action bar */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-zinc-500">
              Update your personal information, preferences, and account settings
            </p>
            {!isEditing ? (
              <button
                onClick={startEdit}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-white shadow-sm hover:bg-rose-700"
              >
                <Edit3 size={18} />
                Edit Profile
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={cancel}
                  className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-zinc-800 dark:text-zinc-100"
                >
                  Cancel
                </button>
                <button
                  onClick={save}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700"
                >
                  Save Changes
                </button>
              </div>
            )}
          </div>

          {/* Personal Information */}
          <Section title="Personal Information" icon={<User2 className="h-5 w-5 text-rose-600" />}>
            <fieldset disabled={!isEditing} className="grid md:grid-cols-2 gap-5">
              <div>
                <Label>First Name</Label>
                <Input
                  value={draft.firstName}
                  onChange={(e) => setDraft({ ...draft, firstName: e.target.value })}
                />
              </div>
              <div>
                <Label>Last Name</Label>
                <Input
                  value={draft.lastName}
                  onChange={(e) => setDraft({ ...draft, lastName: e.target.value })}
                />
              </div>

              <div>
                <Label>Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <Input
                    className="pl-9"
                    value={draft.email}
                    onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label>Phone</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <Input
                    className="pl-9"
                    value={draft.phone}
                    onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label>Date of Birth</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <Input
                    className="pl-9"
                    value={draft.dob}
                    onChange={(e) => setDraft({ ...draft, dob: e.target.value })}
                    placeholder="dd-mm-yyyy"
                  />
                </div>
              </div>

              <div>
                <Label>Gender</Label>
                <Select
                  value={draft.gender}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      gender: e.target.value as Profile["gender"],
                    })
                  }
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Label>Address</Label>
                <Input
                  value={draft.address}
                  onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                />
              </div>

              <div>
                <Label>Emergency Contact</Label>
                <Input
                  value={draft.emergencyContact}
                  onChange={(e) => setDraft({ ...draft, emergencyContact: e.target.value })}
                />
              </div>

              <div>
                <Label>Emergency Phone</Label>
                <Input
                  value={draft.emergencyPhone}
                  onChange={(e) => setDraft({ ...draft, emergencyPhone: e.target.value })}
                />
              </div>
            </fieldset>
          </Section>

          {/* Health & Fitness */}
          <Section title="Health & Fitness Information" icon={<HeartPulse className="h-5 w-5 text-rose-600" />}>
            <fieldset disabled={!isEditing} className="grid md:grid-cols-2 gap-5">
              <div>
                <Label>Height</Label>
                <Input
                  value={draft.height}
                  onChange={(e) => setDraft({ ...draft, height: e.target.value })}
                />
              </div>
              <div>
                <Label>Weight</Label>
                <Input
                  value={draft.weight}
                  onChange={(e) => setDraft({ ...draft, weight: e.target.value })}
                />
              </div>

              <div className="md:col-span-2">
                <Label>Fitness Goals</Label>
                <div className="flex flex-wrap gap-2">
                  {goalOptions.map((g) => {
                    const selected = draft.fitnessGoals.includes(g);
                    return (
                      <Chip
                        key={g}
                        selected={selected}
                        disabled={!isEditing}
                        onClick={() => {
                          if (!isEditing) return;
                          setDraft((p) => ({
                            ...p,
                            fitnessGoals: selected
                              ? p.fitnessGoals.filter((x) => x !== g)
                              : [...p.fitnessGoals, g],
                          }));
                        }}
                      >
                        {g}
                      </Chip>
                    );
                  })}
                </div>
              </div>

              <div className="md:col-span-2">
                <Label>Medical Conditions</Label>
                <Textarea
                  value={draft.medicalConditions}
                  onChange={(e) =>
                    setDraft({ ...draft, medicalConditions: e.target.value })
                  }
                />
              </div>

              <div className="md:col-span-2">
                <Label>Previous Injuries</Label>
                <Textarea
                  value={draft.previousInjuries}
                  onChange={(e) =>
                    setDraft({ ...draft, previousInjuries: e.target.value })
                  }
                />
              </div>
            </fieldset>
          </Section>

          {/* Lifestyle & Schedule */}
          <Section title="Lifestyle & Schedule" icon={<Clock className="h-5 w-5 text-rose-600" />}>
            <fieldset disabled={!isEditing} className="grid md:grid-cols-2 gap-5">
              <div>
                <Label>Occupation</Label>
                <Input
                  value={draft.occupation}
                  onChange={(e) => setDraft({ ...draft, occupation: e.target.value })}
                />
              </div>

              <div>
                <Label>Preferred Workout Time</Label>
                <Select
                  value={draft.preferredWorkoutTime}
                  onChange={(e) =>
                    setDraft({ ...draft, preferredWorkoutTime: e.target.value })
                  }
                >
                  {[
                    "Morning (6AM - 12PM)",
                    "Morning (7AM - 10AM)",
                    "Afternoon (12PM - 5PM)",
                    "Evening (5PM - 9PM)",
                  ].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </Select>
              </div>

              <div>
                <Label>Sleep Hours</Label>
                <Select
                  value={draft.sleepHours}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      sleepHours: e.target.value as Profile["sleepHours"],
                    })
                  }
                >
                  <option>5-6 hours</option>
                  <option>6-7 hours</option>
                  <option>7-8 hours</option>
                  <option>8+ hours</option>
                </Select>
              </div>

              <div>
                <Label>Stress Level</Label>
                <Select
                  value={draft.stressLevel}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      stressLevel: e.target.value as Profile["stressLevel"],
                    })
                  }
                >
                  <option>Low</option>
                  <option>Moderate</option>
                  <option>High</option>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Label>Available Days</Label>
                <div className="flex flex-wrap gap-2">
                  {days.map((d) => {
                    const selected = draft.availableDays.includes(d);
                    return (
                      <Chip
                        key={d}
                        selected={selected}
                        disabled={!isEditing}
                        onClick={() => {
                          if (!isEditing) return;
                          setDraft((p) => ({
                            ...p,
                            availableDays: selected
                              ? p.availableDays.filter((x) => x !== d)
                              : [...p.availableDays, d],
                          }));
                        }}
                      >
                        {d}
                      </Chip>
                    );
                  })}
                </div>
              </div>
            </fieldset>
          </Section>

          {/* Goals & Motivation */}
          <Section title="Goals & Motivation" icon={<Dumbbell className="h-5 w-5 text-rose-600" />}>
            <fieldset disabled={!isEditing} className="grid md:grid-cols-2 gap-5">
              <div>
                <Label>Primary Goal</Label>
                <Input
                  value={draft.primaryGoal}
                  onChange={(e) => setDraft({ ...draft, primaryGoal: e.target.value })}
                />
              </div>
              <div>
                <Label>Target Timeline</Label>
                <Select
                  value={draft.targetTimeline}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      targetTimeline: e.target.value as Profile["targetTimeline"],
                    })
                  }
                >
                  <option>3 Months</option>
                  <option>6 Months</option>
                  <option>12 Months</option>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Label>Previous Challenges</Label>
                <Textarea
                  value={draft.previousChallenges}
                  onChange={(e) =>
                    setDraft({ ...draft, previousChallenges: e.target.value })
                  }
                />
              </div>

              <div className="md:col-span-2">
                <Label>Success Measurement</Label>
                <Textarea
                  value={draft.successMeasurement}
                  onChange={(e) =>
                    setDraft({ ...draft, successMeasurement: e.target.value })
                  }
                />
              </div>
            </fieldset>
          </Section>

          {/* Notification Preferences */}
          <Section title="Notification Preferences" icon={<Bell className="h-5 w-5 text-rose-600" />}>
            <fieldset disabled={!isEditing} className="space-y-4">
              <NotifyRow
                title="Email Notifications"
                subtitle="Receive updates via email"
                value={draft.notifications.email}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    notifications: { ...draft.notifications, email: v },
                  })
                }
                disabled={!isEditing}
              />
              <NotifyRow
                title="SMS Notifications"
                subtitle="Receive text messages"
                value={draft.notifications.sms}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    notifications: { ...draft.notifications, sms: v },
                  })
                }
                disabled={!isEditing}
              />
              <NotifyRow
                title="Push Notifications"
                subtitle="Mobile app notifications"
                value={draft.notifications.push}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    notifications: { ...draft.notifications, push: v },
                  })
                }
                disabled={!isEditing}
              />
              <NotifyRow
                title="Class Reminders"
                subtitle="Reminders before booked classes"
                value={draft.notifications.classReminders}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    notifications: { ...draft.notifications, classReminders: v },
                  })
                }
                disabled={!isEditing}
              />
              <NotifyRow
                title="Workout Reminders"
                subtitle="Daily reminders to stay active"
                value={draft.notifications.workoutReminders}
                onChange={(v) =>
                  setDraft({
                    ...draft,
                    notifications: { ...draft.notifications, workoutReminders: v },
                  })
                }
                disabled={!isEditing}
              />
            </fieldset>
          </Section>
        </main>
      </div>
    </div>
  );
}

/* -------------------- Tiny subcomponents -------------------- */
const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-center justify-between">
    <dt className="text-zinc-500">{label}</dt>
    <dd className="font-medium text-zinc-900 dark:text-zinc-100">{value}</dd>
  </div>
);

const NotifyRow = ({
  title,
  subtitle,
  value,
  onChange,
  disabled,
}: {
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) => (
  <div className="flex items-center justify-between rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/40 px-4 py-3">
    <div>
      <div className="font-medium text-zinc-900 dark:text-zinc-100">{title}</div>
      <div className="text-sm text-zinc-500">{subtitle}</div>
    </div>
    <Toggle checked={value} onChange={onChange} disabled={disabled} />
  </div>
);

const CameraBadge = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
    <path d="M9.5 3h5l1 2H19a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h3l1-2Zm2.5 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z" />
  </svg>
);
