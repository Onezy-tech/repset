"use client";
import { motion } from "framer-motion";
import { useState } from "react";
import ActivityFeed from "./overview/ActivityFeed";
import Charts from "./overview/Charts";
import KPICards from "./overview/KPICards";
import QuickActionsModal from "./QuickActionsModal";

export default function AdminDashboard({ id }: { id: string }) {
  const [showQuickActions, setShowQuickActions] = useState(false);

  return (
    <>
      <div className="space-y-6 sm:space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
        >
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white mb-2">
              Dashboard Overview
            </h1>
            <p className="text-gray-400">
              Monitor your gym empire's performance and growth
            </p>
          </div>
          <div className="flex gap-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => window.location.href = `/${id}/admin/bridge`}
              className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap"
            >
              <i className="ri-download-line mr-2"></i>
              Install Bridge
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowQuickActions(true)}
              className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 whitespace-nowrap"
            >
              <i className="ri-add-line mr-2"></i>
              Quick Action
            </motion.button>
          </div>
        </motion.div>

        {/* KPI Cards */}
        <KPICards gymId={id} />

        {/* Charts and Activity */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 sm:gap-8">
          <div className="xl:col-span-2">
            <Charts gymId={id} />
          </div>
          <div className="xl:col-span-1">
            <ActivityFeed gymId={id} />
          </div>
        </div>
      </div>

      {/* Quick Actions Modal */}
      <QuickActionsModal
        isOpen={showQuickActions}
        onClose={() => setShowQuickActions(false)}
      />
    </>
  );
}
