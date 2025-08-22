"use client";

import React, { useState, useEffect } from "react";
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
import { api } from "@/trpc/provider";
import { toast } from "sonner";
import { useParams } from "next/navigation";

/* -------------------- Types -------------------- */
type NotificationPrefs = {
  email: boolean;
  sms: boolean;
  push: boolean;
  classReminders: boolean;
  workoutReminders: boolean;
};

type GymSubscription = {
  status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'SUSPENDED' | string;
  plan?: {
    name?: string;
  };
  // Add other fields as needed
};

type Profile = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: "MALE" | "FEMALE" | "OTHER";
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
  sleepHours: "FIVE_TO_SIX" | "SIX_TO_SEVEN" | "SEVEN_TO_EIGHT" | "EIGHT_PLUS";
  stressLevel: "LOW" | "MODERATE" | "HIGH";
  availableDays: string[];

  primaryGoal: string;
  targetTimeline: "THREE_MONTHS" | "SIX_MONTHS" | "TWELVE_MONTHS";
  previousChallenges: string;
  successMeasurement: string;

  notifications: NotificationPrefs;

  gymSubscriptions?: GymSubscription[];
};

// Helper functions to transform data between API and form formats
const transformApiDataToFormData = (apiData: any): Profile => {
  const user = apiData?.user || {};
  const profile = apiData || {};
  
  return {
    firstName: profile.firstName || "",
    lastName: profile.lastName || "",
    email: user.email || "",
    phone: user.phone || "",
    dateOfBirth: profile.dateOfBirth ? new Date(profile.dateOfBirth).toISOString().split('T')[0] : "",
    gender: profile.gender || "MALE",
    address: profile.address || "",
    emergencyContact: profile.emergencyContact || "",
    emergencyPhone: profile.emergencyPhone || "",

    height: profile.height || "",
    weight: profile.weight || "",
    fitnessGoals: profile.fitnessGoals || [],
    medicalConditions: profile.medicalConditions || "",
    previousInjuries: profile.previousInjuries || "",

    occupation: profile.occupation || "",
    preferredWorkoutTime: profile.preferredWorkoutTime || "",
    sleepHours: profile.sleepHours || "SEVEN_TO_EIGHT",
    stressLevel: profile.stressLevel || "MODERATE",
    availableDays: profile.availableDays || [],

    primaryGoal: profile.primaryGoal || "",
    targetTimeline: profile.targetTimeline || "SIX_MONTHS",
    previousChallenges: profile.previousChallenges || "",
    successMeasurement: profile.successMeasurement || "",

    notifications: {
      email: profile.emailNotifications ?? true,
      sms: profile.smsNotifications ?? false,
      push: profile.pushNotifications ?? true,
      classReminders: profile.classReminders ?? true,
      workoutReminders: profile.workoutReminders ?? true,
    },
    gymSubscriptions: profile.gymSubscriptions || [],
  };
};

