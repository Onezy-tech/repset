import {  PrismaClient  } from "@/lib/prisma/generated/client";
import { createHmac, randomBytes } from "crypto";
import QRCode from "qrcode";
import { SecurityAuditor } from "../security/securityAuditor";

/**
 * QR Code data structure
 */
export interface QRCodeData {
    id: string;
    gymId: string;
    code: string;
    signature: string;
    name?: string | null;
    description?: string | null;
    isActive: boolean;
    scanCount: number;
    lastScannedAt?: Date | null;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * QR Code generation parameters
 */
export interface GenerateQRCodeParams {
    gymId: string;
    name?: string;
    description?: string;
    createdBy: string;
}

/**
 * QR Code images (PNG and SVG formats)
 */
export interface QRCodeImages {
    pngDataUrl: string;
    svgDataUrl: string;
}

/**
 * QR Code statistics
 */
export interface QRCodeStats {
    totalScans: number;
    uniqueUsers: number;
    lastScannedAt?: Date | null;
    scansByDate: Array<{
        date: string;
        count: number;
    }>;
    scansByUser: Array<{
        userId: string;
        userName: string;
        scanCount: number;
    }>;
}

/**
 * Date range for filtering
 */
export interface DateRange {
    start: Date;
    end: Date;
}

/**
 * QR Code Service
 * Handles QR code generation, verification, and management for gym attendance
 */
export class QRCodeService {
    private prisma: PrismaClient;
    private secret: string;
    private securityAuditor: SecurityAuditor;

    constructor(prisma: PrismaClient) {
        this.prisma = prisma;
        this.securityAuditor = new SecurityAuditor(prisma);

        // Get QR code secret from environment
        this.secret = process.env.QR_CODE_SECRET || "";

        if (!this.secret) {
            throw new Error("QR_CODE_SECRET environment variable is not set");
        }
    }

    /**
     * Generate a unique QR code with HMAC-SHA256 signature
     */
    async generateQRCode(params: GenerateQRCodeParams): Promise<QRCodeData> {
        try {
            // Generate unique code
            const code = this.generateUniqueCode();

            // Generate HMAC signature
            const signature = this.generateSignature(code, params.gymId);

            // Create QR code in database
            const qrCode = await this.prisma.gymQRCode.create({
                data: {
                    code,
                    signature,
                    gymId: params.gymId,
                    name: params.name,
                    description: params.description,
                    createdBy: params.createdBy,
                    isActive: true,
                    scanCount: 0,
                },
            });

            // Log QR code generation to security audit log
            await this.securityAuditor.logAccess({
                id: `qr_gen_${Date.now()}`,
                userId: params.createdBy,
                action: "QR_CODE_GENERATED",
                resource: "qr_code",
                resourceId: qrCode.id,
                gymId: params.gymId,
                result: "ALLOWED",
                reason: `QR code generated: ${params.name || "Unnamed"}`,
                ipAddress: "system",
                userAgent: "QRCodeService",
                timestamp: new Date(),
                severity: "LOW",
            });

            return qrCode;
        } catch (error) {
            if (process.env.NODE_ENV === "development") {
                console.error("Error generating QR code:", error);
            }
            throw new Error("Failed to generate QR code");
        }
    }

    /**
     * Verify QR code signature
     */
    verifySignature(code: string, signature: string, gymId: string): boolean {
        try {
            const expectedSignature = this.generateSignature(code, gymId);

            // Use timing-safe comparison to prevent timing attacks
            return this.timingSafeEqual(signature, expectedSignature);
        } catch (error) {
            if (process.env.NODE_ENV === "development") {
                console.error("Error verifying signature:", error);
            }
            return false;
        }
    }

    /**
     * Generate QR code images in PNG and SVG formats
     */
    async generateQRImages(url: string): Promise<QRCodeImages> {
        try {
            // Generate PNG as data URL
            const pngDataUrl = await QRCode.toDataURL(url, {
                errorCorrectionLevel: "M",
                type: "image/png",
                width: 512,
                margin: 2,
                color: {
                    dark: "#000000",
                    light: "#FFFFFF",
                },
            });

            // Generate SVG as data URL
            const svgString = await QRCode.toString(url, {
                errorCorrectionLevel: "M",
                type: "svg",
                width: 512,
                margin: 2,
                color: {
                    dark: "#000000",
                    light: "#FFFFFF",
                },
            });

            // Convert SVG string to data URL
            const svgDataUrl = `data:image/svg+xml;base64,${Buffer.from(svgString).toString("base64")}`;

            return {
                pngDataUrl,
                svgDataUrl,
            };
        } catch (error) {
            if (process.env.NODE_ENV === "development") {
                console.error("Error generating QR images:", error);
            }
            throw new Error("Failed to generate QR code images");
        }
    }

