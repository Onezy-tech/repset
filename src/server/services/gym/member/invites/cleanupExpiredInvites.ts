import { ServiceContext } from "@/server/types/serviceContext";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { InviteStatus, SubscriptionStatus, PaymentStatus } from "@prisma/client";

export interface CleanupResult {
  processedInvites: number;
  softDeletedUsers: number;
  softDeletedMemberProfiles: number;
  deactivatedSubscriptions: number;
  cancelledPayments: number;
  orphanedRecordsFound: number;
  orphanedRecordsCleaned: number;
  errors: string[];
  warnings: string[];
}

export interface CleanupOptions {
  dryRun?: boolean; // If true, only report what would be cleaned up
  batchSize?: number; // Number of records to process at once
  maxAge?: number; // Maximum age in days for expired invites to be cleaned up
  cleanupOrphaned?: boolean; // Whether to clean up orphaned records
}

/**
 * Comprehensive cleanup procedure for expired member invites
 * Implements soft-delete functionality and orphaned record cleanup
 */
export async function cleanupExpiredInvites(
  ctx: ServiceContext,
  options: CleanupOptions = {}
): Promise<CleanupResult> {
  return withServiceErrorHandling(
    async () => {
      const {
        dryRun = false,
        batchSize = 50,
        maxAge = 90, // Clean up invites expired for more than 90 days
        cleanupOrphaned = true,
      } = options;

      const result: CleanupResult = {
        processedInvites: 0,
        softDeletedUsers: 0,
        softDeletedMemberProfiles: 0,
        deactivatedSubscriptions: 0,
        cancelledPayments: 0,
        orphanedRecordsFound: 0,
        orphanedRecordsCleaned: 0,
        errors: [],
        warnings: [],
      };

      const now = new Date();
      const cleanupThreshold = new Date(now.getTime() - (maxAge * 24 * 60 * 60 * 1000));

      console.log(`[CLEANUP] Starting expired invite cleanup (dryRun: ${dryRun})`);
      console.log(`[CLEANUP] Cleanup threshold: ${cleanupThreshold.toISOString()}`);

      try {
        // Find expired invites that are old enough to be cleaned up
        const expiredInvites = await ctx.prisma.memberInvite.findMany({
          where: {
            inviteStatus: InviteStatus.EXPIRED,
            updatedAt: {
              lt: cleanupThreshold,
            },
          },
          include: {
            createdUser: true,
            createdMemberProfile: true,
            createdSubscription: {
              include: {
                plan: true,
              },
            },
            createdPayment: true,
            gym: {
              select: {
                id: true,
                name: true,
              },
            },
          },
          take: batchSize,
        });

        console.log(`[CLEANUP] Found ${expiredInvites.length} expired invites to process`);

        // Process each expired invite
        for (const invite of expiredInvites) {
          try {
            if (!dryRun) {
              await ctx.prisma.$transaction(async (tx) => {
                // Soft delete the User record if it has a temporary Clerk ID
                if (invite.createdUser && invite.createdUser.clerkId.startsWith('temp_')) {
                  await tx.user.update({
                    where: { id: invite.createdUser.id },
                    data: {
                      // Mark as deleted by prefixing email with deleted timestamp
                      email: `deleted_${now.getTime()}_${invite.createdUser.email}`,
                      name: `[DELETED] ${invite.createdUser.name || 'Unknown'}`,
                      phone: null,
                      imageUrl: null,
                    },
                  });
                  result.softDeletedUsers++;
                }

                // Soft delete the MemberProfile record
                if (invite.createdMemberProfile) {
                  await tx.memberProfile.update({
                    where: { id: invite.createdMemberProfile.id },
                    data: {
                      firstName: '[DELETED]',
                      lastName: '[DELETED]',
                      address: null,
                      emergencyContact: null,
                      emergencyPhone: null,
                      medicalConditions: null,
                      previousInjuries: null,
                      occupation: null,
                      previousChallenges: null,
                      successMeasurement: null,
                    },
                  });
                  result.softDeletedMemberProfiles++;
                }

                // Deactivate the GymSubscription
                if (invite.createdSubscription && invite.createdSubscription.status !== SubscriptionStatus.INACTIVE) {
                  await tx.gymSubscription.update({
                    where: { id: invite.createdSubscription.id },
                    data: {
                      status: SubscriptionStatus.INACTIVE,
                      currentPeriodEnd: now,
                    },
                  });
                  result.deactivatedSubscriptions++;
                }

                // Cancel the Payment record
                if (invite.createdPayment && invite.createdPayment.status !== PaymentStatus.FAILED) {
                  await tx.payment.update({
                    where: { id: invite.createdPayment.id },
                    data: {
                      status: PaymentStatus.FAILED,
                      metadata: {
                        ...(invite.createdPayment.metadata as any || {}),
                        cancelledReason: 'Invite expired and cleaned up',
                        cancelledAt: now.toISOString(),
                        originalStatus: invite.createdPayment.status,
                      },
                    },
                  });
                  result.cancelledPayments++;
                }

                // Update the invite record to mark it as cleaned up
                await tx.memberInvite.update({
                  where: { id: invite.id },
                  data: {
                    // Add cleanup metadata
                    updatedAt: now,
                  },
                });
              });
            }

            result.processedInvites++;

            console.log(`[CLEANUP] ${dryRun ? 'Would process' : 'Processed'} expired invite ${invite.id} for ${invite.email}`);
          } catch (error) {
            const errorMsg = `Failed to cleanup invite ${invite.id}: ${error instanceof Error ? error.message : 'Unknown error'}`;
            result.errors.push(errorMsg);
            console.error(`[CLEANUP] ${errorMsg}`);
          }
        }

        // Clean up orphaned records if requested
        if (cleanupOrphaned) {
          const orphanedResult = await cleanupOrphanedRecords(ctx, { dryRun, batchSize });
          result.orphanedRecordsFound = orphanedResult.orphanedRecordsFound;
          result.orphanedRecordsCleaned = orphanedResult.orphanedRecordsCleaned;
          result.errors.push(...orphanedResult.errors);
          result.warnings.push(...orphanedResult.warnings);
        }

        console.log(`[CLEANUP] Cleanup completed:`);
        console.log(`- Processed invites: ${result.processedInvites}`);
        console.log(`- Soft deleted users: ${result.softDeletedUsers}`);
        console.log(`- Soft deleted member profiles: ${result.softDeletedMemberProfiles}`);
        console.log(`- Deactivated subscriptions: ${result.deactivatedSubscriptions}`);
        console.log(`- Cancelled payments: ${result.cancelledPayments}`);
        console.log(`- Orphaned records found: ${result.orphanedRecordsFound}`);
        console.log(`- Orphaned records cleaned: ${result.orphanedRecordsCleaned}`);
        console.log(`- Errors: ${result.errors.length}`);
        console.log(`- Warnings: ${result.warnings.length}`);

        return result;
      } catch (error) {
        const errorMsg = `General error in cleanupExpiredInvites: ${error instanceof Error ? error.message : 'Unknown error'}`;
        result.errors.push(errorMsg);
        console.error(`[CLEANUP] ${errorMsg}`);
        return result;
      }
    },
    {
      operationName: "cleanupExpiredInvites",
      userId: ctx.user?.id || "system",
      requestId: ctx.requestId || "system-cleanup-job",
    }
  );
}