const transformFormDataToApiData = (formData: Profile) => {
  return {
    firstName: formData.firstName || undefined,
    lastName: formData.lastName || undefined,
    dateOfBirth: formData.dateOfBirth ? new Date(formData.dateOfBirth).toISOString() : undefined,
    gender: formData.gender || undefined,
    address: formData.address || undefined,
    emergencyContact: formData.emergencyContact || undefined,
    emergencyPhone: formData.emergencyPhone || undefined,

    height: formData.height || undefined,
    weight: formData.weight || undefined,
    fitnessGoals: formData.fitnessGoals || [],
    medicalConditions: formData.medicalConditions || undefined,
    previousInjuries: formData.previousInjuries || undefined,

    occupation: formData.occupation || undefined,
    preferredWorkoutTime: formData.preferredWorkoutTime || undefined,
    sleepHours: formData.sleepHours || undefined,
    stressLevel: formData.stressLevel || undefined,
    availableDays: formData.availableDays || [],

    primaryGoal: formData.primaryGoal || undefined,
    targetTimeline: formData.targetTimeline || undefined,
    previousChallenges: formData.previousChallenges || undefined,
    successMeasurement: formData.successMeasurement || undefined,

    emailNotifications: formData.notifications.email,
    smsNotifications: formData.notifications.sms,
    pushNotifications: formData.notifications.push,
    classReminders: formData.notifications.classReminders,
    workoutReminders: formData.notifications.workoutReminders,
  };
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
  const params = useParams();
  const gymId = params.gymId as string;
  
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<Profile | null>(null);

  // API hooks
  const utils = api.useContext();
  const { data: profileData, isLoading, error } = api.memberProfile.getProfileWithStats.useQuery();
  const updateProfileMutation = api.memberProfile.updateProfile.useMutation({
    onSuccess: () => {
      toast.success("Profile updated successfully!");
      setIsEditing(false);
      // Invalidate queries to refetch data
      utils.memberProfile.getProfileWithStats.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update profile");
    },
  });

  // Initialize profile data when loaded
  useEffect(() => {
    if (profileData?.data?.profile) {
      const formProfile = transformApiDataToFormData(profileData.data.profile);
      setDraft(formProfile);
    }
  }, [profileData]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen px-4 md:px-6 py-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-rose-600 mx-auto"></div>
          <p className="mt-4 text-lg">Loading your profile...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen px-4 md:px-6 py-6 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 text-lg">Failed to load profile</p>
          <p className="text-sm text-gray-500 mt-2">{error.message}</p>
        </div>
      </div>
    );
  }

  const profile = draft || transformApiDataToFormData(profileData?.data?.profile);
  const stats = profileData?.data?.stats || {
    since: new Date(),
    checkins: 0,
    classes: 0,
    level: "Beginner"
  };

  // Extract subscription information
  // Define SubscriptionStatus type to match all used status strings
  type SubscriptionStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'SUSPENDED' | string;

  const subscriptions = profileData?.data?.gymSubscriptions || [];
  
  // Get the most recent subscription (or the active one if it exists)
  const currentSubscription = subscriptions.find(
    (sub: { status: SubscriptionStatus }) => sub.status === 'ACTIVE'
  ) || subscriptions[0];

  // Helper functions for membership display
  const getMembershipPlan = () => {
    if (!currentSubscription) return "Free Member";
    
    // Show the actual plan name regardless of status
    const planName = currentSubscription.plan?.name || "Basic Plan";
    return planName;
  };

  const getMembershipStatus = () => {
    if (!currentSubscription) {
      return { text: "No Subscription", className: "bg-gray-100 text-gray-700" };
    }
    
    switch (currentSubscription.status as SubscriptionStatus) {
      case 'ACTIVE':
        return { text: "Active", className: "bg-emerald-100 text-emerald-700" };
      case 'EXPIRED':
        return { text: "Expired", className: "bg-red-100 text-red-700" };
      case 'CANCELLED':
        return { text: "Cancelled", className: "bg-orange-100 text-orange-700" };
      case 'SUSPENDED':
        return { text: "Suspended", className: "bg-yellow-100 text-yellow-700" };
      default:
        return { text: "Unknown", className: "bg-gray-100 text-gray-700" };
    }
  };

  const membershipStatus = getMembershipStatus();

  const startEdit = () => {
    setIsEditing(true);
  };

  const save = async () => {
    if (!draft) return;
    
    const apiPayload = transformFormDataToApiData(draft);
    updateProfileMutation.mutate(apiPayload);
  };

  const cancel = () => {
    if (profileData?.data?.profile) {
      setDraft(transformApiDataToFormData(profileData.data.profile));
    }
    setIsEditing(false);
  };

  const updateDraft = (updates: Partial<Profile>) => {
    if (draft) {
      setDraft({ ...draft, ...updates });
    }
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

  // Display user's name from the actual data
  const displayName = profile.firstName && profile.lastName 
    ? `${profile.firstName} ${profile.lastName}`
    : profileData?.data?.profile?.user?.name || "Member";

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', { 
      month: 'short', 
      year: 'numeric' 
    }).format(new Date(date));
  };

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
              <div className="text-xl font-semibold text-rose-600">{displayName}</div>
              <div className="text-sm text-zinc-500">{getMembershipPlan()}</div>
            </div>

            <span className={clsx("text-xs px-2 py-1 rounded-full", membershipStatus.className)}>
              {membershipStatus.text}
            </span>
          </div>

          <div className="my-6 h-px bg-zinc-200 dark:bg-zinc-800" />

          <dl className="space-y-3 text-sm">
            <Row label="Member Since" value={formatDate(stats.since)} />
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
                <div>
                <button
                  onClick={save}
                  disabled={updateProfileMutation.isPending}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                </button>
              </div>
              </div>
            )}
          </div>

          {/* Personal Information */}
          <Section title="Personal Information" icon={<User2 className="h-5 w-5 text-rose-600" />}>
            <fieldset disabled={!isEditing} className="grid md:grid-cols-2 gap-5">
              <div>
                <Label>First Name</Label>
                <Input
                  value={draft?.firstName || ""}
                  onChange={(e) => updateDraft({ firstName: e.target.value })}
                />
              </div>
              <div>
                <Label>Last Name</Label>
                <Input
                  value={draft?.lastName || ""}
                  onChange={(e) => updateDraft({ lastName: e.target.value })}
                />
              </div>

              <div>
                <Label>Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <Input
                    className="pl-9"
                    value={profile.email}
                    disabled={true}
                    title="Email cannot be changed"
                  />
                </div>
              </div>

              <div>
                <Label>Phone</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <Input
                    className="pl-9"
                    value={profile.phone}
                    disabled={true}
                    title="Phone number is managed through your account settings"
                  />
                </div>
              </div>

              <div>
                <Label>Date of Birth</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <Input
                    className="pl-9"
                    type="date"
                    value={draft?.dateOfBirth || ""}
                    onChange={(e) => updateDraft({ dateOfBirth: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label>Gender</Label>
                <Select
                  value={draft?.gender || "MALE"}
                  onChange={(e) =>
                    updateDraft({
                      gender: e.target.value as Profile["gender"],
                    })
                  }
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Label>Address</Label>
                <Input
                  value={draft?.address || ""}
                  onChange={(e) => updateDraft({ address: e.target.value })}
                />
              </div>

              <div>
                <Label>Emergency Contact</Label>
                <Input
                  value={draft?.emergencyContact || ""}
                  onChange={(e) => updateDraft({ emergencyContact: e.target.value })}
                />
              </div>

              <div>
                <Label>Emergency Phone</Label>
                <Input
                  value={draft?.emergencyPhone || ""}
                  onChange={(e) => updateDraft({ emergencyPhone: e.target.value })}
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
                  value={draft?.height || ""}
                  onChange={(e) => updateDraft({ height: e.target.value })}
                />
              </div>
              <div>
                <Label>Weight</Label>
                <Input
                  value={draft?.weight || ""}
                  onChange={(e) => updateDraft({ weight: e.target.value })}
                />
              </div>

              <div className="md:col-span-2">
                <Label>Fitness Goals</Label>
                <div className="flex flex-wrap gap-2">
                  {goalOptions.map((g) => {
                    const selected = draft?.fitnessGoals?.includes(g) || false;
                    return (
                      <Chip
                        key={g}
                        selected={selected}
                        disabled={!isEditing}
                        onClick={() => {
                          if (!isEditing || !draft) return;
                          updateDraft({
                            fitnessGoals: selected
                              ? draft.fitnessGoals.filter((x) => x !== g)
                              : [...draft.fitnessGoals, g],
                          });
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
                  value={draft?.medicalConditions || ""}
                  onChange={(e) =>
                    updateDraft({ medicalConditions: e.target.value })
                  }
                />
              </div>

              <div className="md:col-span-2">
                <Label>Previous Injuries</Label>
                <Textarea
                  value={draft?.previousInjuries || ""}
                  onChange={(e) =>
                    updateDraft({ previousInjuries: e.target.value })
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
                  value={draft?.occupation || ""}
                  onChange={(e) => updateDraft({ occupation: e.target.value })}
                />
              </div>

              <div>
                <Label>Preferred Workout Time</Label>
                <Select
                  value={draft?.preferredWorkoutTime || ""}
                  onChange={(e) =>
                    updateDraft({ preferredWorkoutTime: e.target.value })
                  }
                >
                  <option value="">Select time</option>
                  {[
                    "Morning (6AM - 12PM)",
                    "Morning (7AM - 10AM)",
                    "Afternoon (12PM - 5PM)",
                    "Evening (5PM - 9PM)",
                  ].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </Select>
              </div>

              <div>
                <Label>Sleep Hours</Label>
                <Select
                  value={draft?.sleepHours || "SEVEN_TO_EIGHT"}
                  onChange={(e) =>
                    updateDraft({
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
                    updateDraft({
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
                  {days.map((d) => {
                    const selected = draft?.availableDays?.includes(d) || false;
                    return (
                      <Chip
                        key={d}
                        selected={selected}
                        disabled={!isEditing}
                        onClick={() => {
                          if (!isEditing || !draft) return;
                          updateDraft({
                            availableDays: selected
                              ? draft.availableDays.filter((x) => x !== d)
                              : [...draft.availableDays, d],
                          });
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
                  value={draft?.primaryGoal || ""}
                  onChange={(e) => updateDraft({ primaryGoal: e.target.value })}
                />
              </div>
              <div>
                <Label>Target Timeline</Label>
                <Select
                  value={draft?.targetTimeline || "SIX_MONTHS"}
                  onChange={(e) =>
                    updateDraft({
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
                    updateDraft({ previousChallenges: e.target.value })
                  }
                />
              </div>

              <div className="md:col-span-2">
                <Label>Success Measurement</Label>
                <Textarea
                  value={draft?.successMeasurement || ""}
                  onChange={(e) =>
                    updateDraft({ successMeasurement: e.target.value })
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
                value={draft?.notifications?.email || false}
                onChange={(v) =>
                  updateDraft({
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
                  updateDraft({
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
                  updateDraft({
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
                  updateDraft({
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
                  updateDraft({
                    notifications: { ...draft?.notifications!, workoutReminders: v },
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