    /**
     * Deactivate a QR code
     */
    async deactivateQRCode(qrCodeId: string, deactivatedBy?: string): Promise<void> {
        try {
            // Get QR code details before deactivation
            const qrCode = await this.prisma.gymQRCode.findUnique({
                where: { id: qrCodeId },
                select: {
                    id: true,
                    gymId: true,
                    name: true,
                    createdBy: true,
                },
            });

            if (!qrCode) {
                throw new Error("QR code not found");
            }

            // Deactivate the QR code
            await this.prisma.gymQRCode.update({
                where: { id: qrCodeId },
                data: { isActive: false },
            });

            // Log QR code deactivation to security audit log
            // Use deactivatedBy if provided, otherwise use createdBy as fallback
            const userId = deactivatedBy || qrCode.createdBy;

            await this.securityAuditor.logAccess({
                id: `qr_deact_${Date.now()}`,
                userId,
                action: "QR_CODE_DEACTIVATED",
                resource: "qr_code",
                resourceId: qrCodeId,
                gymId: qrCode.gymId,
                result: "ALLOWED",
                reason: `QR code deactivated: ${qrCode.name || "Unnamed"}`,
                ipAddress: "system",
                userAgent: "QRCodeService",
                timestamp: new Date(),
                severity: "MEDIUM",
            });
        } catch (error) {
            if (process.env.NODE_ENV === "development") {
                console.error("Error deactivating QR code:", error);
            }
            throw new Error("Failed to deactivate QR code");
        }
    }

    /**
     * Get QR code statistics with optional date range filtering
     */
    async getQRCodeStats(
        qrCodeId: string,
        dateRange?: DateRange
    ): Promise<QRCodeStats> {
        try {
            // Get QR code details
            const qrCode = await this.prisma.gymQRCode.findUnique({
                where: { id: qrCodeId },
                select: {
                    scanCount: true,
                    lastScannedAt: true,
                },
            });

            if (!qrCode) {
                throw new Error("QR code not found");
            }

            // Build date filter
            const dateFilter = dateRange
                ? {
                    gte: dateRange.start,
                    lte: dateRange.end,
                }
                : undefined;

            // Get member attendance records
            const memberAttendances = await this.prisma.attendance.findMany({
                where: {
                    qrCodeId,
                    ...(dateFilter && { checkInAt: dateFilter }),
                },
                select: {
                    userId: true,
                    checkInAt: true,
                    user: {
                        select: {
                            name: true,
                        },
                    },
                },
            });

            // Get staff attendance records
            const staffAttendances = await this.prisma.staffAttendance.findMany({
                where: {
                    qrCodeId,
                    ...(dateFilter && { checkInTime: dateFilter }),
                },
                select: {
                    staffId: true,
                    checkInTime: true,
                    staff: {
                        select: {
                            user: {
                                select: {
                                    name: true,
                                },
                            },
                        },
                    },
                },
            });

            // Calculate unique users (members + staff)
            const uniqueUserIds = new Set<string>();
            memberAttendances.forEach((att) => uniqueUserIds.add(att.userId));
            staffAttendances.forEach((att) => uniqueUserIds.add(att.staffId));

            // Calculate scans by date
            const scansByDateMap = new Map<string, number>();

            memberAttendances.forEach((att) => {
                const dateKey = att.checkInAt.toISOString().split("T")[0]!;
                scansByDateMap.set(dateKey, (scansByDateMap.get(dateKey) || 0) + 1);
            });

            staffAttendances.forEach((att) => {
                if (att.checkInTime) {
                    const dateKey = att.checkInTime.toISOString().split("T")[0]!;
                    scansByDateMap.set(dateKey, (scansByDateMap.get(dateKey) || 0) + 1);
                }
            });

            const scansByDate = Array.from(scansByDateMap.entries())
                .map(([date, count]) => ({ date, count }))
                .sort((a, b) => a.date.localeCompare(b.date));

            // Calculate scans by user
            const scansByUserMap = new Map<string, { name: string; count: number }>();

            memberAttendances.forEach((att) => {
                const existing = scansByUserMap.get(att.userId);
                if (existing) {
                    existing.count++;
                } else {
                    scansByUserMap.set(att.userId, {
                        name: att.user.name || "Unknown",
                        count: 1,
                    });
                }
            });

            staffAttendances.forEach((att) => {
                const existing = scansByUserMap.get(att.staffId);
                if (existing) {
                    existing.count++;
                } else {
                    scansByUserMap.set(att.staffId, {
                        name: att.staff.user.name || "Unknown",
                        count: 1,
                    });
                }
            });

            const scansByUser = Array.from(scansByUserMap.entries())
                .map(([userId, data]) => ({
                    userId,
                    userName: data.name,
                    scanCount: data.count,
                }))
                .sort((a, b) => b.scanCount - a.scanCount);

            // Calculate total scans in the date range
            const totalScans = memberAttendances.length + staffAttendances.length;

            return {
                totalScans,
                uniqueUsers: uniqueUserIds.size,
                lastScannedAt: qrCode.lastScannedAt,
                scansByDate,
                scansByUser,
            };
        } catch (error) {
            if (process.env.NODE_ENV === "development") {
                console.error("Error getting QR code stats:", error);
            }
            throw new Error("Failed to get QR code statistics");
        }
    }

    /**
     * Generate a unique code for QR code
     */
    private generateUniqueCode(): string {
        return randomBytes(16).toString("hex");
    }

    /**
     * Generate HMAC-SHA256 signature for QR code
     */
    private generateSignature(code: string, gymId: string): string {
        const data = `${code}:${gymId}`;
        const hmac = createHmac("sha256", this.secret);
        hmac.update(data);
        return hmac.digest("hex");
    }

    /**
     * Timing-safe string comparison to prevent timing attacks
     */
    private timingSafeEqual(a: string, b: string): boolean {
        if (a.length !== b.length) {
            return false;
        }

        let result = 0;
        for (let i = 0; i < a.length; i++) {
            result |= a.charCodeAt(i) ^ b.charCodeAt(i);
        }

        return result === 0;
    }
}