/**
 * Clean up orphaned records that are not associated with any valid invite
 */
async function cleanupOrphanedRecords(
  ctx: ServiceContext,
  options: { dryRun?: boolean; batchSize?: number }
): Promise<{
  orphanedRecordsFound: number;
  orphanedRecordsCleaned: number;
  errors: string[];
  warnings: string[];
}> {
  const { dryRun = false, batchSize = 50 } = options;
  const result = {
    orphanedRecordsFound: 0,
    orphanedRecordsCleaned: 0,
    errors: [] as string[],
    warnings: [] as string[],
  };

  try {
    // Find users with temporary Clerk IDs that are not referenced by any invite
    const orphanedUsers = await ctx.prisma.user.findMany({
      where: {
        clerkId: {
          startsWith: 'temp_',
        },
        memberInvites: {
          none: {},
        },
        // Only consider users older than 7 days to avoid cleaning up recently created ones
        createdAt: {
          lt: new Date(Date.now() - (7 * 24 * 60 * 60 * 1000)),
        },
      },
      take: batchSize,
    });

    result.orphanedRecordsFound += orphanedUsers.length;

    for (const user of orphanedUsers) {
      try {
        if (!dryRun) {
          await ctx.prisma.$transaction(async (tx) => {
            // Find and clean up associated records
            const memberProfile = await tx.memberProfile.findUnique({
              where: { userId: user.id },
            });

            const subscriptions = await tx.gymSubscription.findMany({
              where: { memberProfileId: memberProfile?.id },
            });

            const payments = await tx.payment.findMany({
              where: { userId: user.id },
            });

            // Soft delete member profile
            if (memberProfile) {
              await tx.memberProfile.update({
                where: { id: memberProfile.id },
                data: {
                  firstName: '[ORPHANED-DELETED]',
                  lastName: '[ORPHANED-DELETED]',
                  address: null,
                  emergencyContact: null,
                  emergencyPhone: null,
                },
              });
            }

            // Deactivate subscriptions
            for (const subscription of subscriptions) {
              await tx.gymSubscription.update({
                where: { id: subscription.id },
                data: {
                  status: SubscriptionStatus.INACTIVE,
                },
              });
            }

            // Cancel payments
            for (const payment of payments) {
              await tx.payment.update({
                where: { id: payment.id },
                data: {
                  status: PaymentStatus.FAILED,
                  metadata: {
                    ...(payment.metadata as any || {}),
                    cancelledReason: 'Orphaned record cleanup',
                    cancelledAt: new Date().toISOString(),
                  },
                },
              });
            }

            // Soft delete user
            await tx.user.update({
              where: { id: user.id },
              data: {
                email: `orphaned_deleted_${Date.now()}_${user.email}`,
                name: `[ORPHANED-DELETED] ${user.name || 'Unknown'}`,
                phone: null,
                imageUrl: null,
              },
            });
          });
        }

        result.orphanedRecordsCleaned++;
        console.log(`[CLEANUP] ${dryRun ? 'Would clean' : 'Cleaned'} orphaned user ${user.id} (${user.email})`);
      } catch (error) {
        const errorMsg = `Failed to cleanup orphaned user ${user.id}: ${error instanceof Error ? error.message : 'Unknown error'}`;
        result.errors.push(errorMsg);
        console.error(`[CLEANUP] ${errorMsg}`);
      }
    }

    if (orphanedUsers.length > 0) {
      console.log(`[CLEANUP] Found and ${dryRun ? 'would clean' : 'cleaned'} ${orphanedUsers.length} orphaned users`);
    }

    return result;
  } catch (error) {
    const errorMsg = `Error in cleanupOrphanedRecords: ${error instanceof Error ? error.message : 'Unknown error'}`;
    result.errors.push(errorMsg);
    console.error(`[CLEANUP] ${errorMsg}`);
    return result;
  }
}

