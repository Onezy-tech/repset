"use client";
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlusCircle, FilePlus, UserPlus, UserCheck } from "lucide-react";
import Link from "next/link";

type Props = {
  gymId: string;
};

export const GymQuickActions: React.FC<Props> = ({ gymId }) => {
  const actions = [
    {
      href: `/gym/register`,
      label: "Add New Gym",
      icon: PlusCircle,
      color: "bg-red-600 hover:bg-red-700 text-white",
    },
    {
      href: `/admin/${gymId}/management/plans/add`,
      label: "Create Plan",
      icon: FilePlus,
      color: "bg-blue-100 hover:bg-blue-600 text-blue-800",
    },
    {
      href: `/admin/${gymId}/management/members/add`,
      label: "Invite Member",
      icon: UserPlus,
      color: "bg-green-100 hover:bg-green-600 text-green-800",
    },
    {
      href: `/admin/${gymId}/management/staff/add`,
      label: "Add Staff",
      icon: UserCheck,
      color: "bg-purple-100 hover:bg-purple-600 text-purple-800",
    },
  ];

  return (
    <Card className="bg-white shadow-md p-0 pb-4">
      <CardHeader className="bg-background rounded-t-lg text-white p-2">
        <CardTitle className="font-bold text-lg m-0 p-0 text-center">
          Quick Actions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {actions.map((action, index) => {
          const Icon = action.icon;
          return (
            <Button
              key={index}
              asChild
              className={`w-full justify-start font-medium transition-all duration-200 ${action.color}`}
              variant="ghost"
            >
              <Link href={action.href}>
                <Icon className="w-5 h-5 mr-3" />
                <span>{action.label}</span>
              </Link>
            </Button>
          );
        })}
      </CardContent>
    </Card>
  );
};
