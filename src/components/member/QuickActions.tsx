"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  Dumbbell,
  UtensilsCrossed,
  Calendar,
  Download,
  User,
  MessageCircle,
  ArrowRight,
  Scale,
  Heart,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AddMeasurementModal } from "./modals/AddMeasurementModal";

// Types for the component
interface QuickAction {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  gradient: string;
  onClick: () => void;
}

interface TodayActivity {
  workoutTime: string;
  caloriesBurned: number;
}

interface QuickActionsProps {
  className?: string;
  todayActivity?: TodayActivity;
  onActionClick?: (actionId: string) => void;
}

// Motivational quotes
const motivationalQuotes = [
  "The only bad workout is the one that didn't happen.",
  "Your body can do it. It's your mind you need to convince.",
  "Success is what comes after you stop making excuses.",
  "The pain you feel today will be the strength you feel tomorrow.",
  "Don't wish for it, work for it.",
];



/**
 * QuickActions component with gradient action buttons
 */
export const QuickActions: React.FC<QuickActionsProps> = ({
  className,
  todayActivity = { workoutTime: "2h 15m", caloriesBurned: 420 },
  onActionClick,
}) => {
  const [showMeasurementModal, setShowMeasurementModal] = useState(false);

  // Get random motivational quote
  const todayQuote = motivationalQuotes[
    Math.floor(Math.random() * motivationalQuotes.length)
  ];

  // Quick actions configuration
  const quickActions: QuickAction[] = [
    {
      id: "record-measurement",
      icon: Scale,
      title: "Record Measurement",
      description: "Track weight, body fat, or muscle mass",
      gradient: "from-blue-600/20 to-blue-800/20",
      onClick: () => setShowMeasurementModal(true),
    },
    {
      id: "view-routine",
      icon: Dumbbell,
      title: "View Routine",
      description: "Check your current workout plan",
      gradient: "from-purple-600/20 to-purple-800/20",
      onClick: () => onActionClick?.("view-routine"),
    },
    {
      id: "view-diet",
      icon: UtensilsCrossed,
      title: "View Diet",
      description: "Review your nutrition plan",
      gradient: "from-green-600/20 to-green-800/20",
      onClick: () => onActionClick?.("view-diet"),
    },
    {
      id: "register-class",
      icon: Calendar,
      title: "Register for Class",
      description: "Book your next fitness class",
      gradient: "from-orange-600/20 to-orange-800/20",
      onClick: () => onActionClick?.("register-class"),
    },
    {
      id: "download-invoice",
      icon: Download,
      title: "Download Invoice",
      description: "Get your payment receipts",
      gradient: "from-indigo-600/20 to-indigo-800/20",
      onClick: () => onActionClick?.("download-invoice"),
    },
    {
      id: "update-profile",
      icon: User,
      title: "Update Profile",
      description: "Manage your account settings",
      gradient: "from-pink-600/20 to-pink-800/20",
      onClick: () => onActionClick?.("update-profile"),
    },
    {
      id: "contact-support",
      icon: MessageCircle,
      title: "Contact Support",
      description: "Get help from our team",
      gradient: "from-red-600/20 to-red-800/20",
      onClick: () => onActionClick?.("contact-support"),
    },
  ];

  return (
    <div className={cn("space-y-6", className)}>
      {/* Quick Actions */}
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
        <div className="space-y-3">
          {quickActions.map((action, index) => (
            <motion.button
              key={action.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={action.onClick}
              className={cn(
                "w-full p-4 rounded-lg border border-gray-700 transition-all duration-200",
                "bg-gradient-to-r hover:bg-opacity-80 group",
                action.gradient
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <action.icon className="h-5 w-5 text-white" />
                  <div className="text-left">
                    <p className="font-medium text-white">{action.title}</p>
                    <p className="text-sm text-gray-300">{action.description}</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-gray-400 group-hover:text-white transition-colors" />
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Today's Activity */}
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Today's Activity</h3>
        <div className="grid grid-cols-2 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="text-center p-4 bg-gray-800/30 rounded-lg border border-gray-700"
          >
            <Activity className="h-6 w-6 text-blue-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-white">{todayActivity.workoutTime}</p>
            <p className="text-sm text-gray-400">Workout Time</p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
            className="text-center p-4 bg-gray-800/30 rounded-lg border border-gray-700"
          >
            <div className="h-6 w-6 text-red-400 mx-auto mb-2 flex items-center justify-center">
              🔥
            </div>
            <p className="text-2xl font-bold text-white">{todayActivity.caloriesBurned}</p>
            <p className="text-sm text-gray-400">Calories Burned</p>
          </motion.div>
        </div>
      </div>

      {/* Motivational Quote */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.3 }}
        className="bg-gradient-to-r from-red-600/20 to-red-800/20 backdrop-blur-sm border border-gray-800 rounded-xl p-6"
      >
        <div className="flex items-start gap-3">
          <Heart className="h-5 w-5 text-red-400 mt-1 animate-pulse" />
          <div>
            <p className="text-white font-medium mb-1">Daily Motivation</p>
            <p className="text-gray-300 text-sm italic">"{todayQuote}"</p>
          </div>
        </div>
      </motion.div>

      {/* Add Measurement Modal */}
      <AddMeasurementModal
        isOpen={showMeasurementModal}
        onClose={() => setShowMeasurementModal(false)}
      />
    </div>
  );
};

export default QuickActions;