/**
 * Get cleanup statistics and recommendations
 */
export async function getCleanupStats(
  ctx: ServiceContext,
  gymId?: string
): Promise<{
  expiredInvitesReadyForCleanup: number;
  orphanedUsersFound: number;
  totalStorageImpact: {
    users: number;
    memberProfiles: number;
    subscriptions: number;
    payments: number;
  };
  recommendations: string[];
}> {
  return withServiceErrorHandling(
    async () => {
      const now = new Date();
      const cleanupThreshold = new Date(now.getTime() - (90 * 24 * 60 * 60 * 1000)); // 90 days
      const orphanThreshold = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000)); // 7 days

      const whereClause = gymId ? { gymId } : {};

      const [expiredInvitesCount, orphanedUsersCount, totalUsers, totalMemberProfiles, totalSubscriptions, totalPayments] = await Promise.all([
        // Count expired invites ready for cleanup
        ctx.prisma.memberInvite.count({
          where: {
            ...whereClause,
            inviteStatus: InviteStatus.EXPIRED,
            updatedAt: {
              lt: cleanupThreshold,
            },
          },
        }),

        // Count orphaned users
        ctx.prisma.user.count({
          where: {
            clerkId: {
              startsWith: 'temp_',
            },
            memberInvites: {
              none: {},
            },
            createdAt: {
              lt: orphanThreshold,
            },
          },
        }),

        // Count total records for impact assessment
        ctx.prisma.user.count({
          where: {
            clerkId: {
              startsWith: 'temp_',
            },
          },
        }),

        ctx.prisma.memberProfile.count({
          where: {
            user: {
              clerkId: {
                startsWith: 'temp_',
              },
            },
          },
        }),

        ctx.prisma.gymSubscription.count({
          where: {
            memberProfile: {
              user: {
                clerkId: {
                  startsWith: 'temp_',
                },
              },
            },
          },
        }),

        ctx.prisma.payment.count({
          where: {
            user: {
              clerkId: {
                startsWith: 'temp_',
              },
            },
          },
        }),
      ]);

      const recommendations: string[] = [];

      if (expiredInvitesCount > 0) {
        recommendations.push(`${expiredInvitesCount} expired invites are ready for cleanup`);
      }

      if (orphanedUsersCount > 0) {
        recommendations.push(`${orphanedUsersCount} orphaned user records found`);
      }

      if (expiredInvitesCount > 100) {
        recommendations.push('Consider running cleanup more frequently to prevent large backlogs');
      }

      if (orphanedUsersCount > 50) {
        recommendations.push('High number of orphaned records detected - investigate invite creation process');
      }

      if (expiredInvitesCount === 0 && orphanedUsersCount === 0) {
        recommendations.push('No cleanup needed at this time');
      }

      return {
        expiredInvitesReadyForCleanup: expiredInvitesCount,
        orphanedUsersFound: orphanedUsersCount,
        totalStorageImpact: {
          users: totalUsers,
          memberProfiles: totalMemberProfiles,
          subscriptions: totalSubscriptions,
          payments: totalPayments,
        },
        recommendations,
      };
    },
    {
      operationName: "getCleanupStats",
      userId: ctx.user?.id || "system",
      requestId: ctx.requestId || "system-cleanup-stats",
    }
  );
}