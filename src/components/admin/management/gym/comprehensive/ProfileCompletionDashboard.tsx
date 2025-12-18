/**
 * Profile Completion Dashboard Component
 * 
 * Provides a comprehensive interface for gym admins to complete their gym profile
 * with progress tracking and sectioned completion functionality.
 * 
 * Requirements: 2.1, 2.2, 2.3, 5.1, 5.2, 5.3, 5.4
 */

"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  calculateOverallCompletion,
  getNextRecommendedAction
} from "@/lib/gym-completion-utils";
import { cardVariants } from "@/lib/motion-config";
import { api } from "@/trpc";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  Image,
  Settings,
  Star,
  TrendingUp
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { toast } from "sonner";

interface ProfileCompletionDashboardProps {
  gymId: string;
  onSectionNavigate?: (sectionId: string) => void;
}

interface CompletionSection {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  isCompleted: boolean;
  completionPercentage: number;
  priority: "high" | "medium" | "low";
  estimatedTime: string;
  benefits: string[];
}

const ProfileCompletionDashboard: React.FC<ProfileCompletionDashboardProps> = ({
  gymId,
  onSectionNavigate,
}) => {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const {
    data: gymResponse,
    isLoading,
    refetch,
  } = api.gym.byId.getGymById.useQuery({ id: gymId }, { enabled: !!gymId });

  const gym = gymResponse?.data;

  // Calculate completion status using utility functions
  const completionData = useMemo(() => {
    if (!gym) return null;
    return calculateOverallCompletion(gym);
  }, [gym]);

  const nextAction = useMemo(() => {
    if (!gym) return null;
    return getNextRecommendedAction(gym);
  }, [gym]);

  // Map completion data to UI sections
  const completionSections = useMemo((): CompletionSection[] => {
    if (!completionData) return [];

    const sectionMap = {
      'Basic Information': {
        id: "info",
        title: "Basic Information",
        description: "Complete your gym's essential details",
        icon: <FileText className="h-5 w-5" />,
        priority: "high" as const,
        estimatedTime: "5 minutes",
        benefits: [
          "Provide essential contact information",
          "Help members find and contact you",
          "Build trust and credibility"
        ],
      },
      'Working Hours': {
        id: "schedule",
        title: "Working Hours",
        description: "Set your gym's operating schedule",
        icon: <Clock className="h-5 w-5" />,
        priority: "high" as const,
        estimatedTime: "3 minutes",
        benefits: [
          "Help members plan their visits",
          "Reduce confusion about availability",
          "Enable automatic status updates"
        ],
      },
      'Amenities': {
        id: "amenities",
        title: "Amenities & Equipment",
        description: "List your gym's facilities and equipment",
        icon: <Settings className="h-5 w-5" />,
        priority: "medium" as const,
        estimatedTime: "7 minutes",
        benefits: [
          "Showcase your facilities",
          "Help members find what they need",
          "Differentiate from competitors"
        ],
      },
      'Branding': {
        id: "gallery",
        title: "Branding & Images",
        description: "Upload logo, cover image, and gallery photos",
        icon: <Image className="h-5 w-5" />,
        priority: "medium" as const,
        estimatedTime: "10 minutes",
        benefits: [
          "Create professional appearance",
          "Build trust with potential members",
          "Increase conversion rates"
        ],
      },
    };

    return completionData.sections
      .map(section => {
        const sectionConfig = sectionMap[section.name as keyof typeof sectionMap];
        if (!sectionConfig) return null;

        return {
          ...sectionConfig,
          isCompleted: section.isCompleted,
          completionPercentage: section.completionPercentage,
        };
      })
      .filter(Boolean) as CompletionSection[];
  }, [completionData]);

  const overallCompletion = completionData?.overallPercentage || 0;
  const completedSections = completionData?.completedSections || 0;
  const totalSections = completionData?.totalSections || 0;

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="py-5">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-4 w-full" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!gym) {
    return (
      <Card className="rounded-2xl border border-gray-800/60 bg-gray-900 backdrop-blur-xl">
        <CardContent className="py-10 text-center text-muted-foreground">
          Gym not found
        </CardContent>
      </Card>
    );
  }

  const handleSectionClick = (sectionId: string) => {
    if (onSectionNavigate) {
      onSectionNavigate(sectionId);
    } else {
      // Fallback: show a toast message
      toast.info(`Navigate to ${sectionId} section to complete this part of your profile`);
    }
  };

  return (
    <motion.div variants={cardVariants} initial="initial" animate="animate">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              <Star className="h-5 w-5 text-yellow-500" />
              Profile Completion
            </CardTitle>
            <Badge
              variant={overallCompletion === 100 ? "default" : "secondary"}
              className="px-2.5 py-0.5"
            >
              {overallCompletion}%
            </Badge>
          </div>
          <Progress value={overallCompletion} className="h-2 mt-3" />
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {completionSections.map((section) => (
              <motion.div
                key={section.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`cursor-pointer rounded-lg border p-3 transition-all ${section.isCompleted
                    ? "border-green-500/30 bg-green-500/5"
                    : "border-gray-700/50 bg-gray-800/30 hover:border-gray-600/50"
                  }`}
                onClick={() => handleSectionClick(section.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`rounded-lg p-1.5 ${section.isCompleted
                          ? "bg-green-500/20 text-green-400"
                          : "bg-gray-700/50 text-gray-400"
                        }`}
                    >
                      {section.icon}
                    </div>
                    <div>
                      <h3 className="font-medium text-sm">{section.title}</h3>
                      <p className="text-xs text-muted-foreground">
                        {Math.round(section.completionPercentage)}% • {section.estimatedTime}
                      </p>
                    </div>
                  </div>
                  {section.isCompleted ? (
                    <CheckCircle2 className="h-4 w-4 text-green-400 flex-shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0" />
                  )}
                </div>
              </motion.div>
            ))}
          </div>

          {nextAction && overallCompletion < 100 && (
            <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="h-4 w-4 text-blue-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-300 truncate">{nextAction.action}</p>
                </div>
                <Button
                  size="sm"
                  onClick={() => handleSectionClick(nextAction.sectionId)}
                  className="bg-blue-600 hover:bg-blue-700 h-7 text-xs flex-shrink-0"
                >
                  Start
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default ProfileCompletionDashboard;