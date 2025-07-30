"use client";
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, User, Users } from "lucide-react";

type Class = {
  id: string;
  title: string;
  description?: string | null;
  startTime: string;
  endTime: string;
  capacity?: number | null;
  status: "SCHEDULED" | "ONGOING" | "COMPLETED" | "CANCELED";
  staffProfile?: {
    user: {
      name: string | null;
      email: string;
    };
  } | null;
};

type Props = {
  classes: Class[];
};

const ClassRegistrationButton = ({ status }: { status: Class["status"] }) => {
  const isDisabled = status === "CANCELED" || status === "COMPLETED";
  let buttonText = "View Details";
  if (status === "CANCELED") buttonText = "Cancelled";
  if (status === "COMPLETED") buttonText = "Completed";
  if (status === "ONGOING") buttonText = "In Progress";

  return (
    <Button disabled={isDisabled} size="sm">
      {buttonText}
    </Button>
  );
};

export const GymClasses: React.FC<Props> = ({ classes }) => {
  if (classes.length === 0) {
    return (
      <Card className="rounded-xl shadow-lg bg-white">
        <CardHeader>
          <CardTitle className="flex items-center text-black">
            Upcoming Classes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-500">
            No upcoming classes scheduled at the moment.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upcoming Classes</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {classes.map((c) => (
            <div
              key={c.id}
              className="p-4 border rounded-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
            >
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{c.title}</h3>
                {c.description && (
                  <p className="text-sm text-gray-600 mt-1">{c.description}</p>
                )}
                <div className="flex items-center gap-4 text-sm text-gray-500 mt-2">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    <span>{new Date(c.startTime).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>
                      {new Date(c.startTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      -{" "}
                      {new Date(c.endTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-500 mt-2">
                  {c.staffProfile && (
                    <div className="flex items-center gap-1.5">
                      <User className="w-4 h-4" />
                      <span>
                        {c.staffProfile.user.name || c.staffProfile.user.email}
                      </span>
                    </div>
                  )}
                  {c.capacity && (
                    <div className="flex items-center gap-1.5">
                      <Users className="w-4 h-4" />
                      <span>{c.capacity} spots</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={c.status === "SCHEDULED" ? "default" : "secondary"}
                >
                  {c.status}
                </Badge>
                <ClassRegistrationButton status={c.status} />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
