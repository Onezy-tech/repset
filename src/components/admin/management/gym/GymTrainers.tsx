"use client";
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User } from "lucide-react";

type UserRole = {
  id: string;
  role: "ADMIN" | "STAFF" | "MEMBER";
  user: {
    id: string;
    name: string | null;
    email: string;
    imageUrl: string | null;
  };
};

type Props = {
  userRoles: UserRole[];
};

export const GymTrainers: React.FC<Props> = ({ userRoles }) => {
  const trainers = userRoles.filter((role) => role.role === "STAFF");

  if (trainers.length === 0) {
    return (
      <Card className="rounded-xl shadow-lg bg-white">
        <CardHeader>
          <CardTitle className="flex items-center text-black">
            Trainers & Staff
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-500">No trainer information available.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Trainers & Staff</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {trainers.map((trainer) => (
            <div
              key={trainer.id}
              className="flex items-center gap-3 p-3 border rounded-lg"
            >
              <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                {trainer.user.imageUrl ? (
                  <img
                    src={trainer.user.imageUrl}
                    alt={trainer.user.name || trainer.user.email}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <User className="w-6 h-6 text-gray-400" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-sm truncate">
                  {trainer.user.name || trainer.user.email}
                </h3>
                <p className="text-xs text-gray-600 truncate">
                  {trainer.user.email}
                </p>
                <Badge variant="secondary" className="text-xs mt-1">
                  {trainer.role}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
