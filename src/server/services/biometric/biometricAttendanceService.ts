import { PrismaClient } from "@/lib/prisma/generated/client";
import { AttendanceService, UserType } from "../qr/attendanceService";
import { SecurityAuditor } from "../security/securityAuditor";

/**
 * Biometric check-in parameters
 */
export interface BiometricCheckInParams {
    biometricId: string;
    gymId: string;
    timestamp?: Date;
    deviceId?: string;
    matchScore?: number;
}

/**
 * Biometric check-in result
 */
export interface BiometricCheckInResult {
    success: boolean;
    userType: "member" | "staff";
    attendance: any;
    message: string;
    user: {
        id: string;
        name: string | null;
        email: string;
    };
    checkInTime: Date;
    isDuplicate?: boolean;
}

/**
 * Biometric Attendance Service
 * Handles biometric-based attendance using the unified AttendanceService
 * Mirrors the QR code attendance implementation
 */
export class BiometricAttendanceService {
    private prisma: PrismaClient;
    private attendanceService: AttendanceService;
    private securityAuditor: SecurityAuditor;

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
        this.attendanceService = new AttendanceService(prisma);
        this.securityAuditor = new SecurityAuditor(prisma);
    }

    /**
     * Process biometric check-in
     * Similar to QR code check-in but uses biometricId instead of QR code
     */
    async processCheckIn(params: BiometricCheckInParams): Promise<BiometricCheckInResult> {
        const { biometricId, gymId, timestamp, deviceId, matchScore } = params;

        try {
            // Find member profile by biometricId
            const memberProfile = await this.prisma.memberProfile.findUnique({
                where: { biometricId: biometricId },
                select: {
                    id: true,
                    userId: true,
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            staffProfile: {
                                select: {
                                    id: true,
                                    status: true,
                                },
                            },
                            userRoles: {
                                where: {
                                    gymId: gymId,
                                    role: "STAFF",
                                },
                                select: {
                                    id: true,
                                    role: true,
                                },
                            },
                        },
                    },
                    gymSubscriptions: {
                        where: {
                            plan: {
                                gymId: gymId,
                            },
                            status: "ACTIVE",
                        },
                        select: {
                            id: true,
                            status: true,
                        },
                    },
                },
            });

            // If not found in member profile, check staff profile
            let staffProfile = null;
            if (!memberProfile) {
                staffProfile = await this.prisma.staffProfile.findUnique({
                    where: { biometricId: biometricId },
                    select: {
                        id: true,
                        userId: true,
                        status: true,
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                userRoles: {
                                    where: {
                                        gymId: gymId,
                                    },
                                    select: {
                                        id: true,
                                        role: true,
                                    },
                                },
                            },
                        },
                    },
                });
            }

            if (!memberProfile && !staffProfile) {
                // Log unauthorized access
                await this.logUnauthorizedAccess(biometricId, gymId, timestamp);
                throw new Error(`User not found for biometric ID: ${biometricId}`);
            }

            const user = memberProfile ? memberProfile.user : staffProfile!.user;

            // Determine user type (staff or member)
            const { userType, userIdentifier } = staffProfile
                ? this.determineStaffUserType(staffProfile, gymId)
                : this.determineUserType(user, memberProfile, gymId);

            if (!userType) {
                // User has no valid membership or staff profile
                await this.logNoAccess(user.id, biometricId, gymId, timestamp);
                throw new Error(
                    "You don't have an active membership or staff profile at this gym."
                );
            }

            // Check for duplicate check-in using AttendanceService
            const duplicateCheck = await this.attendanceService.checkDuplicateCheckIn(
                userIdentifier,
                gymId,
                userType
            );

            if (duplicateCheck.isDuplicate && duplicateCheck.lastCheckIn) {
                const lastCheckInTime =
                    "checkInAt" in duplicateCheck.lastCheckIn
                        ? duplicateCheck.lastCheckIn.checkInAt
                        : duplicateCheck.lastCheckIn.checkInTime;

                // Log duplicate attempt
                await this.logDuplicateAttempt(
                    user.id,
                    biometricId,
                    gymId,
                    userType,
                    lastCheckInTime,
                    timestamp
                );

                // Return duplicate info instead of throwing
                return {
                    success: false,
                    userType,
                    attendance: duplicateCheck.lastCheckIn,
                    message: `Already checked in at ${lastCheckInTime?.toLocaleString()}`,
                    user: {
                        id: user.id,
                        name: user.name,
                        email: user.email,
                    },
                    checkInTime: lastCheckInTime || new Date(),
                    isDuplicate: true,
                };
            }

            // Process check-in using unified AttendanceService
            const attendance = await this.attendanceService.processCheckIn({
                userId: userIdentifier,
                gymId: gymId,
                qrCodeId: "BIOMETRIC", // Use special identifier for biometric
                verificationToken: `BIOMETRIC_${biometricId}`,
                userType: userType,
            });

            // For staff, add biometric notes
            if (userType === "staff") {
                await this.prisma.staffAttendance.update({
                    where: { id: attendance.id },
                    data: {
                        notes: `Biometric check-in (ID: ${biometricId})${matchScore ? `, Match: ${matchScore}%` : ""}`,
                    },
                });
            }

            // Log successful check-in
            await this.logSuccessfulCheckIn(
                user.id,
                biometricId,
                gymId,
                userType,
                attendance.id,
                timestamp,
                matchScore
            );

            const checkInTime =
                "checkInAt" in attendance ? attendance.checkInAt : attendance.checkInTime;

            return {
                success: true,
                userType,
                attendance,
                message: `Welcome ${user.name || user.email}! Successfully checked in as ${userType}.`,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                },
                checkInTime: checkInTime || new Date(),
            };
        } catch (error) {
            // Log error
            console.error("Error processing biometric check-in:", error);
            throw error;
        }
    }

    /**
     * Process biometric check-out
     * For staff members who need to check out
     */
    async processCheckOut(params: BiometricCheckInParams): Promise<BiometricCheckInResult> {
        const { biometricId, gymId, timestamp } = params;

        try {
            // Find member profile by biometricId
            const memberProfile = await this.prisma.memberProfile.findUnique({
                where: { biometricId: biometricId },
                select: {
                    id: true,
                    userId: true,
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            staffProfile: {
                                select: {
                                    id: true,
                                    status: true,
                                },
                            },
                        },
                    },
                },
            });

            // If not found in member profile, check staff profile
            let staffProfile = null;
            if (!memberProfile) {
                staffProfile = await this.prisma.staffProfile.findUnique({
                    where: { biometricId: biometricId },
                    select: {
                        id: true,
                        userId: true,
                        status: true,
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                            },
                        },
                    },
                });
            }

            if (!memberProfile && !staffProfile) {
                throw new Error("User not found for biometric ID");
            }

            const user = memberProfile ? memberProfile.user : staffProfile!.user;
            const staffProfileData = memberProfile?.user.staffProfile || staffProfile;

            if (!staffProfileData) {
                throw new Error("Staff profile not found for biometric ID");
            }

            // Find active check-in for today
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const activeAttendance = await this.prisma.staffAttendance.findFirst({
                where: {
                    staffId: staffProfileData.id,
                    gymId: gymId,
                    date: {
                        gte: today,
                    },
                    checkOutTime: null,
                },
                orderBy: {
                    checkInTime: "desc",
                },
            });

            if (!activeAttendance) {
                throw new Error("No active check-in found for today");
            }

            // Process check-out using AttendanceService
            const attendance = await this.attendanceService.processCheckOut(
                activeAttendance.id,
                "staff"
            ) as any; // StaffAttendanceRecord with calculated hours

            // Log successful check-out
            await this.securityAuditor.logAccess({
                id: `biometric_checkout_${Date.now()}`,
                userId: user.id,
                action: "BIOMETRIC_CHECKOUT",
                resource: "ATTENDANCE",
                resourceId: attendance.id,
                gymId: gymId,
                result: "ALLOWED",
                reason: `Biometric check-out successful for ${user.name || user.email}`,
                ipAddress: "biometric-device",
                userAgent: "biometric-bridge",
                timestamp: timestamp || new Date(),
                severity: "LOW",
            });

            return {
                success: true,
                userType: "staff",
                attendance,
                message: `Goodbye ${user.name}! Total hours: ${attendance.totalHours || 0}`,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                },
                checkInTime: attendance.checkOutTime || new Date(),
            };
        } catch (error) {
            console.error("Error processing biometric check-out:", error);
            throw error;
        }
    }

    /**
     * Determine user type for staff profile
     */
    private determineStaffUserType(
        staffProfile: any,
        gymId: string
    ): { userType: UserType | null; userIdentifier: string } {
        // Check if staff profile is active and has gym access
        const hasStaffAccess =
            staffProfile.status === "ACTIVE" &&
            staffProfile.user.userRoles.length > 0;

        if (hasStaffAccess) {
            return {
                userType: "staff",
                userIdentifier: staffProfile.id,
            };
        }

        return {
            userType: null,
            userIdentifier: staffProfile.userId,
        };
    }

    /**
     * Determine user type and identifier
     */
    private determineUserType(
        user: any,
        memberProfile: any,
        gymId: string
    ): { userType: UserType | null; userIdentifier: string } {
        // Check if user is staff with active profile and gym access
        const hasStaffAccess =
            user.staffProfile &&
            user.staffProfile.status === "ACTIVE" &&
            user.userRoles.length > 0;

        if (hasStaffAccess) {
            return {
                userType: "staff",
                userIdentifier: user.staffProfile.id,
            };
        }

        // Check if user is member with active subscription
        const hasActiveMembership =
            memberProfile && memberProfile.gymSubscriptions.length > 0;

        if (hasActiveMembership) {
            return {
                userType: "member",
                userIdentifier: user.id,
            };
        }

        return {
            userType: null,
            userIdentifier: user.id,
        };
    }

    /**
     * Log unauthorized access attempt
     */
    private async logUnauthorizedAccess(
        biometricId: string,
        gymId: string,
        timestamp?: Date
    ): Promise<void> {
        await this.securityAuditor.logAccess({
            id: `biometric_unauthorized_${Date.now()}`,
            userId: "UNKNOWN",
            action: "BIOMETRIC_UNAUTHORIZED_ACCESS",
            resource: "ATTENDANCE",
            resourceId: biometricId.toString(),
            gymId: gymId,
            result: "DENIED",
            reason: `Unknown biometric ID attempted access: ${biometricId}`,
            ipAddress: "biometric-device",
            userAgent: "biometric-bridge",
            timestamp: timestamp || new Date(),
            severity: "HIGH",
        });
    }

    /**
     * Log no access (no membership or staff profile)
     */
    private async logNoAccess(
        userId: string,
        biometricId: string,
        gymId: string,
        timestamp?: Date
    ): Promise<void> {
        await this.securityAuditor.logAccess({
            id: `biometric_no_access_${Date.now()}`,
            userId: userId,
            action: "BIOMETRIC_NO_ACCESS",
            resource: "ATTENDANCE",
            resourceId: biometricId.toString(),
            gymId: gymId,
            result: "DENIED",
            reason: "User has no active membership or staff profile at this gym",
            ipAddress: "biometric-device",
            userAgent: "biometric-bridge",
            timestamp: timestamp || new Date(),
            severity: "MEDIUM",
        });
    }

    /**
     * Log duplicate check-in attempt
     */
    private async logDuplicateAttempt(
        userId: string,
        biometricId: string,
        gymId: string,
        userType: UserType,
        lastCheckInTime: Date | null | undefined,
        timestamp?: Date
    ): Promise<void> {
        await this.securityAuditor.logAccess({
            id: `biometric_duplicate_${Date.now()}`,
            userId: userId,
            action: "BIOMETRIC_DUPLICATE_CHECKIN",
            resource: "ATTENDANCE",
            resourceId: biometricId.toString(),
            gymId: gymId,
            result: "DENIED",
            reason: `Duplicate ${userType} check-in attempt. Last check-in: ${lastCheckInTime?.toISOString()}`,
            ipAddress: "biometric-device",
            userAgent: "biometric-bridge",
            timestamp: timestamp || new Date(),
            severity: "LOW",
        });
    }

    /**
     * Log successful check-in
     */
    private async logSuccessfulCheckIn(
        userId: string,
        biometricId: string,
        gymId: string,
        userType: UserType,
        attendanceId: string,
        timestamp?: Date,
        matchScore?: number
    ): Promise<void> {
        await this.securityAuditor.logAccess({
            id: `biometric_checkin_${Date.now()}`,
            userId: userId,
            action: "BIOMETRIC_CHECKIN_SUCCESS",
            resource: "ATTENDANCE",
            resourceId: attendanceId,
            gymId: gymId,
            result: "ALLOWED",
            reason: `Biometric check-in successful as ${userType}`,
            ipAddress: "biometric-device",
            userAgent: "biometric-bridge",
            timestamp: timestamp || new Date(),
            severity: "LOW",
            metadata: {
                biometricId: biometricId,
                userType: userType,
                matchScore: matchScore,
            },
        });
    }
}
