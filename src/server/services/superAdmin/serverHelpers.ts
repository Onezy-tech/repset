import { prisma } from "@/db";
import { verifySuperAdminAccess } from "@/lib/superAdminAuth";

/**
 * Server-side helper to get SuperAdmin dashboard data
 * Used in server components for direct data fetching
 */
export async function getSuperAdminDashboardData(): Promise<{
  success: true;
  data: {
    stats: {
      totalGyms: number;
      totalUsers: number;
      totalRevenue: number;
      activeSubscriptions: number;
    };
    recentGyms: Array<{
      id: string;
      name: string;
      status: string;
      createdAt: Date;
      memberCount: number;
    }>;
    recentUsers: Array<{
      id: string;
      name: string | null;
      email: string;
      platformRoles: string;
      createdAt: Date;
    }>;
    platformAnalytics: {
      userGrowth: Array<{
        month: string;
        users: number;
      }>;
      revenueGrowth: Array<{
        month: string;
        revenue: number;
      }>;
    };
  };
} | {
  success: false;
  error: string;
}> {
  try {
    // Verify SuperAdmin access
    const adminVerification = await verifySuperAdminAccess();
    if (!adminVerification.isAuthorized) {
      return {
        success: false,
        error: "Unauthorized: SuperAdmin access required"
      };
    }

    // Get platform stats
    const [totalGyms, totalUsers, totalRevenue, activeSubscriptions] = await Promise.all([
      prisma.gym.count(),
      prisma.user.count(),
      // Mock revenue - replace with actual payment data when implemented
      Promise.resolve(125000),
      // Mock subscriptions - replace with actual subscription data
      Promise.resolve(45)
    ]);

    // Get recent gyms with member counts
    const recentGyms = await prisma.gym.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            userRoles: {
              where: { role: 'MEMBER' }
            }
          }
        }
      }
    });

    // Get recent users
    const recentUsers = await prisma.user.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        platformRoles: true,
        createdAt: true
      }
    });

    // Generate mock analytics data (replace with real data later)
    const userGrowth = Array.from({ length: 6 }, (_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - i));
      return {
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        users: Math.floor(Math.random() * 100) + 50 + (i * 20)
      };
    });

    const revenueGrowth = Array.from({ length: 6 }, (_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - (5 - i));
      return {
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        revenue: Math.floor(Math.random() * 10000) + 15000 + (i * 2000)
      };
    });

    return {
      success: true,
      data: {
        stats: {
          totalGyms,
          totalUsers,
          totalRevenue,
          activeSubscriptions
        },
        recentGyms: recentGyms.map(gym => ({
          id: gym.id,
          name: gym.name,
          status: gym.status,
          createdAt: gym.createdAt,
          memberCount: gym._count.userRoles
        })),
        recentUsers,
        platformAnalytics: {
          userGrowth,
          revenueGrowth
        }
      }
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error fetching SuperAdmin dashboard data:', error);
    return {
      success: false,
      error: 'Failed to fetch dashboard data'
    };
  }
}
