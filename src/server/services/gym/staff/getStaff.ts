import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { ServiceContext } from "@/types/service";
import { GymRole } from "@prisma/client";

export interface GetStaffOptions {
  search?: string;
  status?: string[];
  roles?: GymRole[];
  sortBy?: "name" | "role" | "startDate" | "salary";
  sortOrder?: "asc" | "desc";
  limit?: number;
  offset?: number;
}

export async function getStaff(
  ctx: ServiceContext,
  gymId: string,
  options: GetStaffOptions = {}
) {
  return withServiceErrorHandling(
    async () => {
      const {
        search,
        status,
        roles,
        sortBy = "name",
        sortOrder = "asc",
        limit = 50,
        offset = 0,
      } = options;

      // Build where clause for UserRole (staff assignments)
      const whereClause: any = {
        gymId: gymId,
        role: {
          in: [GymRole.ADMIN, GymRole.STAFF], // Only get admin and staff roles, not members
        },
      };

      // Add role filter
      if (roles && roles.length > 0) {
        whereClause.role = {
          in: roles,
        };
      }

      // Get user roles (staff assignments) with user and enhanced staff profile data
      let userRoles = await ctx.prisma.userRole.findMany({
        where: whereClause,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              imageUrl: true,
              createdAt: true,
              updatedAt: true,
              staffProfile: {
                include: {
                  roleAssignments: {
                    include: {
                      roleDefinition: true,
                    },
                    where: {
                      roleDefinition: {
                        gymId: gymId,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        skip: offset,
        take: limit,
      });

      // Also fetch enhanced staff profiles to get employment details
      const staffProfileIds = userRoles
        .map(ur => ur.user.staffProfile?.id)
        .filter((id): id is string => Boolean(id));

      const enhancedStaffProfiles = staffProfileIds.length > 0 ? await ctx.prisma.staffProfile.findMany({
        where: {
          id: { in: staffProfileIds }
        },
        select: {
          id: true,
          userId: true,
          employeeId: true,
          status: true,
          roleType: true,
          department: true,
          employmentDetails: true,
          startDate: true,
          endDate: true
        }
      }) : [];

      // Add search filter (client-side for now, could be moved to database)
      if (search) {
        userRoles = userRoles.filter(
          (userRole) =>
            userRole.user.name?.toLowerCase().includes(search.toLowerCase()) ||
            userRole.user.email.toLowerCase().includes(search.toLowerCase()) ||
            userRole.user.staffProfile?.roleAssignments.some((assignment) =>
              assignment.roleDefinition.name
                .toLowerCase()
                .includes(search.toLowerCase())
            )
        );
      }

      // Get staff invites for pending status
      const staffInvites = await ctx.prisma.staffInvite.findMany({
        where: {
          gymId: gymId,
          inviteStatus: "PENDING",
        },
      });

      // Transform data to match the expected format with enhanced staff profile data
      const staffMembers = userRoles.map((userRole) => {
        const staffProfile = userRole.user.staffProfile;
        const roleAssignment = staffProfile?.roleAssignments[0]; // Get primary role assignment
        const roleDefinition = roleAssignment?.roleDefinition;
        
        // Find the corresponding enhanced staff profile
        const enhancedProfile = enhancedStaffProfiles.find(esp => esp.userId === userRole.user.id);
        
        // Get employment details from enhanced profile
        const employmentDetails = enhancedProfile?.employmentDetails as any;

        // Determine status from enhanced profile or default to active
        const status = enhancedProfile?.status?.toLowerCase() || "active";

        // Log staff profile information for debugging
        console.log(`[Staff Service] Staff member ${userRole.user.email}: staffProfileId=${staffProfile?.id}, enhancedProfileId=${enhancedProfile?.id}, userId=${userRole.user.id}`);

        return {
          id: userRole.user.id,
          staffProfileId: enhancedProfile?.id || staffProfile?.id, // Prefer enhanced profile ID
          user: {
            id: userRole.user.id,
            name: userRole.user.name,
            email: userRole.user.email,
            imageUrl: userRole.user.imageUrl,
            createdAt: userRole.user.createdAt,
            updatedAt: userRole.user.updatedAt,
          },
          gymId: gymId,
          role: userRole.role,
          roleDefinition: enhancedProfile?.roleType || roleDefinition?.name || userRole.role,
          department: enhancedProfile?.department || roleDefinition?.description || "General",
          startDate: enhancedProfile?.startDate || roleAssignment?.assignedAt || userRole.createdAt,
          salary: employmentDetails?.baseSalary || null, // Get salary from employment details
          status: status,
          avatar: userRole.user.imageUrl,
          certifications: [], // TODO: Add certifications if needed
          workingHours: employmentDetails?.workingHours ? 
            `${employmentDetails.workingHours.workDays?.join(', ') || 'Mon-Fri'} ${employmentDetails.workingHours.startTime || '9:00'}-${employmentDetails.workingHours.endTime || '17:00'}` : 
            "Mon-Fri 9:00-17:00",
          lastActive: new Date(), // TODO: Track last active time
          createdAt: userRole.createdAt,
          updatedAt: userRole.user.updatedAt,
          // Include employment details for salary sync
          employmentDetails: employmentDetails
        };
      });

      // Add pending staff invites
      const pendingStaff = staffInvites.map((invite) => ({
        id: invite.id,
        staffProfileId: invite.createdStaffProfileId || undefined, // Use created staff profile ID if available
        user: {
          id: invite.id,
          name: invite.name,
          email: invite.email,
          imageUrl: null,
          createdAt: invite.createdAt,
          updatedAt: invite.updatedAt,
        },
        gymId: gymId,
        role: invite.role,
        roleDefinition: invite.role,
        department: "General",
        startDate: invite.startDate || invite.createdAt,
        salary: invite.salary,
        status: "pending",
        avatar: null,
        certifications: [],
        workingHours: "TBD",
        lastActive: null,
        createdAt: invite.createdAt,
        updatedAt: invite.updatedAt,
      }));

      // Combine active staff and pending invites
      const allStaff = [...staffMembers, ...pendingStaff];

      // Apply status filter
      const filteredStaff =
        status && status.length > 0
          ? allStaff.filter((staff) => status.includes(staff.status))
          : allStaff;

      // Sort staff
      filteredStaff.sort((a, b) => {
        let aValue: any, bValue: any;

        switch (sortBy) {
          case "name":
            aValue = a.user.name || "";
            bValue = b.user.name || "";
            break;
          case "role":
            aValue = a.roleDefinition || a.role;
            bValue = b.roleDefinition || b.role;
            break;
          case "startDate":
            aValue = new Date(a.startDate);
            bValue = new Date(b.startDate);
            break;
          case "salary":
            aValue = a.salary || 0;
            bValue = b.salary || 0;
            break;
          default:
            aValue = a.user.name || "";
            bValue = b.user.name || "";
        }

        if (sortOrder === "desc") {
          return aValue < bValue ? 1 : -1;
        }
        return aValue > bValue ? 1 : -1;
      });

      // Get total count for pagination
      const totalCount = await ctx.prisma.userRole.count({
        where: {
          gymId: gymId,
          role: {
            in: [GymRole.ADMIN, GymRole.STAFF],
          },
        },
      });

      return {
        staff: filteredStaff,
        pagination: {
          total: totalCount + staffInvites.length,
          limit,
          offset,
          hasMore: offset + limit < totalCount + staffInvites.length,
        },
      };
    },
    {
      operationName: "getStaff",
      userId: ctx.user.id,
    }
  );
}
