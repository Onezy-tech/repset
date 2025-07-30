"use client";
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { User, Users, UserPlus, Calendar } from "lucide-react";
import Link from "next/link";

type UserRole = {
  id: string;
  role: "ADMIN" | "STAFF" | "MEMBER";
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    imageUrl: string | null;
  };
};

type Props = {
  userRoles: UserRole[];
  totalCount: number;
  gymId: string;
};

export const GymMembersOverview: React.FC<Props> = ({
  userRoles,
  totalCount,
  gymId,
}) => {
  const members = userRoles.filter((role) => role.role === "MEMBER");
  const staff = userRoles.filter((role) => role.role === "STAFF");
  const admins = userRoles.filter((role) => role.role === "ADMIN");

  // Get recent members (last 5)
  const recentMembers = members
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 5);

  const getRoleBadgeVariant = (role: string) => {
    switch (role) {
      case "ADMIN":
        return "default";
      case "STAFF":
        return "secondary";
      case "MEMBER":
        return "outline";
      default:
        return "outline";
    }
  };

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Total Members
                </p>
                <p className="text-2xl font-bold text-blue-600">
                  {members.length}
                </p>
              </div>
              <div className="p-3 bg-blue-100 rounded-full">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Staff</p>
                <p className="text-2xl font-bold text-green-600">
                  {staff.length}
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-full">
                <User className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Admins</p>
                <p className="text-2xl font-bold text-purple-600">
                  {admins.length}
                </p>
              </div>
              <div className="p-3 bg-purple-100 rounded-full">
                <User className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Members */}
      <Card className="bg-white">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center text-black">
            <UserPlus className="w-5 h-5 mr-2" />
            Recent Members
          </CardTitle>
          <Link className="" href={`/admin/${gymId}/management/members`}>
            View All Members
          </Link>
        </CardHeader>
        <CardContent>
          {recentMembers.length > 0 ? (
            <div className="space-y-3">
              {recentMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                    {member.user.imageUrl ? (
                      <img
                        src={member.user.imageUrl}
                        alt={member.user.name || member.user.email}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-sm truncate">
                      {member.user.name || member.user.email}
                    </h3>
                    <p className="text-xs text-gray-600 truncate">
                      {member.user.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={getRoleBadgeVariant(member.role)}
                      className="text-xs"
                    >
                      {member.role}
                    </Badge>
                    <div className="flex items-center text-xs text-gray-500">
                      <Calendar className="w-3 h-3 mr-1" />
                      {new Date(member.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500 py-8">
              No members have joined yet
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
