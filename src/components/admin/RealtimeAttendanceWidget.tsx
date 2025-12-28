"use client";

import { useHardwareEvents } from "@/hooks/useHardwareEvents";
import { motion } from "framer-motion";
import { Activity, User } from "lucide-react";

/**
 * Example widget that can be placed on any admin page
 * Shows recent check-ins in real-time
 */
export function RealtimeAttendanceWidget() {
    const { recentEvents, isBridgeOnline } = useHardwareEvents();

    // Filter only attendance events
    const recentCheckIns = recentEvents
        .filter((event) => event.type === "ATTENDANCE")
        .slice(0, 5);

    if (recentCheckIns.length === 0) {
        return null;
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-xl border border-gray-700/50 rounded-xl p-4 shadow-xl"
        >
            <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                    <Activity className="h-4 w-4 text-white" />
                </div>
                <h3 className="text-sm font-bold text-white">Recent Check-ins</h3>
                {isBridgeOnline && (
                    <span className="ml-auto w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                )}
            </div>

            <div className="space-y-2">
                {recentCheckIns.map((event, index) => (
                    <motion.div
                        key={`${event.userId}-${event.timestamp}`}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="flex items-center gap-2 p-2 bg-gray-800/50 rounded-lg"
                    >
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                            <User className="h-4 w-4 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-white truncate">
                                {event.userName || `User ${event.userId}`}
                            </p>
                            <p className="text-[10px] text-gray-400">
                                {event.timestamp
                                    ? new Date(event.timestamp).toLocaleTimeString()
                                    : "Just now"}
                            </p>
                        </div>
                    </motion.div>
                ))}
            </div>
        </motion.div>
    );
}
