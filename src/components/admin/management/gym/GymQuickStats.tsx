"use client";
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, UserCheck, Shield, Calendar, DollarSign, IndianRupee } from "lucide-react";

type Props = {
  members: number;
  admins: number;
  activeMembers: number;
  staff: number;
  classes: number;
  plans: number;
};

const StatItem = ({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  color: string;
}) => (
  <div className="flex items-center justify-between">
    <div className={`flex items-center space-x-3 font-medium ${color}`}>
      <Icon className="w-5 h-5" />
      <span>{label}</span>
    </div>
    <span className={`text-xl font-bold ${color}`}>{value}</span>
  </div>
);

export const GymQuickStats: React.FC<Props> = ({
  members,
  admins,
  activeMembers,
  staff,
  classes,
  plans,
}) => {
  const getColor = (stat: string) => {
    const colors: Record<string, string> = {
      members: "text-blue-600",
      admins: "text-yellow-600",
      activeMembers: "text-green-600",
      staff: "text-purple-600",
      classes: "text-indigo-600",
      plans: "text-red-600",
    };
    return colors[stat] || "text-gray-600";
  };

  return (
    <Card className="bg-white shadow-md p-0 pb-10">
      <CardHeader className="bg-background rounded-t-lg text-white p-2">
        <CardTitle className="font-bold text-lg m-0 p-0 text-center">
          Quick Stats
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <StatItem
          icon={Users}
          label="Total Members"
          value={members}
          color={getColor("members")}
        />
        <StatItem
          icon={UserCheck}
          label="Admins"
          value={admins}
          color={getColor("admins")}
        />
        <StatItem
          icon={UserCheck}
          label="Active Members"
          value={activeMembers}
          color={getColor("activeMembers")}
        />
        <StatItem
          icon={Shield}
          label="Staff"
          value={staff}
          color={getColor("staff")}
        />
        <StatItem
          icon={Calendar}
          label="Classes"
          value={classes}
          color={getColor("classes")}
        />
        <StatItem
          icon={IndianRupee}
          label="Plans"
          value={plans}
          color={getColor("plans")}
        />
      </CardContent>
    </Card>
  );
};
