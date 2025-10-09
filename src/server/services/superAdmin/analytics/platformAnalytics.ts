// src/server/services/superAdmin/analytics/platformAnalytics.ts

import { prisma } from "@/db";

export interface PlatformStats {
  totalUsers: number;
  totalGyms: number;
  totalRevenue: number;
  totalMembers: number;
  totalAdmins: number;
  totalStaff: number;
  activeGyms: number;
  pendingGyms: number;
  suspendedGyms: number;
  recentRegistrations: number;
  systemHealth: number;
}

export interface RevenueData {
  date: string;
  amount: number;
  count: number;
}

export interface UserGrowthData {
  date: string;
  users: number;
  gyms: number;
}

/**
 * Get comprehensive platform statistics
 */
export async function getPlatformStats(): Promise<PlatformStats> {
  try {
    const [
      totalUsers,
      totalGyms,
      totalRevenue,
      roleStats,
      gymStatusStats,
      recentUsers,
    ] = await Promise.all([
      // Total users
      prisma.user.count(),

      // Total gyms (not deleted)
      prisma.gym.count({
        where: {
          deletedAt: null
        }
      }),

      // Total revenue
      prisma.payment.aggregate({
        where: {
          status: 'CAPTURED'
        },
        _sum: {
          amount: true
        }
      }),

      // Role statistics
      prisma.user.groupBy({
        by: ['platformRoles'],
        _count: {
          platformRoles: true
        }
      }),

      // Gym status statistics
      prisma.gym.groupBy({
        by: ['status'],
        where: {
          deletedAt: null
        },
        _count: {
          status: true
        }
      }),

      // Recent registrations (last 7 days)
      prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          }
        }
      })
    ]);

    // Process role statistics
    const roleMap = roleStats.reduce((acc, stat) => {
      acc[stat.platformRoles] = stat._count.platformRoles;
      return acc;
    }, {} as Record<string, number>);

    // Process gym status statistics
    const gymStatusMap = gymStatusStats.reduce((acc, stat) => {
      acc[stat.status] = stat._count.status;
      return acc;
    }, {} as Record<string, number>);

    // Calculate member count (users with MEMBER role in any gym)
    const totalMembers = await prisma.userRole.count({
      where: {
        role: 'MEMBER'
      }
    });

    return {
      totalUsers,
      totalGyms,
      totalRevenue: totalRevenue._sum.amount || 0,
      totalMembers,
      totalAdmins: roleMap.ADMIN || 0,
      totalStaff: roleMap.USER || 0, // Staff are typically USER role with gym-specific roles
      activeGyms: gymStatusMap.ACTIVE || 0,
      pendingGyms: gymStatusMap.PENDING || 0,
      suspendedGyms: gymStatusMap.SUSPENDED || 0,
      recentRegistrations: recentUsers,
      systemHealth: 98.5 // Mock system health - replace with actual monitoring
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching platform stats:", error);
    throw new Error("Failed to fetch platform statistics");
  }
}

/**
 * Get revenue analytics over time
 */
export async function getRevenueAnalytics(days: number = 30): Promise<RevenueData[]> {
  try {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const payments = await prisma.payment.findMany({
      where: {
        status: 'CAPTURED',
        createdAt: {
          gte: startDate
        }
      },
      select: {
        amount: true,
        createdAt: true
      },
      orderBy: {
        createdAt: 'asc'
      }
    });

    // Group by date
    const revenueByDate = payments.reduce((acc, payment) => {
      const date = payment.createdAt.toISOString().split('T')[0];
      if (!date) return acc;
      if (!acc[date]) {
        acc[date] = { amount: 0, count: 0 };
      }
      acc[date]!.amount += payment.amount;
      acc[date]!.count += 1;
      return acc;
    }, {} as Record<string, { amount: number; count: number }>);

    // Convert to array format
    return Object.entries(revenueByDate).map(([date, data]) => ({
      date,
      amount: data.amount,
      count: data.count
    }));
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching revenue analytics:", error);
    throw new Error("Failed to fetch revenue analytics");
  }
}

/**
 * Get user growth analytics
 */
export async function getUserGrowthAnalytics(days: number = 30): Promise<UserGrowthData[]> {
  try {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [users, gyms] = await Promise.all([
      prisma.user.findMany({
        where: {
          createdAt: {
            gte: startDate
          }
        },
        select: {
          createdAt: true
        },
        orderBy: {
          createdAt: 'asc'
        }
      }),
      prisma.gym.findMany({
        where: {
          createdAt: {
            gte: startDate
          },
          deletedAt: null
        },
        select: {
          createdAt: true
        },
        orderBy: {
          createdAt: 'asc'
        }
      })
    ]);

    // Group by date
    const dataByDate: Record<string, { users: number; gyms: number }> = {};

    users.forEach(user => {
      const date = user.createdAt.toISOString().split('T')[0];
      if (!date) return;
      if (!dataByDate[date]) {
        dataByDate[date] = { users: 0, gyms: 0 };
      }
      dataByDate[date]!.users += 1;
    });

    gyms.forEach(gym => {
      const date = gym.createdAt.toISOString().split('T')[0];
      if (!date) return;
      if (!dataByDate[date]) {
        dataByDate[date] = { users: 0, gyms: 0 };
      }
      dataByDate[date]!.gyms += 1;
    });

    return Object.entries(dataByDate).map(([date, data]) => ({
      date,
      users: data.users,
      gyms: data.gyms
    }));
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching user growth analytics:", error);
    throw new Error("Failed to fetch user growth analytics");
  }
}

/**
 * Get recent activities across the platform
 */
export async function getRecentActivities(limit: number = 20) {
  try {
    const [recentUsers, recentGyms, recentPayments] = await Promise.all([
      // Recent user registrations
      prisma.user.findMany({
        take: limit / 3,
        orderBy: {
          createdAt: 'desc'
        },
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
          platformRoles: true
        }
      }),

      // Recent gym registrations
      prisma.gym.findMany({
        take: limit / 3,
        where: {
          deletedAt: null
        },
        orderBy: {
          createdAt: 'desc'
        },
        select: {
          id: true,
          name: true,
          createdAt: true,
          status: true,
          creator: {
            include: {
              user: {
                select: {
                  email: true,
                  name: true
                }
              }
            }
          }
        }
      }),

      // Recent payments
      prisma.payment.findMany({
        take: limit / 3,
        where: {
          status: 'CAPTURED'
        },
        orderBy: {
          createdAt: 'desc'
        },
        include: {
          user: {
            select: {
              email: true,
              name: true
            }
          },
          gym: {
            select: {
              name: true
            }
          }
        }
      })
    ]);

    // Combine and format activities
    const activities = [
      ...recentUsers.map(user => ({
        id: `user-${user.id}`,
        type: 'user_registration',
        message: `New user registered: ${user.email}`,
        timestamp: user.createdAt,
        severity: 'info' as const,
        details: user
      })),
      ...recentGyms.map(gym => ({
        id: `gym-${gym.id}`,
        type: 'gym_registration',
        message: `New gym registered: ${gym.name}`,
        timestamp: gym.createdAt,
        severity: 'success' as const,
        details: gym
      })),
      ...recentPayments.map(payment => ({
        id: `payment-${payment.id}`,
        type: 'payment',
        message: `Payment received: $${payment.amount} from ${payment.user?.email || 'Unknown'}`,
        timestamp: payment.createdAt,
        severity: 'success' as const,
        details: payment
      }))
    ];

    // Sort by timestamp and limit
    return activities
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  } catch (error) {

    throw new Error("Failed to fetch recent activities");
  }
}
