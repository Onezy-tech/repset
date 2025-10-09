"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Building2, Check, ChevronDown } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

interface GymOption {
  id: string;
  name: string;
  status: string;
  role: "ADMIN" | "STAFF" | "MEMBER";
  roleSource: "admin" | "staff" | "member" | "userRole";
}

interface GymSwitcherProps {
  gyms: GymOption[];
  currentGymId?: string;
  currentGymName?: string;
}

export default function GymSwitcher({
  gyms,
  currentGymId,
  currentGymName
}: GymSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const router = useRouter();
  const params = useParams();

  // Get current gym ID from params if not provided
  const gymId = currentGymId || (params?.gymId as string);

  // Find current gym info
  const currentGym = gyms.find(gym => gym.id === gymId);
  const displayName = currentGymName || currentGym?.name || "Select Gym";

  const handleGymSwitch = async (gym: GymOption) => {
    if (gym.id === gymId) {
      setIsOpen(false);
      return;
    }

    setIsRedirecting(true);
    setIsOpen(false);

    // Store the selected gym in localStorage
    localStorage.setItem("lastSelectedGym", gym.id);

    // Determine redirect URL based on role
    let redirectUrl = "";
    switch (gym.role) {
      case "ADMIN":
        redirectUrl = `/${gym.id}/admin/dashboard`;
        break;
      case "STAFF":
        redirectUrl = `/${gym.id}/staff/dashboard`;
        break;
      case "MEMBER":
        redirectUrl = `/${gym.id}/member/me/dashboard`;
        break;
      default:
        redirectUrl = `/${gym.id}/member/me/dashboard`;
    }

    // Navigate to the new gym
    router.push(redirectUrl);
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "ADMIN":
        return "bg-red-500/20 text-red-400 border-red-500/30";
      case "STAFF":
        return "bg-blue-500/20 text-blue-400 border-blue-500/30";
      case "MEMBER":
        return "bg-green-500/20 text-green-400 border-green-500/30";
      default:
        return "bg-gray-500/20 text-gray-400 border-gray-500/30";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-green-500";
      case "PENDING":
        return "bg-yellow-500";
      case "SUSPENDED":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  // Don't show switcher if user has only one gym
  if (gyms.length <= 1) {
    return null;
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className="bg-gray-800/50 border-gray-700 hover:bg-gray-800/70 text-white w-full justify-start text-left h-9 px-2 sm:px-3"
          disabled={isRedirecting}
        >
          <Building2 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 flex-shrink-0" />
          <span className="truncate text-xs sm:text-sm flex-1 min-w-0">{displayName}</span>
          {currentGym && (
            <div
              className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ml-1 sm:ml-2 flex-shrink-0 ${getStatusColor(currentGym.status)}`}
              title={currentGym.status}
            />
          )}
          <ChevronDown className="w-3 h-3 sm:w-4 sm:h-4 ml-1 sm:ml-2 flex-shrink-0" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        className="w-72 sm:w-80 bg-gray-900 border-gray-700"
      >
        <DropdownMenuLabel className="text-gray-300">
          Switch Gym ({gyms.length} available)
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-gray-700" />

        <div className="max-h-64 overflow-y-auto">
          {gyms.map((gym) => (
            <DropdownMenuItem
              key={gym.id}
              onClick={() => handleGymSwitch(gym)}
              className="cursor-pointer hover:bg-gray-800 focus:bg-gray-800 p-2 sm:p-3"
            >
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center space-x-2 sm:space-x-3 min-w-0 flex-1">
                  <div className="flex items-center space-x-1 sm:space-x-2">
                    <div
                      className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${getStatusColor(gym.status)}`}
                      title={gym.status}
                    />
                    {gym.id === gymId && (
                      <Check className="w-3 h-3 sm:w-4 sm:h-4 text-green-400" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-white truncate text-sm sm:text-base">
                      {gym.name}
                    </div>
                    <div className="text-xs sm:text-sm text-gray-400">
                      Access as {gym.role.toLowerCase()}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-1 sm:space-x-2">
                  <Badge
                    variant="outline"
                    className={`text-xs ${getRoleColor(gym.role)}`}
                  >
                    {gym.role}
                  </Badge>
                </div>
              </div>
            </DropdownMenuItem>
          ))}
        </div>

        <DropdownMenuSeparator className="bg-gray-700" />
        <DropdownMenuItem
          onClick={() => router.push("/gym/select")}
          className="cursor-pointer hover:bg-gray-800 focus:bg-gray-800 text-gray-400 p-2 sm:p-3"
        >
          <Building2 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
          <span className="text-xs sm:text-sm">View all gyms</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}