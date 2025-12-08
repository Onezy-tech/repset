"use client";

import AttendanceHistory from "@/components/attendance/AttendanceHistory";
import AttendanceStats from "@/components/attendance/AttendanceStats";
import MemberLayout from "@/components/member/MemberLayout";
import { motion } from "framer-motion";
import { useParams } from "next/navigation";

export default function MemberAttendancePage() {
    const params = useParams();
    const gymId = params?.gymId as string;

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1,
            },
        },
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.5 },
        },
    };

    return (
        <MemberLayout>
            <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="space-y-6 sm:space-y-8"
            >
                {/* Page Header */}
                <motion.div variants={itemVariants}>
                    <div className="mb-6">
                        <h1 className="text-3xl font-bold text-white mb-2">
                            My Attendance
                        </h1>
                        <p className="text-gray-400">
                            Track your gym visits, view your attendance history, and monitor your progress
                        </p>
                    </div>
                </motion.div>

                {/* Attendance Statistics */}
                <motion.div variants={itemVariants}>
                    <AttendanceStats gymId={gymId} />
                </motion.div>

                {/* Attendance History */}
                <motion.div variants={itemVariants}>
                    <AttendanceHistory gymId={gymId} />
                </motion.div>
            </motion.div>
        </MemberLayout>
    );
}
