import { NotFoundError } from "@/lib/errors";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import { ServiceContext } from "@/types/service";

export async function getStaffById(
  ctx: ServiceContext,
  staffId: string
) {
  return withServiceErrorHandling(
    async () => {
      // First try to find by staff profile ID
      let staffProfile = await ctx.prisma.staffProfile.findUnique({
        where: { id: staffId },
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
              userRoles: {
                select: {
                  gymId: true,
                  role: true,
                  createdAt: true
                }
              }
            }
          },
          staffInvite: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              role: true,
              roleType: true,
              department: true,
              salary: true,
              status: true,
              inviteStatus: true,
              createdAt: true,
              updatedAt: true,
              expiresAt: true,
              employmentDetails: true,
              enhancedEmploymentDetails: true,
              token: true,
              message: true
            }
          }
        }
      });

      // If not found by profile ID, try to find by user ID
      if (!staffProfile) {
        staffProfile = await ctx.prisma.staffProfile.findUnique({
          where: { userId: staffId },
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
                userRoles: {
                  select: {
                    gymId: true,
                    role: true,
                    createdAt: true
                  }
                }
              }
            },
            staffInvite: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                role: true,
                roleType: true,
                department: true,
                salary: true,
                status: true,
                inviteStatus: true,
                createdAt: true,
                updatedAt: true,
                expiresAt: true,
                employmentDetails: true,
                enhancedEmploymentDetails: true,
                token: true,
                message: true
              }
            }
          }
        });
      }

      // If still not found, try to find by invitation ID (for pending staff)
      if (!staffProfile) {
        const staffInvite = await ctx.prisma.staffInvite.findUnique({
          where: { id: staffId },
          include: {
            createdStaffProfile: {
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
                    userRoles: {
                      select: {
                        gymId: true,
                        role: true,
                        createdAt: true
                      }
                    }
                  }
                }
              }
            }
          }
        });

        if (staffInvite?.createdStaffProfile) {
          staffProfile = {
            ...staffInvite.createdStaffProfile,
            staffInvite: {
              id: staffInvite.id,
              name: staffInvite.name,
              email: staffInvite.email,
              phone: staffInvite.phone,
              role: staffInvite.role,
              roleType: staffInvite.roleType,
              department: staffInvite.department,
              salary: staffInvite.salary,
              status: staffInvite.status,
              inviteStatus: staffInvite.inviteStatus,
              createdAt: staffInvite.createdAt,
              updatedAt: staffInvite.updatedAt,
              expiresAt: staffInvite.expiresAt,
              employmentDetails: staffInvite.employmentDetails,
              enhancedEmploymentDetails: staffInvite.enhancedEmploymentDetails,
              token: staffInvite.token,
              message: staffInvite.message
            }
          };
        }
      }

      // If still not found, try to find by user ID in userRoles (for admin users or staff without profiles)
      if (!staffProfile) {
        const userWithRole = await ctx.prisma.user.findUnique({
          where: { id: staffId },
          include: {
            userRoles: {
              select: {
                gymId: true,
                role: true,
                createdAt: true
              }
            }
          }
        });

        // Check if this user has a staff-like role (ADMIN, STAFF, etc.)
        if (userWithRole && userWithRole.userRoles.length > 0) {
          const staffRole = userWithRole.userRoles.find(role =>
            ['ADMIN', 'STAFF', 'TRAINER', 'MANAGER', 'RECEPTIONIST'].includes(role.role)
          );

          if (staffRole) {
            // Create a virtual staff profile for users with staff roles but no dedicated profile
            const virtualStaffProfile = {
              id: userWithRole.id, // Use user ID as profile ID
              userId: userWithRole.id,
              employeeId: null,
              roleType: staffRole.role,
              department: "Administration", // Default for admin users
              status: "ACTIVE" as const,
              startDate: staffRole.createdAt,
              endDate: null,
              activatedAt: staffRole.createdAt,
              employmentDetails: null,
              createdAt: staffRole.createdAt,
              updatedAt: userWithRole.updatedAt,
              user: {
                id: userWithRole.id,
                clerkId: userWithRole.clerkId,
                name: userWithRole.name,
                email: userWithRole.email,
                phone: userWithRole.phone,
                imageUrl: userWithRole.imageUrl,
                createdAt: userWithRole.createdAt,
                updatedAt: userWithRole.updatedAt,
                userRoles: userWithRole.userRoles
              },
              staffInvite: null
            };

            staffProfile = virtualStaffProfile as any;
          }
        }
      }

      if (!staffProfile) {
        throw new NotFoundError("Staff member", {
          context: { staffId }
        });
      }

      // Determine if this is an active or pending staff member
      const isActive = !!staffProfile.user;
      const isPending = !staffProfile.user && !!staffProfile.staffInvite;

      // Get employment details from the appropriate source
      const employmentDetails = (
        staffProfile.employmentDetails ||
        staffProfile.staffInvite?.employmentDetails ||
        staffProfile.staffInvite?.enhancedEmploymentDetails
      ) as any;

      // Format working hours
      const formatWorkingHours = (details: any) => {
        if (!details?.workingHours) return isActive ? "Mon-Fri 9:00-17:00" : "TBD";
        const { workDays, startTime, endTime, regularHoursPerWeek, regularHoursPerDay } = details.workingHours;
        const days = workDays?.join(', ') || 'Mon-Fri';
        const hours = startTime && endTime ? `${startTime}-${endTime}` : '9:00-17:00';
        const daily = regularHoursPerDay ? ` (${regularHoursPerDay}h/day)` : '';
        const weekly = regularHoursPerWeek ? ` (${regularHoursPerWeek}h/week)` : '';
        return `${days} ${hours}${daily || weekly}`;
      };

      // Format shift pattern
      const formatShiftPattern = (details: any) => {
        if (!details?.shiftPattern) return null;
        const { type, shifts } = details.shiftPattern;
        return {
          type,
          shifts: shifts || []
        };
      };

      // Get user role information
      const userRole = staffProfile.user?.userRoles?.[0];

      // Build comprehensive staff profile response
      const staffData = {
        id: staffProfile.id,
        userId: staffProfile.user?.id || null,
        clerkId: staffProfile.user?.clerkId || null,
        employeeId: staffProfile.employeeId,

        // Personal Information
        name: staffProfile.user?.name || staffProfile.staffInvite?.name || "Unknown",
        email: staffProfile.user?.email || staffProfile.staffInvite?.email || "Unknown",
        phone: staffProfile.user?.phone || staffProfile.staffInvite?.phone || null,
        imageUrl: staffProfile.user?.imageUrl || null,

        // Employment Information
        roleType: staffProfile.roleType || staffProfile.staffInvite?.roleType || userRole?.role || "STAFF",
        department: staffProfile.department || staffProfile.staffInvite?.department || "General",
        status: staffProfile.status?.toLowerCase() || (isPending ? "pending" : "active"),
        startDate: staffProfile.startDate || userRole?.createdAt || staffProfile.createdAt,
        endDate: staffProfile.endDate,
        activatedAt: staffProfile.activatedAt,

        // Salary and Benefits
        salary: employmentDetails?.baseSalary || staffProfile.staffInvite?.salary || null,
        salaryType: employmentDetails?.salaryType || "monthly",
        currency: employmentDetails?.currency || "USD",

        // Working Hours and Schedule
        workingHours: formatWorkingHours(employmentDetails),
        workingHoursDetails: employmentDetails?.workingHours || null,
        shiftPattern: formatShiftPattern(employmentDetails),

        // Contract Details
        contractType: employmentDetails?.contractType || "Full-time",
        probationPeriod: employmentDetails?.probationPeriod || null,
        noticePeriod: employmentDetails?.noticePeriod || null,

        // Leave Entitlements
        annualLeaveEntitlement: employmentDetails?.annualLeaveEntitlement || null,
        sickLeaveEntitlement: employmentDetails?.sickLeaveEntitlement || null,
        benefits: employmentDetails?.benefits || [],

        // System Information
        gymId: userRole?.gymId || null,
        createdAt: staffProfile.createdAt,
        updatedAt: staffProfile.updatedAt,

        // Invitation Information (for pending staff)
        invitationId: staffProfile.staffInvite?.id || null,
        invitationStatus: staffProfile.staffInvite?.status || null,
        inviteStatus: staffProfile.staffInvite?.inviteStatus || null,
        invitationToken: staffProfile.staffInvite?.token || null,
        invitationMessage: staffProfile.staffInvite?.message || null,
        invitationExpiresAt: staffProfile.staffInvite?.expiresAt || null,

        // Full employment details for advanced use cases
        fullEmploymentDetails: employmentDetails,

        // Status flags
        isActive,
        isPending,
        isExpired: staffProfile.staffInvite?.expiresAt ?
          new Date(staffProfile.staffInvite.expiresAt) < new Date() : false
      };

      return {
        success: true,
        data: staffData
      };
    },
    {
      operationName: "getStaffById",
      userId: ctx.user.id,
    }
  );
}
