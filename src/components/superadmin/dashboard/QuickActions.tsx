"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { motion } from "framer-motion";
import { ArrowRight, Building2, Database, FileText, Settings, Shield, UserPlus, Zap } from "lucide-react";

const quickActions = [
  {
    title: "Create Admin",
    description: "Add a new platform administrator",
    icon: UserPlus,
    href: "/superadmin/admins/create",
    color: "text-red-500",
    bgGradient: "from-red-500/10 to-red-600/5",
  },
  {
    title: "Approve Gym",
    description: "Review and approve gym registrations",
    icon: Building2,
    href: "/superadmin/gyms?status=pending",
    color: "text-blue-500",
    bgGradient: "from-blue-500/10 to-blue-600/5",
  },
  {
    title: "System Config",
    description: "Manage platform configurations",
    icon: Settings,
    href: "/superadmin/settings",
    color: "text-green-500",
    bgGradient: "from-green-500/10 to-green-600/5",
  },
  {
    title: "Database Backup",
    description: "Create manual database backup",
    icon: Database,
    href: "/superadmin/backup",
    color: "text-orange-500",
    bgGradient: "from-orange-500/10 to-orange-600/5",
  },
  {
    title: "View Logs",
    description: "Access system and audit logs",
    icon: FileText,
    href: "/superadmin/logs",
    color: "text-purple-500",
    bgGradient: "from-purple-500/10 to-purple-600/5",
  },
  {
    title: "Security Center",
    description: "Monitor security events",
    icon: Shield,
    href: "/superadmin/security",
    color: "text-pink-500",
    bgGradient: "from-pink-500/10 to-pink-600/5",
  },
];

export default function QuickActions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Zap className="h-5 w-5 text-red-500" />
          Quick Actions
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
          {quickActions.map((action, index) => {
            const Icon = action.icon;
            return (
              <motion.button
                key={index}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2, delay: index * 0.05 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-start space-x-3 p-4 bg-gradient-to-br from-gray-800/50 to-gray-900/50 border border-gray-800 rounded-lg hover:border-red-500/30 transition-all duration-200 text-left group"
                onClick={() => {
                  // Handle navigation - you can implement routing here
                }}
              >
                <div className={`p-2 rounded-lg bg-gradient-to-br ${action.bgGradient} group-hover:scale-110 transition-transform duration-200`}>
                  <Icon className={`h-5 w-5 ${action.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold text-white group-hover:text-red-400 transition-colors">
                    {action.title}
                  </h4>
                  <p className="text-xs text-gray-400 mt-1">
                    {action.description}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-gray-600 group-hover:text-red-500 group-hover:translate-x-1 transition-all duration-200 shrink-0 mt-1" />
              </motion.button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
