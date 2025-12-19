// src/server/services/superAdmin/users/userManagement.ts

import { prisma } from "@/db";
import {  Prisma, Role  } from "@/lib/prisma/generated/client";

export interface GetAllUsersOptions {
  page?: number;
  limit?: number;
  search?: string;
  role?: Role;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface UserWithStats {
  id: string;
  clerkId: string;
  name: string | null;
  email: string;
  phone: string | null;
  platformRoles: Role;
  createdAt: Date;
  updatedAt: Date;
  adminProfile?: {
    id: string;
    createdGyms: Array<{
      id: string;
      name: string;
      status: string;
    }>;
  } | null;
  memberProfile?: {
    id: string;
    gymSubscriptions: Array<{
      plan: {
        gym: {
          id: string;
          name: string;
        };
      };
    }>;
  } | null;
  staffProfile?: {
    id: string;
    roleAssignments: Array<{
      roleDefinition: {
        gym: {
          id: string;
          name: string;
        };
      };
    }>;
  } | null;
  userRoles: Array<{
    role: string;
    gym: {
      id: string;
      name: string;
    };
  }>;
  _count: {
    userRoles: number;
    notifications: number;
    payments: number;
  };
}

/**
 * Get all users with comprehensive data
 */
export async function getAllUsers(options: GetAllUsersOptions = {}) {
  const {
    page = 1,
    limit = 10,
    search = '',
    role,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = options;

  const skip = (page - 1) * limit;

  // Build where clause
  const where: Prisma.UserWhereInput = {
    ...(search && {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } }
      ]
    }),
    ...(role && { platformRoles: role })
  };

  // Build orderBy clause
  const orderBy: Prisma.UserOrderByWithRelationInput = {};
  if (sortBy === 'name') {
    orderBy.name = sortOrder;
  } else if (sortBy === 'email') {
    orderBy.email = sortOrder;
  } else if (sortBy === 'createdAt') {
    orderBy.createdAt = sortOrder;
  } else if (sortBy === 'platformRoles') {
    orderBy.platformRoles = sortOrder;
  }

  try {
    const [users, totalCount] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          adminProfile: {
            include: {
              createdGyms: {
                select: {
                  id: true,
                  name: true,
                  status: true
                }
              }
            }
          },
          memberProfile: {
            include: {
              gymSubscriptions: {
                include: {
                  plan: {
                    include: {
                      gym: {
                        select: {
                          id: true,
                          name: true
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          staffProfile: {
            include: {
              roleAssignments: {
                include: {
                  roleDefinition: {
                    include: {
                      gym: {
                        select: {
                          id: true,
                          name: true
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          userRoles: {
            include: {
              gym: {
                select: {
                  id: true,
                  name: true
                }
              }
            }
          },
          _count: {
            select: {
              userRoles: true,
              notifications: true,
              payments: true
            }
          }
        }
      }),
      prisma.user.count({ where })
    ]);

    return {
      users: users as UserWithStats[],
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasNext: page < Math.ceil(totalCount / limit),
        hasPrev: page > 1
      }
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching users:", error);
    throw new Error("Failed to fetch users");
  }
}

/**
 * Update user platform role
 */
export async function updateUserRole(userId: string, newRole: Role, adminId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        adminProfile: true,
        memberProfile: true,
        staffProfile: true
      }
    });

    if (!user) {
      throw new Error("User not found");
    }

    // Update the user's platform role
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        platformRoles: newRole,
        updatedAt: new Date()
      }
    });

    // Log the action
    return {
      success: true,
      user: updatedUser,
      message: `User role updated to ${newRole}`
    };
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error updating user role:", error);
    throw new Error("Failed to update user role");
  }
}

/**
 * Get user details with comprehensive stats
 */
export async function getUserDetails(userId: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        adminProfile: {
          include: {
            createdGyms: {
              include: {
                _count: {
                  select: {
                    userRoles: true
                  }
                }
              }
            },
            managedGyms: {
              select: {
                id: true,
                name: true,
                status: true
              }
            },
            platformSubscription: {
              include: {
                plan: true,
                payments: {
                  take: 5,
                  orderBy: {
                    createdAt: 'desc'
                  }
                }
              }
            }
          }
        },
        memberProfile: {
          include: {
            gymSubscriptions: {
              include: {
                plan: {
                  include: {
                    gym: true
                  }
                },
                payments: {
                  take: 5,
                  orderBy: {
                    createdAt: 'desc'
                  }
                }
              }
            },
            // routines: { // Disabled - model doesn't exist
            //   take: 5
            // },
            measurements: {
              take: 10,
              orderBy: {
                recordedAt: 'desc'
              }
            }
          }
        },
        staffProfile: {
          include: {
            roleAssignments: {
              include: {
                roleDefinition: {
                  include: {
                    gym: true
                  }
                }
              }
            },
            // classes: { // Disabled - model doesn't exist
            //   take: 10,
            //   orderBy: {
            //     startTime: 'desc'
            //   }
            // }
          }
        },
        userRoles: {
          include: {
            gym: true
          }
        },
        notifications: {
          take: 10,
          orderBy: {
            createdAt: 'desc'
          }
        },
        payments: {
          take: 10,
          orderBy: {
            createdAt: 'desc'
          },
          include: {
            gym: {
              select: {
                name: true
              }
            }
          }
        }
      }
    });

    if (!user) {
      throw new Error("User not found");
    }

    return user;
  } catch (error) {
    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Error fetching user details:", error);
    throw new Error("Failed to fetch user details");
  }
}
