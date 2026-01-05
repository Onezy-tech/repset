"use client";

import { useSocket } from "@/contexts/SocketContext";
import { api } from "@/trpc";
import { AnimatePresence, motion } from "framer-motion";
import {
    AlertCircle,
    Calendar,
    CheckCircle,
    Clock,
    CreditCard,
    Fingerprint,
    Mail,
    UserX,
    X
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface Notification {
    id: string;
    type: "success" | "error" | "info" | "warning";
    eventType: "ATTENDANCE" | "ENROLLMENT_SUCCESS" | "ENROLLMENT_FAILED" | "ENROLL_FINGERPRINT_SUCCESS" | "ENROLL_FACE_SUCCESS" | "ENROLL_FINGERPRINT_FAILED" | "ENROLL_FACE_FAILED" | "UNAUTHORIZED_ACCESS" | "DELETION_SUCCESS" | "DELETION_FAILED" | "VERIFICATION_SUCCESS" | "VERIFICATION_FAILED" | "DOOR_UNLOCKED" | "DOOR_LOCKED" | "SYNC_COMPLETE" | "DEVICE_STATUS" | "DEVICE_ERROR";
    userId?: string; // Optional - not all events have userId
    fingerprintId?: string; // For attendance and unauthorized access
    gymId?: string; // For fetching member data
    timestamp: number;
    error?: string; // For failed events
    metadata?: Record<string, any>; // Additional event data
}

function NotificationCard({
    notification,
    onRemove
}: {
    notification: Notification;
    onRemove: (id: string) => void;
}) {
    // For enrollment events, userId is the memberProfile.id, so we need to fetch by memberProfile.id
    const isEnrollmentEvent = notification.eventType === 'ENROLLMENT_SUCCESS' ||
        notification.eventType === 'ENROLLMENT_FAILED' ||
        notification.eventType === 'ENROLL_FINGERPRINT_SUCCESS' ||
        notification.eventType === 'ENROLL_FACE_SUCCESS' ||
        notification.eventType === 'ENROLL_FINGERPRINT_FAILED' ||
        notification.eventType === 'ENROLL_FACE_FAILED';

    // Fetch member by memberProfile.id for enrollment events
    const { data: memberByProfileId } = api.gym.members.getMemberById.useQuery(
        {
            gymId: notification.gymId!,
            memberId: notification.userId!
        },
        {
            enabled: isEnrollmentEvent && !!notification.userId && !!notification.gymId,
            retry: false,
            staleTime: 30000,
            meta: { suppressErrors: true }
        }
    );

    // Fetch user by userId for non-enrollment events
    const { data: userByUserId } = api.user.getById.useQuery(
        { userId: notification.userId! },
        {
            enabled: !isEnrollmentEvent && !!notification.userId,
            retry: false,
            staleTime: 30000,
            meta: { suppressErrors: true }
        }
    );

    // Fetch user by biometricId if available (for attendance/unauthorized events)
    const { data: userByBiometricId } = api.memberProfile.getByBiometricId.useQuery(
        { biometricId: notification.fingerprintId! },
        {
            enabled: !!notification.fingerprintId,
            retry: false,
            staleTime: 30000,
            meta: { suppressErrors: true }
        }
    );

    // Use whichever user data is available
    // Transform memberByProfileId to match expected structure
    let userDetails = userByUserId || userByBiometricId;

    if (memberByProfileId?.data && !userDetails) {
        // Transform member profile data to user structure
        const memberData = memberByProfileId.data as any;
        userDetails = {
            id: memberData.user?.id || '',
            name: memberData.user?.name || 'Unknown',
            email: memberData.user?.email || '',
            memberProfile: {
                id: memberData.id,
                biometricId: memberData.biometricId || null,
                gymSubscriptions: memberData.gymSubscriptions || [],
            },
        } as any;
    }

    const getEventDetails = (eventType: Notification["eventType"]) => {
        // For attendance events with member subscription data, override colors based on subscription status
        // Only check subscription if we have biometric user data (which includes subscription info)
        if (eventType === "ATTENDANCE" && userByBiometricId?.memberProfile?.gymSubscriptions?.[0]) {
            const subscription = userByBiometricId.memberProfile.gymSubscriptions[0];
            const status = subscription.status;

            if (subscription.currentPeriodEnd) {
                const endDate = new Date(subscription.currentPeriodEnd);
                const daysRemaining = Math.ceil((endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

                if (status === 'EXPIRED') {
                    return {
                        title: "Check-In - Subscription Expired",
                        icon: <AlertCircle className="h-6 w-6" />,
                        bgColor: "bg-red-500/10",
                        borderColor: "border-red-500/30",
                        iconColor: "text-red-400",
                    };
                } else if (status === 'ACTIVE' && daysRemaining <= 7) {
                    return {
                        title: "Check-In - Expiring Soon",
                        icon: <AlertCircle className="h-6 w-6" />,
                        bgColor: "bg-yellow-500/10",
                        borderColor: "border-yellow-500/30",
                        iconColor: "text-yellow-400",
                    };
                }
            }
            // ACTIVE status with more than 7 days - green (default)
        }

        switch (eventType) {
            case "ATTENDANCE":
                return {
                    title: "Check-In Successful",
                    icon: <CheckCircle className="h-6 w-6" />,
                    bgColor: "bg-green-500/10",
                    borderColor: "border-green-500/30",
                    iconColor: "text-green-400",
                };
            case "ENROLLMENT_SUCCESS":
                return {
                    title: "Fingerprint Enrolled",
                    icon: <Fingerprint className="h-6 w-6" />,
                    bgColor: "bg-blue-500/10",
                    borderColor: "border-blue-500/30",
                    iconColor: "text-blue-400",
                };
            case "ENROLLMENT_FAILED":
                return {
                    title: "Enrollment Failed",
                    icon: <AlertCircle className="h-6 w-6" />,
                    bgColor: "bg-yellow-500/10",
                    borderColor: "border-yellow-500/30",
                    iconColor: "text-yellow-400",
                };
            case "UNAUTHORIZED_ACCESS":
                return {
                    title: "Unauthorized Access",
                    icon: <UserX className="h-6 w-6" />,
                    bgColor: "bg-red-500/10",
                    borderColor: "border-red-500/30",
                    iconColor: "text-red-400",
                };
            case "DELETION_SUCCESS":
                return {
                    title: "Fingerprint Deleted",
                    icon: <CheckCircle className="h-6 w-6" />,
                    bgColor: "bg-blue-500/10",
                    borderColor: "border-blue-500/30",
                    iconColor: "text-blue-400",
                };
            case "DELETION_FAILED":
                return {
                    title: "Deletion Failed",
                    icon: <AlertCircle className="h-6 w-6" />,
                    bgColor: "bg-yellow-500/10",
                    borderColor: "border-yellow-500/30",
                    iconColor: "text-yellow-400",
                };
            case "VERIFICATION_SUCCESS":
                return {
                    title: "Verification Success",
                    icon: <CheckCircle className="h-6 w-6" />,
                    bgColor: "bg-green-500/10",
                    borderColor: "border-green-500/30",
                    iconColor: "text-green-400",
                };
            case "VERIFICATION_FAILED":
                return {
                    title: "Verification Failed",
                    icon: <AlertCircle className="h-6 w-6" />,
                    bgColor: "bg-yellow-500/10",
                    borderColor: "border-yellow-500/30",
                    iconColor: "text-yellow-400",
                };
            case "DOOR_UNLOCKED":
                return {
                    title: "Door Unlocked",
                    icon: <CheckCircle className="h-6 w-6" />,
                    bgColor: "bg-green-500/10",
                    borderColor: "border-green-500/30",
                    iconColor: "text-green-400",
                };
            case "DOOR_LOCKED":
                return {
                    title: "Door Locked",
                    icon: <CheckCircle className="h-6 w-6" />,
                    bgColor: "bg-gray-500/10",
                    borderColor: "border-gray-500/30",
                    iconColor: "text-gray-400",
                };
            case "SYNC_COMPLETE":
                return {
                    title: "Sync Complete",
                    icon: <CheckCircle className="h-6 w-6" />,
                    bgColor: "bg-blue-500/10",
                    borderColor: "border-blue-500/30",
                    iconColor: "text-blue-400",
                };
            case "DEVICE_STATUS":
                return {
                    title: "Device Status",
                    icon: <AlertCircle className="h-6 w-6" />,
                    bgColor: "bg-gray-500/10",
                    borderColor: "border-gray-500/30",
                    iconColor: "text-gray-400",
                };
            case "DEVICE_ERROR":
                return {
                    title: "Device Error",
                    icon: <AlertCircle className="h-6 w-6" />,
                    bgColor: "bg-red-500/10",
                    borderColor: "border-red-500/30",
                    iconColor: "text-red-400",
                };
            default:
                return {
                    title: "System Event",
                    icon: <AlertCircle className="h-6 w-6" />,
                    bgColor: "bg-gray-500/10",
                    borderColor: "border-gray-500/30",
                    iconColor: "text-gray-400",
                };
        }
    };

    const formatTime = (timestamp: number) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    };

    const eventDetails = getEventDetails(notification.eventType);
    const displayName = userDetails?.name || "Unknown User";

    return (
        <motion.div
            initial={{ opacity: 0, x: 100, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 100, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className={`relative overflow-hidden rounded-xl border ${eventDetails.borderColor} ${eventDetails.bgColor} backdrop-blur-xl shadow-2xl`}
        >
            {/* Header */}
            <div className="flex items-center justify-between p-4 pb-3 border-b border-white/10">
                <div className="flex items-center gap-3">
                    <div className={`${eventDetails.iconColor}`}>
                        {eventDetails.icon}
                    </div>
                    <div>
                        <h3 className="font-semibold text-white text-sm">
                            {eventDetails.title}
                        </h3>
                        <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-0.5">
                            <Clock className="h-3 w-3" />
                            <span>{formatTime(notification.timestamp)}</span>
                        </div>
                    </div>
                </div>
                <button
                    onClick={() => onRemove(notification.id)}
                    className="text-gray-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>

            {/* Content */}
            <div className="p-4">
                {userDetails ? (
                    <div className="space-y-3">
                        {/* User Avatar and Name */}
                        <div className="flex items-center gap-3">
                            <div className="relative h-12 w-12 rounded-full overflow-hidden bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                                <span className="text-white font-bold text-lg">
                                    {displayName.charAt(0).toUpperCase()}
                                </span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-white text-base truncate">
                                    {displayName}
                                </p>
                                <div className="flex items-center gap-2 mt-1">
                                    {userDetails?.memberProfile && (
                                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                                            Member
                                        </span>
                                    )}
                                    {userDetails?.staffProfile && (
                                        <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">
                                            Staff
                                        </span>
                                    )}
                                    {userDetails?.adminProfile && (
                                        <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/30">
                                            Admin
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* User Info Grid */}
                        <div className="space-y-2 pt-2 border-t border-white/10">
                            {userDetails.email && (
                                <div className="flex items-center gap-2 text-sm">
                                    <Mail className="h-4 w-4 text-gray-400 flex-shrink-0" />
                                    <span className="text-gray-300 truncate">{userDetails.email}</span>
                                </div>
                            )}
                            <div className="flex items-center gap-2 text-sm">
                                <Calendar className="h-4 w-4 text-gray-400 flex-shrink-0" />
                                <span className="text-gray-300">ID: {userDetails.id.slice(0, 12)}...</span>
                            </div>
                            {userDetails.memberProfile?.biometricId && (
                                <div className="flex items-center gap-2 text-sm">
                                    <Fingerprint className="h-4 w-4 text-gray-400 flex-shrink-0" />
                                    <span className="text-gray-300">Biometric ID: {userDetails.memberProfile.biometricId}</span>
                                </div>
                            )}
                        </div>

                        {/* Member Subscription Details (only for members with attendance events) */}
                        {notification.eventType === "ATTENDANCE" && userByBiometricId?.memberProfile?.gymSubscriptions?.[0] && (
                            <div className="pt-3 border-t border-white/10">
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2">
                                        <CreditCard className="h-4 w-4 text-gray-400 flex-shrink-0" />
                                        <span className="text-xs font-semibold text-gray-300">Subscription Status</span>
                                    </div>
                                    {(() => {
                                        const subscription = userByBiometricId.memberProfile!.gymSubscriptions[0];

                                        if (!subscription.currentPeriodEnd) {
                                            return <div className="text-xs text-gray-400">No subscription end date</div>;
                                        }

                                        const endDate = new Date(subscription.currentPeriodEnd);
                                        const daysRemaining = Math.ceil((endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

                                        let statusColor = "text-green-400";
                                        let statusBg = "bg-green-500/20";
                                        let statusBorder = "border-green-500/30";
                                        let statusText = "Active";

                                        if (subscription.status === 'EXPIRED') {
                                            statusColor = "text-red-400";
                                            statusBg = "bg-red-500/20";
                                            statusBorder = "border-red-500/30";
                                            statusText = "Expired";
                                        } else if (subscription.status === 'ACTIVE' && daysRemaining <= 7) {
                                            statusColor = "text-yellow-400";
                                            statusBg = "bg-yellow-500/20";
                                            statusBorder = "border-yellow-500/30";
                                            statusText = `Expires in ${daysRemaining} days`;
                                        }

                                        return (
                                            <div className="space-y-2">
                                                <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg ${statusBg} border ${statusBorder}`}>
                                                    <span className={`text-sm font-medium ${statusColor}`}>
                                                        {statusText}
                                                    </span>
                                                </div>
                                                <div className="text-xs text-gray-400 space-y-1">
                                                    <div>Plan: <span className="text-gray-300">{subscription.plan.name}</span></div>
                                                    <div>Gym: <span className="text-gray-300">{subscription.plan.gym.name}</span></div>
                                                    <div>End Date: <span className="text-gray-300">{endDate.toLocaleDateString()}</span></div>
                                                </div>
                                            </div>
                                        );
                                    })()}
                                </div>
                            </div>
                        )}
                    </div>
                ) : notification.fingerprintId || notification.metadata?.biometricId ? (
                    <div className="flex items-center gap-2 py-2 text-gray-300">
                        <Fingerprint className="h-5 w-5 text-gray-400" />
                        <span className="text-sm">Loading user for Biometric ID: {notification.fingerprintId || notification.metadata?.biometricId}...</span>
                    </div>
                ) : notification.error ? (
                    <div className="py-2 text-gray-300">
                        <p className="text-sm">{notification.error}</p>
                    </div>
                ) : notification.metadata ? (
                    <div className="py-2 text-gray-300">
                        <p className="text-sm">{JSON.stringify(notification.metadata, null, 2)}</p>
                    </div>
                ) : (
                    <div className="flex items-center gap-2 py-2 text-gray-400">
                        <AlertCircle className="h-5 w-5" />
                        <span className="text-sm">System event</span>
                    </div>
                )}
            </div>

            {/* Animated Progress Bar */}
            <motion.div
                className={`h-1 ${eventDetails.iconColor.replace('text-', 'bg-')}`}
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: 8, ease: "linear" }}
            />
        </motion.div>
    );
}

export function GlobalSocketNotifications() {
    const { addEventListener } = useSocket();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const lastEventIdRef = useRef<string | null>(null);
    const utils = api.useUtils();

    useEffect(() => {
        const unsubscribe = addEventListener("hardware-event", async (data) => {
            const eventId = data.eventId || `${data.type}-${data.userId || data.fingerprintId || 'system'}-${data.timestamp || Date.now()}`;

            if (lastEventIdRef.current === eventId) {
                console.log('Duplicate notification prevented:', eventId);
                return;
            }

            lastEventIdRef.current = eventId;
            setTimeout(() => {
                lastEventIdRef.current = null;
            }, 2000);

            let notificationType: "success" | "error" | "info" | "warning" = "info";

            switch (data.type) {
                case "ATTENDANCE":
                case "ENROLLMENT_SUCCESS":
                case "DELETION_SUCCESS":
                case "VERIFICATION_SUCCESS":
                case "DOOR_UNLOCKED":
                case "SYNC_COMPLETE":
                    notificationType = "success";
                    break;
                case "UNAUTHORIZED_ACCESS":
                case "DEVICE_ERROR":
                    notificationType = "error";
                    break;
                case "ENROLLMENT_FAILED":
                case "DELETION_FAILED":
                case "VERIFICATION_FAILED":
                    notificationType = "warning";
                    break;
                case "DOOR_LOCKED":
                case "DEVICE_STATUS":
                    notificationType = "info";
                    break;
            }

            // Check if this is an enrollment event
            const isEnrollmentEvent = data.type === 'ENROLLMENT_SUCCESS' ||
                data.type === 'ENROLLMENT_FAILED' ||
                data.type === 'ENROLL_FINGERPRINT_SUCCESS' ||
                data.type === 'ENROLL_FACE_SUCCESS' ||
                data.type === 'ENROLL_FINGERPRINT_FAILED' ||
                data.type === 'ENROLL_FACE_FAILED';

            // Prefetch user details for enrollment events by memberProfile.id
            if (isEnrollmentEvent && data.userId && data.gymId) {
                try {
                    // Add a small delay to ensure DB update completes
                    await new Promise(resolve => setTimeout(resolve, 100));
                    await utils.gym.members.getMemberById.fetch({
                        gymId: data.gymId,
                        memberId: data.userId
                    });
                } catch (error) {
                    // Silently ignore - member might not exist
                }
            }
            // Prefetch user details for non-enrollment events by userId
            else if (data.userId && !isEnrollmentEvent) {
                try {
                    await utils.user.getById.fetch({ userId: data.userId });
                } catch (error) {
                    // Silently ignore - user might not exist yet
                }
            }

            // Prefetch user by biometric ID if fingerprintId exists (for attendance and unauthorized events)
            if (data.fingerprintId) {
                try {
                    // Add a small delay to ensure DB update completes
                    await new Promise(resolve => setTimeout(resolve, 100));
                    await utils.memberProfile.getByBiometricId.fetch({ biometricId: data.fingerprintId });
                } catch (error) {
                    // Silently ignore - user might not exist yet
                }
            }

            const notification: Notification = {
                id: eventId,
                type: notificationType,
                eventType: data.type,
                userId: data.userId,
                fingerprintId: data.fingerprintId,
                gymId: data.gymId,
                timestamp: typeof data.timestamp === 'string' ? new Date(data.timestamp).getTime() : (data.timestamp || Date.now()),
                error: data.error,
                metadata: {
                    ...(data.status || (data.syncedCount !== undefined ? { syncedCount: data.syncedCount, failedCount: data.failedCount } : undefined)),
                    biometricId: data.biometricId // Include biometricId for enrollment events
                },
            };

            setNotifications((prev) => {
                if (prev.some(n => n.id === notification.id)) {
                    return prev;
                }
                return [...prev, notification];
            });

            // Auto-remove after 8 seconds
            setTimeout(() => {
                setNotifications((prev) => prev.filter((n) => n.id !== eventId));
            }, 8000);
        });

        return () => unsubscribe();
    }, [addEventListener, utils]);

    const removeNotification = (id: string) => {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
    };

    return (
        <div className="fixed top-4 right-4 z-50 space-y-3 max-w-md">
            <AnimatePresence>
                {notifications.map((notification) => (
                    <NotificationCard
                        key={notification.id}
                        notification={notification}
                        onRemove={removeNotification}
                    />
                ))}
            </AnimatePresence>
        </div>
    );
}
