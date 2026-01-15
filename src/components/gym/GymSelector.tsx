"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface GymOption {
  id: string;
  name: string;
  status: string;
  role: "ADMIN" | "STAFF" | "MEMBER";
  roleSource: "admin" | "staff" | "member" | "userRole";
}

interface GymSelectorProps {
  gyms: GymOption[];
  userEmail?: string;
}

export default function GymSelector({ gyms, userEmail }: GymSelectorProps) {
  const [selectedGym, setSelectedGym] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const router = useRouter();

  const handleGymSelect = async (gym: GymOption) => {
    setSelectedGym(gym.id);
    setIsRedirecting(true);

    // Store the selected gym in localStorage for future visits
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

    // Small delay for better UX
    setTimeout(() => {
      router.push(redirectUrl);
    }, 500);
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
        return "bg-green-500/20 text-green-400";
      case "PENDING":
        return "bg-yellow-500/20 text-yellow-400";
      case "SUSPENDED":
        return "bg-red-500/20 text-red-400";
      default:
        return "bg-gray-500/20 text-gray-400";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 flex items-center justify-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-4xl"
      >
        <Card className="bg-gray-900/50 border-gray-800 backdrop-blur-sm">
          <CardHeader className="text-center px-4 sm:px-6 py-6">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <CardTitle className="text-2xl sm:text-3xl font-bold text-white mb-2">
                Select Your Gym
              </CardTitle>
              <p className="text-gray-400 text-sm sm:text-base">
                You have access to multiple gyms. Choose which one to access.
              </p>
              {userEmail && (
                <p className="text-xs sm:text-sm text-gray-500 mt-2 break-words">
                  Signed in as: {userEmail}
                </p>
              )}
            </motion.div>
          </CardHeader>
          <CardContent className="px-4 sm:px-6">
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {gyms.map((gym, index) => (
                  <motion.div
                    key={gym.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Card
                      className={`cursor-pointer transition-all duration-200 border-2 ${selectedGym === gym.id
                        ? "border-red-500 bg-red-500/10"
                        : "border-gray-700 bg-gray-800/50 hover:border-gray-600 hover:bg-gray-800/70"
                        }`}
                      onClick={() => handleGymSelect(gym)}
                    >
                      <CardContent className="p-4 sm:p-6">
                        <div className="space-y-3 sm:space-y-4">
                          {/* Gym Name as Main Title */}
                          <div className="text-center">
                            <h3 className="font-bold text-white text-xl sm:text-2xl break-words">
                              {gym.name}
                            </h3>
                          </div>

                          {/* Status Badge */}
                          <div className="flex justify-center">
                            <Badge
                              variant="outline"
                              className={`${getStatusColor(gym.status)} text-xs`}
                            >
                              {gym.status}
                            </Badge>
                          </div>

                          {/* Role Badge */}
                          <div className="flex justify-center">
                            <Badge
                              variant="outline"
                              className={`${getRoleColor(gym.role)} text-xs`}
                            >
                              {gym.role}
                            </Badge>
                          </div>

                          {/* Access Text */}
                          <div className="text-xs sm:text-sm text-gray-400 text-center">
                            Access as {gym.role.toLowerCase()}
                          </div>

                          {/* Redirecting Indicator */}
                          {selectedGym === gym.id && isRedirecting && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              className="flex items-center justify-center gap-1.5 text-green-400"
                            >
                              <div className="w-3 h-3 sm:w-4 sm:h-4 border-2 border-green-400 border-t-transparent rounded-full animate-spin"></div>
                              <span className="text-xs sm:text-sm whitespace-nowrap">Redirecting...</span>
                            </motion.div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-6 sm:mt-8 text-center px-2"
            >
              <p className="text-gray-500 text-xs sm:text-sm mb-4">
                Don't see your gym? Contact your gym administrator or{" "}
                <Button
                  variant="link"
                  className="text-red-400 hover:text-red-300 p-0 h-auto text-xs sm:text-sm"
                  onClick={() => router.push("/gym/register")}
                >
                  register a new gym
                </Button>
              </p>
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}