import React from "react";
import Image from "next/image";
import clsx from "clsx";
import { Profile, ProfileStats, SubscriptionStatus, MembershipStatusInfo } from "@/types/member/profile";
import { formatDate, getDisplayName } from "@/lib/member/profile-utils";
import { Row, CameraBadge } from "./ui/SmallComponents";

interface ProfileSidebarProps {
  profile: Profile;
  stats: ProfileStats;
  subscriptions: any[];
  profileUserName?: string;
}

export const ProfileSidebar: React.FC<ProfileSidebarProps> = ({
  profile,
  stats,
  subscriptions,
  profileUserName
}) => {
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

  const getMembershipStatus = (): MembershipStatusInfo => {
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
  const displayName = getDisplayName(profile, profileUserName);

  return (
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
      </dl>
    </aside>
  );
};
