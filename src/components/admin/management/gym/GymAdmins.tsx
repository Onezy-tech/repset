"use client";
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, Crown } from "lucide-react";

type AdminProfile = {
  id: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    imageUrl: string | null;
  };
};

type Props = {
  creator: AdminProfile | null | undefined;
  admins: AdminProfile[] | null | undefined;
};

export const GymAdmins: React.FC<Props> = ({ creator, admins = [] }) => {
  // Early return if no creator data
  if (!creator || !creator.user) {
    return (
      <Card className="rounded-xl shadow-lg bg-white">
        <CardHeader>
          <CardTitle className="flex items-center text-black">
            <Crown className="w-5 h-5 mr-2" />
            Creator
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-sm text-gray-500">
              No administrator information available
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Remove creator from admins list to avoid duplication
  const otherAdmins = admins?.filter((admin) => admin.id !== creator.id) || [];

  console.log("Creator:", creator);

  return (
    <Card className="rounded-xl shadow-lg bg-white p-0 pb-4">
      <CardHeader className="pt-2">
        <CardTitle className="flex items-center text-black">
          <Crown className="w-5 h-5 mr-2" />
          Creator
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Creator */}
          <div className="flex items-center gap-3 rounded-lg">
            <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
              {creator.user.imageUrl ? (
                <img
                  src={creator.user.imageUrl}
                  alt={creator.user.name || creator.user.email}
                  className="w-full h-full rounded-full object-cover"
                />
              ) : (
                <User className="w-6 h-6 text-gray-400" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm truncate text-black">
                {creator.user.name || creator.user.email}
              </h3>
              <p className="text-xs text-gray-600 truncate">
                {creator.user.email}
              </p>
            </div>
          </div>

          {/* Other Admins */}
          {otherAdmins.length > 0 && (
            <div className="space-y-3">
              {otherAdmins
                .filter((admin) => admin && admin.user) // Only render admins with valid user data
                .map((admin) => (
                  <div
                    key={admin.id}
                    className="flex items-center gap-3 p-3 border rounded-lg"
                  >
                    <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                      {admin.user.imageUrl ? (
                        <img
                          src={admin.user.imageUrl}
                          alt={admin.user.name || admin.user.email}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <User className="w-6 h-6 text-gray-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm truncate">
                        {admin.user.name || admin.user.email}
                      </h3>
                      <p className="text-xs text-gray-600 truncate">
                        {admin.user.email}
                      </p>
                      <Badge variant="secondary" className="text-xs mt-1">
                        Admin
                      </Badge>
                    </div>
                  </div>
                ))}
            </div>
          )}

          {otherAdmins.length === 0 && (
            <p className="text-sm text-gray-500 text-center py-2">
              No additional administrators assigned
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
