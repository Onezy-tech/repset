import { GymRole, InviteStatus } from "@/lib/prisma/generated/client";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { ServiceContext } from "@/types/service";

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

      // Get gym data to identify the creator/owner
      const gym = await ctx.prisma.gym.findUnique({
        where: { id: gymId },
        select: {
          creatorId: true,
          creator: {
            select: {
              userId: true
            }
          }
        }
      });

      const gymCreatorUserId = gym?.creator?.userId;

      // Get all user roles for this gym first, excluding the gym creator
      const userRoles = await ctx.prisma.userRole.findMany({
        where: {
          gymId: gymId,
          role: { in: roles && roles.length > 0 ? roles : [GymRole.ADMIN, GymRole.STAFF] },
          // Exclude the gym creator from staff list
          ...(gymCreatorUserId && { userId: { not: gymCreatorUserId } })
        },
        include: {
          user: {
            select: {
              id: true,
              clerkId: true,
              name: true,
              email: true,
              phone: true,
              imageUrl: true,
              createdAt: true,
              updatedAt: true,
              staffProfile: {
                select: {
                  id: true,
                  employeeId: true,
                  status: true,
                  roleType: true,
                  department: true,
                  startDate: true,
                  endDate: true,
                  employmentDetails: true,
                  activatedAt: true,
                  biometricId: true,
                  createdAt: true,
                  updatedAt: true
                }
              }
            }
          }
        }
      }).catch((error) => {
        console.error('Error fetching user roles:', error);
        // Return empty array instead of throwing error when no staff data exists
        return [];
      });

      // Get pending staff invitations
      const staffInvites = await ctx.prisma.staffInvite.findMany({
        where: {
          gymId: gymId,
          inviteStatus: { in: [InviteStatus.PENDING] },
          status: { in: ["PENDING", "SENT"] }
        },
        include: {
          createdStaffProfile: {
            select: {
              id: true,
              employeeId: true,
              status: true,
              roleType: true,
              department: true,
              startDate: true,
              endDate: true,
              employmentDetails: true,
              activatedAt: true,
              biometricId: true,
              createdAt: true,
              updatedAt: true
            }
          }
        }
      }).catch((error) => {
        console.error('Error fetching staff invites:', error);
        // Return empty array if staff invites fail to load
        return [];
      });

      // Helper function to format working hours
      const formatWorkingHours = (details: any) => {
        if (!details?.workingHours) return "Mon-Fri 9:00-17:00";
        const { workDays, startTime, endTime, regularHoursPerWeek } = details.workingHours;
        const days = workDays?.join(', ') || 'Mon-Fri';
        const hours = startTime && endTime ? `${startTime}-${endTime}` : '9:00-17:00';
        const weekly = regularHoursPerWeek ? ` (${regularHoursPerWeek}h/week)` : '';
        return `${days} ${hours}${weekly}`;
      };

      // Transform active staff data - handle empty results gracefully
      const activeStaff = (userRoles || []).map((userRole) => {
        const staffProfile = userRole.user?.staffProfile;
        const employmentDetails = staffProfile?.employmentDetails as any;

        return {
          id: userRole.user?.id || userRole.id,
          staffProfileId: staffProfile?.id || null,
          user: {
            id: userRole.user?.id || userRole.id,
            name: userRole.user?.name || 'Unknown',
            email: userRole.user?.email || '',
            phone: userRole.user?.phone || null,
            imageUrl: userRole.user?.imageUrl || null,
            createdAt: userRole.user?.createdAt || new Date(),
            updatedAt: userRole.user?.updatedAt || new Date(),
            staffProfile: {
              biometricId: staffProfile?.biometricId || null,
            },
          },
          gymId: gymId,
          role: userRole.role,
          roleDefinition: staffProfile?.roleType || userRole.role,
          department: staffProfile?.department || "General",
          employeeId: staffProfile?.employeeId || null,
          startDate: staffProfile?.startDate || userRole.createdAt,
          endDate: staffProfile?.endDate || null,
          salary: employmentDetails?.baseSalary || null,
          status: staffProfile?.status?.toLowerCase() || "active",
          avatar: userRole.user?.imageUrl || null,
          certifications: [],
          workingHours: formatWorkingHours(employmentDetails),
          contractType: employmentDetails?.contractType || "Full-time",
          lastActive: new Date(),
          createdAt: staffProfile?.createdAt || userRole.createdAt,
          updatedAt: userRole.user?.updatedAt || new Date(),
          activatedAt: staffProfile?.activatedAt || null,
          employmentDetails: employmentDetails || null,
          invitationStatus: null,
          invitationId: null
        };
      });

      // Transform pending staff data - handle empty results gracefully
      const pendingStaff = (staffInvites || []).map((invite) => {
        const staffProfile = invite.createdStaffProfile;
        const employmentDetails = (invite.employmentDetails || invite.enhancedEmploymentDetails) as any;

        return {
          id: invite.id,
          staffProfileId: staffProfile?.id || null,
          user: {
            id: invite.id,
            name: invite.name || 'Unknown',
            email: invite.email || '',
            phone: invite.phone || null,
            imageUrl: null,
            createdAt: invite.createdAt,
            updatedAt: invite.updatedAt,
            staffProfile: {
              biometricId: staffProfile?.biometricId || null,
            },
          },
          gymId: gymId,
          role: invite.role,
          roleDefinition: invite.roleType || invite.role,
          department: invite.department || staffProfile?.department || "General",
          employeeId: staffProfile?.employeeId || null,
          startDate: staffProfile?.startDate || invite.createdAt,
          endDate: staffProfile?.endDate || null,
          salary: employmentDetails?.baseSalary || invite.salary || null,
          status: "pending",
          avatar: null,
          certifications: [],
          workingHours: formatWorkingHours(employmentDetails),
          contractType: employmentDetails?.contractType || "Full-time",
          lastActive: null,
          createdAt: invite.createdAt,
          updatedAt: invite.updatedAt,
          activatedAt: null,
          employmentDetails: employmentDetails || null,
          invitationStatus: invite.status,
          invitationId: invite.id,
          inviteStatus: invite.inviteStatus,
          expiresAt: invite.expiresAt
        };
      });

      // Combine active and pending staff
      let allStaff = [...activeStaff, ...pendingStaff];

      // Apply search filter
      if (search) {
        const searchLower = search.toLowerCase();
        allStaff = allStaff.filter(
          (staff) =>
            staff.user.name?.toLowerCase().includes(searchLower) ||
            staff.user.email.toLowerCase().includes(searchLower) ||
            staff.roleDefinition.toLowerCase().includes(searchLower) ||
            staff.department.toLowerCase().includes(searchLower) ||
            staff.employeeId?.toLowerCase().includes(searchLower)
        );
      }

      // Apply status filter
      if (status && status.length > 0) {
        allStaff = allStaff.filter((staff) => status.includes(staff.status));
      }

      // Sort staff
      allStaff.sort((a, b) => {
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

      // Apply pagination
      const paginatedStaff = allStaff.slice(offset, offset + limit);

      return {
        staff: paginatedStaff,
        pagination: {
          total: allStaff.length,
          limit,
          offset,
          hasMore: offset + limit < allStaff.length,
        },
      };
    },
    {
      operationName: "getStaff",
      userId: ctx.user.id,
    }
  );
}
