import { prisma } from "@/db";

/**
 * Service to clean up expired and used pair codes
 * NOTE: Currently disabled as pairCode model is not implemented in Prisma schema
 */

export interface PairCodeCleanupStats {
    expiredCodes: number;
    usedCodes: number;
    totalCleaned: number;
}

/**
 * Clean up expired pair codes (older than their expiry date)
 * DISABLED: pairCode model not implemented
 */
export async function cleanupExpiredPairCodes(): Promise<number> {
    // const result = await prisma.pairCode.deleteMany({
    //     where: {
    //         expiresAt: {
    //             lt: new Date()
    //         }
    //     }
    // });

    console.log('Pair code cleanup disabled - pairCode model not implemented');
    return 0; // result.count;
}

/**
 * Clean up used pair codes (older than 24 hours after being used)
 * DISABLED: pairCode model not implemented
 */
export async function cleanupUsedPairCodes(hoursAfterUse: number = 24): Promise<number> {
    // const cutoffDate = new Date(Date.now() - (hoursAfterUse * 60 * 60 * 1000));

    // const result = await prisma.pairCode.deleteMany({
    //     where: {
    //         used: true,
    //         usedAt: {
    //             lt: cutoffDate
    //         }
    //     }
    // });

    console.log('Used pair code cleanup disabled - pairCode model not implemented');
    return 0; // result.count;
}

/**
 * Clean up old pair codes for a specific gym (keep only the most recent 5)
 * DISABLED: pairCode model not implemented
 */
export async function cleanupOldGymPairCodes(gymId: string, keepCount: number = 5): Promise<number> {
    // Get all pair codes for this gym, ordered by creation date (newest first)
    // const allCodes = await prisma.pairCode.findMany({
    //     where: { gymId },
    //     orderBy: { createdAt: 'desc' },
    //     select: { id: true }
    // });

    // if (allCodes.length <= keepCount) {
    //     return 0; // Nothing to clean up
    // }

    // Get IDs of codes to delete (all except the most recent keepCount)
    // const codesToDelete = allCodes.slice(keepCount).map((code: any) => code.id);

    // const result = await prisma.pairCode.deleteMany({
    //     where: {
    //         id: {
    //             in: codesToDelete
    //         }
    //     }
    // });

    console.log('Old gym pair codes cleanup disabled - pairCode model not implemented');
    return 0; // result.count;
}

/**
 * Comprehensive pair code cleanup - runs all cleanup operations
 */
export async function runPairCodeCleanup(): Promise<PairCodeCleanupStats> {
    console.log('Starting pair code cleanup...');

    const expiredCodes = await cleanupExpiredPairCodes();
    const usedCodes = await cleanupUsedPairCodes(24); // Clean used codes older than 24 hours

    // Clean up old codes for each gym (keep only 5 most recent per gym)
    const gyms = await prisma.gym.findMany({
        select: { id: true },
        where: { deletedAt: null }
    });

    let gymCleanupCount = 0;
    for (const gym of gyms) {
        const cleaned = await cleanupOldGymPairCodes(gym.id, 5);
        gymCleanupCount += cleaned;
    }

    const totalCleaned = expiredCodes + usedCodes + gymCleanupCount;

    const stats: PairCodeCleanupStats = {
        expiredCodes,
        usedCodes: usedCodes + gymCleanupCount,
        totalCleaned
    };

    console.log('Pair code cleanup completed:', stats);
    return stats;
}

/**
 * Get pair code statistics for monitoring
 * DISABLED: pairCode model not implemented
 */
export async function getPairCodeStats() {
    // const [
    //     totalCodes,
    //     activeCodes,
    //     expiredCodes,
    //     usedCodes,
    //     oldestActiveCode,
    //     newestCode
    // ] = await Promise.all([
    //     prisma.pairCode.count(),
    //     prisma.pairCode.count({
    //         where: {
    //             used: false,
    //             expiresAt: { gt: new Date() }
    //         }
    //     }),
    //     prisma.pairCode.count({
    //         where: {
    //             expiresAt: { lt: new Date() }
    //         }
    //     }),
    //     prisma.pairCode.count({
    //         where: { used: true }
    //     }),
    //     prisma.pairCode.findFirst({
    //         where: {
    //             used: false,
    //             expiresAt: { gt: new Date() }
    //         },
    //         orderBy: { createdAt: 'asc' },
    //         select: { createdAt: true, expiresAt: true }
    //     }),
    //     prisma.pairCode.findFirst({
    //         orderBy: { createdAt: 'desc' },
    //         select: { createdAt: true, used: true, expiresAt: true }
    //     })
    // ]);

    return {
        totalCodes: 0,
        activeCodes: 0,
        expiredCodes: 0,
        usedCodes: 0,
        oldestActiveCode: null,
        newestCode: null,
        cleanupRecommended: false
    };
}
