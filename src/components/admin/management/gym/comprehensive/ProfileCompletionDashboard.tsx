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
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  FileText,
  Image,
  RefreshCw,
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
        {/* Header with overall progress */}
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between">
            <div className="space-y-2">
              <CardTitle className="flex items-center gap-2 text-xl font-semibold">
                <Star className="h-5 w-5 text-yellow-500" />
                Profile Completion
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Complete your gym profile to attract more members
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => refetch()}
                disabled={isLoading}
                className="h-8 w-8 p-0"
                title="Refresh completion status"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
              <Badge
                variant={overallCompletion === 100 ? "default" : "secondary"}
                className="px-3 py-1"
              >
                {completedSections}/{totalSections} Complete
              </Badge>
            </div>
          </div>

          {/* Progress bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Overall Progress</span>
              <span className="font-medium">{overallCompletion}%</span>
            </div>
            <Progress value={overallCompletion} className="h-2" />
          </div>

          {/* Completion status message */}
          {overallCompletion === 100 ? (
            <div className="flex items-center gap-2 rounded-lg bg-green-500/10 p-3 text-green-400">
              <CheckCircle2 className="h-4 w-4" />
              <span className="text-sm font-medium">
                Congratulations! Your gym profile is complete.
              </span>
            </div>
          ) : overallCompletion >= 75 ? (
            <div className="flex items-center gap-2 rounded-lg bg-yellow-500/10 p-3 text-yellow-400">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm">
                Almost there! Complete {totalSections - completedSections} more section{totalSections - completedSections !== 1 ? 's' : ''} to finish your profile.
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg bg-blue-500/10 p-3 text-blue-400">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm">
                Complete {totalSections - completedSections} more section{totalSections - completedSections !== 1 ? 's' : ''} to maximize your gym's visibility and attract more members.
              </span>
            </div>
          )}
        </CardHeader>

        {/* Completion sections */}
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {completionSections.map((section) => (
              <motion.div
                key={section.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`cursor-pointer rounded-xl border p-4 transition-all ${section.isCompleted
                  ? "border-green-500/30 bg-green-500/5"
                  : "border-gray-700/50 bg-gray-800/30 hover:border-gray-600/50"
                  }`}
                onClick={() => handleSectionClick(section.id)}
              >
                {/* Section header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className={`rounded-lg p-2 ${section.isCompleted
                      ? "bg-green-500/20 text-green-400"
                      : "bg-gray-700/50 text-gray-400"
                      }`}>
                      {section.icon}
                    </div>
                    <div>
                      <h3 className="font-medium text-sm">{section.title}</h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {section.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {section.isCompleted ? (
                      <CheckCircle2 className="h-4 w-4 text-green-400" />
                    ) : (
                      <Circle className="h-4 w-4 text-gray-400" />
                    )}
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </div>
                </div>

                {/* Progress bar for section */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">{Math.round(section.completionPercentage)}%</span>
                  </div>
                  <Progress
                    value={section.completionPercentage}
                    className="h-1.5"
                  />
                </div>

                {/* Section metadata */}
                <div className="flex items-center justify-between mt-3 text-xs text-muted-foreground">
                  <span>~{section.estimatedTime}</span>
                  <Badge
                    variant="outline"
                    className={`text-xs ${section.priority === "high"
                      ? "border-red-500/30 text-red-400"
                      : section.priority === "medium"
                        ? "border-yellow-500/30 text-yellow-400"
                        : "border-gray-500/30 text-gray-400"
                      }`}
                  >
                    {section.priority} priority
                  </Badge>
                </div>

                {/* Benefits (shown on hover/expand) */}
                {expandedSection === section.id && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3 pt-3 border-t border-gray-700/30"
                  >
                    <p className="text-xs text-muted-foreground mb-2">Benefits:</p>
                    <ul className="space-y-1">
                      {section.benefits.map((benefit, index) => (
                        <li key={index} className="text-xs text-muted-foreground flex items-start gap-2">
                          <span className="text-green-400 mt-0.5">•</span>
                          {benefit}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>

          {/* Next recommended action */}
          {nextAction && overallCompletion < 100 && (
            <div className="mt-6 p-4 rounded-xl bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-blue-500/20 p-2">
                  <TrendingUp className="h-4 w-4 text-blue-400" />
                </div>
                <div className="flex-1">
                  <h4 className="font-medium text-sm text-blue-400 mb-1">
                    Recommended Next Step
                  </h4>
                  <p className="text-sm text-gray-300 mb-3">
                    {nextAction.action}
                  </p>
                  <Button
                    size="sm"
                    onClick={() => handleSectionClick(nextAction.sectionId)}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    Complete {nextAction.sectionName}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Quick actions for other incomplete sections */}
          {overallCompletion < 100 && (
            <div className="mt-4 p-4 rounded-xl bg-gray-800/30 border border-gray-700/30">
              <h4 className="font-medium text-sm mb-2">Other Actions</h4>
              <div className="flex flex-wrap gap-2">
                {completionSections
                  .filter(section => !section.isCompleted && section.id !== nextAction?.sectionId)
                  .slice(0, 2)
                  .map((section) => (
                    <Button
                      key={section.id}
                      variant="outline"
                      size="sm"
                      onClick={() => handleSectionClick(section.id)}
                      className="text-xs"
                    >
                      Complete {section.title}
                    </Button>
                  ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default ProfileCompletionDashboard;