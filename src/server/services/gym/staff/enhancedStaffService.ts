/**
 * Enhanced Staff Profile Service
 * Handles comprehensive staff management with employment details validation
 */

import { withServiceErrorHandling } from "@/server/utils/errorHandling";
import {
    EmploymentDetails,
    EnhancedStaffProfile,
    StaffFilters,
    StaffInvitationData,
    StaffProfileUpdateData,
    StaffSortOptions,
    StaffSummary
} from "@/types/enhanced-staff";
import { ServiceContext } from "@/types/service";
import {
    StaffErrorCode,
    StaffManagementError,
    ValidationError,
    ValidationErrorCode
} from "@/types/staff-errors";
import {
    ContractType,
    DeductionType,
    SalaryType,
    ShiftType,
    StaffRoleType,
    StaffStatus
} from "@/types/staff-roles";
import {  InviteStatus  } from "@/lib/prisma/generated/client";

/**
 * Create enhanced staff profile with comprehensive employment details
 */
export async function createEnhancedStaffProfile(
    ctx: ServiceContext,
    data: StaffInvitationData
): Promise<EnhancedStaffProfile> {
    return withServiceErrorHandling(
        async () => {
            // Validate employment details
            validateEmploymentDetails(data.employmentDetails);

            // Check for duplicate employee ID if provided
            if (data.employmentDetails.contractType !== ContractType.INTERN) {
                const existingStaff = await ctx.prisma.staffProfile.findFirst({
                    where: {
                        employeeId: generateEmployeeId(data.gymId, data.roleType),
                        NOT: { status: 'TERMINATED' }
                    }
                });

                if (existingStaff) {
                    throw new StaffManagementError(
                        "Employee ID already exists",
                        StaffErrorCode.DUPLICATE_EMPLOYEE_ID,
                        { employeeId: existingStaff.employeeId }
                    );
                }
            }

            // Create user first (if not exists)
            let user = await ctx.prisma.user.findUnique({
                where: { email: data.email }
            });

            if (!user) {
                user = await ctx.prisma.user.create({
                    data: {
                        clerkId: `temp_${Date.now()}_${Math.random()}`, // Temporary clerk ID
                        email: data.email,
                        name: data.name,
                        platformRoles: 'USER'
                    }
                });
            }

            // Generate employee ID
            const employeeId = generateEmployeeId(data.gymId, data.roleType);

            // Create enhanced staff profile
            const staffProfile = await ctx.prisma.staffProfile.create({
                data: {
                    userId: user.id,
                    employeeId,
                    status: StaffStatus.PENDING,
                    roleType: data.roleType,
                    department: data.department,
                    employmentDetails: data.employmentDetails as any,
                    startDate: new Date()
                }
            });

            // Create user role assignment
            await ctx.prisma.userRole.create({
                data: {
                    userId: user.id,
                    gymId: data.gymId,
                    role: 'STAFF'
                }
            });

            return mapToEnhancedStaffProfile(staffProfile, user, data.gymId);
        },
        {
            operationName: "createEnhancedStaffProfile",
            userId: ctx.user.id
        }
    );
}

/**
 * Update staff profile with enhanced employment details
 */
export async function updateEnhancedStaffProfile(
    ctx: ServiceContext,
    staffId: string,
    data: StaffProfileUpdateData
): Promise<EnhancedStaffProfile> {
    return withServiceErrorHandling(
        async () => {
            // First try to find existing staff profile by StaffProfile ID
            let existingStaff = await ctx.prisma.staffProfile.findUnique({
                where: { id: staffId },
                include: { user: true }
            });

            // If not found by StaffProfile ID, try finding by User ID
            if (!existingStaff) {
                existingStaff = await ctx.prisma.staffProfile.findUnique({
                    where: { userId: staffId },
                    include: { user: true }
                });
            }

            // If still not found, check for pending staff invites and create profile
            if (!existingStaff) {
                // Check if there's a pending staff invite
                const staffInvite = await ctx.prisma.staffInvite.findUnique({
                    where: { id: staffId }
                }).catch(() => null);

                if (staffInvite && staffInvite.inviteStatus === InviteStatus.PENDING) {
                    // Create or get user for the invite
                    let user = await ctx.prisma.user.findUnique({
                        where: { email: staffInvite.email }
                    });

                    if (!user) {
                        user = await ctx.prisma.user.create({
                            data: {
                                clerkId: `temp_invite_${staffId}`,
                                email: staffInvite.email,
                                name: staffInvite.name,
                                platformRoles: 'USER'
                            }
                        });
                    }

                    // Create user role assignment if not exists
                    const existingRole = await ctx.prisma.userRole.findFirst({
                        where: {
                            userId: user.id,
                            gymId: staffInvite.gymId,
                            role: staffInvite.role
                        }
                    });

                    if (!existingRole) {
                        await ctx.prisma.userRole.create({
                            data: {
                                userId: user.id,
                                gymId: staffInvite.gymId,
                                role: staffInvite.role
                            }
                        });
                    }

                    // Create staff profile with default employment details
                    const defaultEmploymentDetails = {
                        contractType: ContractType.FULL_TIME,
                        salaryType: SalaryType.MONTHLY,
                        baseSalary: staffInvite.salary || 30000,
                        currency: 'INR',
                        workingHours: {
                            regularHoursPerWeek: 40,
                            regularHoursPerDay: 8,
                            workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
                            startTime: '09:00',
                            endTime: '17:00'
                        },
                        shiftPattern: {
                            type: ShiftType.FIXED,
                            shifts: []
                        },
                        overtimeRate: 1.5,
                        annualLeaveEntitlement: 21,
                        sickLeaveEntitlement: 10,
                        personalLeaveEntitlement: 5,
                        paidHolidays: [],
                        deductionPolicies: [],
                        benefits: [],
                        probationPeriod: 90,
                        noticePeriod: 30
                    };

                    // Merge with any provided employment details
                    const mergedEmploymentDetails = data.employmentDetails ?
                        { ...defaultEmploymentDetails, ...data.employmentDetails } :
                        defaultEmploymentDetails;

                    // Update user phone number if provided
                    if (data.phoneNumber !== undefined) {
                        await ctx.prisma.user.update({
                            where: { id: user.id },
                            data: { phone: data.phoneNumber }
                        });
                        // Refresh user object
                        user = await ctx.prisma.user.findUnique({
                            where: { id: user.id }
                        }) || user;
                    }

                    existingStaff = await ctx.prisma.staffProfile.create({
                        data: {
                            userId: user.id,
                            employeeId: data.employeeId || generateEmployeeId(staffInvite.gymId, staffInvite.role === 'ADMIN' ? StaffRoleType.GYM_MANAGER : StaffRoleType.FRONT_DESK_ASSOCIATE),
                            status: data.status || StaffStatus.PENDING,
                            roleType: data.roleType || (staffInvite.role === 'ADMIN' ? StaffRoleType.GYM_MANAGER : StaffRoleType.FRONT_DESK_ASSOCIATE),
                            department: data.department || 'General',
                            startDate: data.startDate || staffInvite.startDate || new Date(),
                            endDate: data.endDate,
                            employmentDetails: mergedEmploymentDetails as any
                        },
                        include: { user: true }
                    });

                } else {
                    throw new StaffManagementError(
                        "Staff member not found",
                        StaffErrorCode.STAFF_NOT_FOUND,
                        { staffId }
                    );
                }
            }

            // Validate status transition
            if (existingStaff && data.status && !isValidStatusTransition(existingStaff.status as StaffStatus, data.status)) {
                throw new StaffManagementError(
                    "Invalid status transition",
                    StaffErrorCode.INVALID_STATUS_TRANSITION,
                    {
                        currentStatus: existingStaff.status,
                        newStatus: data.status
                    }
                );
            }

            // Validate employment details if provided
            if (existingStaff && data.employmentDetails) {
                const currentDetails = existingStaff.employmentDetails as unknown as EmploymentDetails;
                const updatedDetails = { ...currentDetails, ...data.employmentDetails };

                // Validate the merged details using our partial validation function
                validatePartialEmploymentDetails(updatedDetails, currentDetails);
            }

            // Handle phone number update (update user.phone, not staffProfile.phoneNumber)
            if (existingStaff && data.phoneNumber !== undefined) {
                await ctx.prisma.user.update({
                    where: { id: existingStaff.userId },
                    data: { phone: data.phoneNumber }
                });
            }

            // Update staff profile
            const updatedStaff = existingStaff ? await ctx.prisma.staffProfile.update({
                where: { id: existingStaff.id },
                data: {
                    ...(data.employeeId && { employeeId: data.employeeId }),
                    ...(data.status && { status: data.status }),
                    ...(data.endDate && { endDate: data.endDate }),
                    ...(data.roleType && { roleType: data.roleType }),
                    ...(data.department && { department: data.department }),
                    ...(data.startDate && { startDate: data.startDate }),
                    ...(data.employmentDetails && {
                        employmentDetails: {
                            ...(existingStaff.employmentDetails as any),
                            ...data.employmentDetails
                        } as any
                    })
                },
                include: { user: true }
            }) : null;

            // Get the gym ID from the user's staff role (including ADMIN role)
            const staffRole = existingStaff ? await ctx.prisma.userRole.findFirst({
                where: {
                    userId: existingStaff.userId,
                    role: { in: ['STAFF', 'ADMIN'] }
                }
            }) : null;

            if (!updatedStaff || !staffRole) {
                throw new StaffManagementError(
                    "Staff role not found for user",
                    StaffErrorCode.STAFF_NOT_FOUND,
                    { staffId, userId: existingStaff?.userId }
                );
            }

            return mapToEnhancedStaffProfile(updatedStaff, updatedStaff.user, staffRole.gymId);
        },
        {
            operationName: "updateEnhancedStaffProfile",
            userId: ctx.user.id
        }
    );
}

/**
 * Get enhanced staff profiles with filtering and sorting
 */
export async function getEnhancedStaffProfiles(
    ctx: ServiceContext,
    gymId: string,
    filters: StaffFilters = {},
    sortOptions: StaffSortOptions = { field: 'name', direction: 'asc' },
    pagination: { limit: number; offset: number } = { limit: 50, offset: 0 }
): Promise<{ staff: EnhancedStaffProfile[]; total: number }> {
    return withServiceErrorHandling(
        async () => {
            // Get gym data to identify the creator/owner
            const gym = await ctx.prisma.gym.findUnique({
                where: { id: gymId },
                select: { creatorId: true }
            });

            const gymCreatorId = gym?.creatorId;

            // Build where clause
            const whereClause: any = {
                user: {
                    userRoles: {
                        some: {
                            gymId: gymId
                        }
                    },
                    // Exclude the gym creator from staff listings
                    ...(gymCreatorId && {
                        adminProfile: {
                            NOT: {
                                id: gymCreatorId
                            }
                        }
                    })
                }
            };

            if (filters.status?.length) {
                whereClause.status = { in: filters.status };
            }

            if (filters.roleType?.length) {
                whereClause.roleType = { in: filters.roleType };
            }

            if (filters.department?.length) {
                whereClause.department = { in: filters.department };
            }

            if (filters.search) {
                whereClause.OR = [
                    { user: { name: { contains: filters.search, mode: 'insensitive' } } },
                    { user: { email: { contains: filters.search, mode: 'insensitive' } } },
                    { employeeId: { contains: filters.search, mode: 'insensitive' } }
                ];
            }

            if (filters.dateRange?.startDate || filters.dateRange?.endDate) {
                whereClause.startDate = {};
                if (filters.dateRange.startDate) {
                    whereClause.startDate.gte = filters.dateRange.startDate;
                }
                if (filters.dateRange.endDate) {
                    whereClause.startDate.lte = filters.dateRange.endDate;
                }
            }

            // Build order by clause
            const orderBy: any = {};
            switch (sortOptions.field) {
                case 'name':
                    orderBy.user = { name: sortOptions.direction };
                    break;
                case 'employeeId':
                    orderBy.employeeId = sortOptions.direction;
                    break;
                case 'roleType':
                    orderBy.roleType = sortOptions.direction;
                    break;
                case 'status':
                    orderBy.status = sortOptions.direction;
                    break;
                case 'startDate':
                    orderBy.startDate = sortOptions.direction;
                    break;
                case 'department':
                    orderBy.department = sortOptions.direction;
                    break;
                default:
                    orderBy.user = { name: 'asc' };
            }

            // Get staff profiles
            const [staffProfiles, total] = await Promise.all([
                ctx.prisma.staffProfile.findMany({
                    where: whereClause,
                    include: { user: true },
                    orderBy,
                    skip: pagination.offset,
                    take: pagination.limit
                }),
                ctx.prisma.staffProfile.count({ where: whereClause })
            ]);

            const enhancedProfiles = staffProfiles.map(profile =>
                mapToEnhancedStaffProfile(profile, profile.user, gymId)
            );

            return { staff: enhancedProfiles, total };
        },
        {
            operationName: "getEnhancedStaffProfiles",
            userId: ctx.user.id
        }
    );
}

/**
 * Get single enhanced staff profile by ID
 */
export async function getEnhancedStaffProfile(
    ctx: ServiceContext,
    staffId: string
): Promise<EnhancedStaffProfile> {
    return withServiceErrorHandling(
        async () => {
            // First try to find by StaffProfile ID
            let staffProfile = await ctx.prisma.staffProfile.findUnique({
                where: { id: staffId },
                include: {
                    user: {
                        include: {
                            userRoles: {
                                where: { role: { in: ['STAFF', 'ADMIN'] } }
                            }
                        }
                    }
                }
            });

            // If not found by StaffProfile ID, try finding by User ID
            if (!staffProfile) {
                staffProfile = await ctx.prisma.staffProfile.findUnique({
                    where: { userId: staffId },
                    include: {
                        user: {
                            include: {
                                userRoles: {
                                    where: { role: { in: ['STAFF', 'ADMIN'] } }
                                }
                            }
                        }
                    }
                });
            }

            if (!staffProfile) {
                // Check if user exists and has staff/admin role, then create profile if missing
                const user = await ctx.prisma.user.findUnique({
                    where: { id: staffId },
                    include: {
                        userRoles: {
                            where: { role: { in: ['STAFF', 'ADMIN'] } }
                        }
                    }
                });

                // If user doesn't exist, check if there's a pending staff invite
                if (!user) {
                    // Try to find a staff invite that matches this ID or related email
                    const staffInvite = await ctx.prisma.staffInvite.findUnique({
                        where: { id: staffId }
                    }).catch(() => {
                        // If not found by ID, return null
                        return null;
                    });

                    if (staffInvite) {
                        // Create a mock user object for the invite
                        const mockUser = {
                            id: staffId,
                            name: staffInvite.name || 'Pending User',
                            email: staffInvite.email,
                            imageUrl: null,
                            clerkId: `temp_invite_${staffId}`
                        };

                        // Return a mock staff profile for pending invites
                        return {
                            id: staffId,
                            userId: staffId,
                            gymId: staffInvite.gymId,
                            employeeId: `INVITE-${staffInvite.id.slice(-8)}`,
                            startDate: staffInvite.createdAt,
                            endDate: undefined,
                            status: 'PENDING' as any,
                            roleType: staffInvite.role === 'ADMIN' ? 'GYM_MANAGER' : 'STAFF',
                            department: 'Pending',
                            phoneNumber: staffInvite.phone || null,
                            employmentDetails: {
                                contractType: 'FULL_TIME',
                                salaryType: 'MONTHLY',
                                baseSalary: 0,
                                currency: 'INR',
                                workingHours: {
                                    regularHoursPerWeek: 40,
                                    regularHoursPerDay: 8,
                                    workDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
                                    startTime: '09:00',
                                    endTime: '17:00'
                                },
                                shiftPattern: {
                                    type: 'DAY_SHIFT',
                                    shifts: []
                                },
                                overtimeRate: 1.5,
                                annualLeaveEntitlement: 21,
                                sickLeaveEntitlement: 10,
                                paidHolidays: [],
                                deductionPolicies: [],
                                benefits: [],
                                probationPeriod: 90,
                                noticePeriod: 30
                            },
                            user: mockUser,
                            createdAt: staffInvite.createdAt,
                            updatedAt: staffInvite.updatedAt
                        } as EnhancedStaffProfile;
                    }
                }

                if (user && user.userRoles.length > 0) {
                    // Get the gym ID from the user's role
                    const userRole = user.userRoles[0];
                    if (!userRole) {
                        throw new StaffManagementError(
                            "No user role found despite length check",
                            StaffErrorCode.STAFF_NOT_FOUND,
                            { staffId, userId: user.id }
                        );
                    }
                    const gymId = userRole.gymId;

                    // Determine role type and status based on user role
                    let roleType = 'STAFF' as any;
                    let status = 'ACTIVE' as any;

                    if (userRole.role === 'ADMIN') {
                        roleType = 'GYM_MANAGER';
                        status = 'ACTIVE';
                    } else {
                        // For staff members, check if they're pending (invited but not onboarded)
                        const staffInvite = await ctx.prisma.staffInvite.findFirst({
                            where: {
                                email: user.email,
                                inviteStatus: InviteStatus.PENDING
                            }
                        });

                        if (staffInvite) {
                            status = 'PENDING';
                        } else {
                            status = 'ACTIVE';
                        }
                    }

                    // Generate employee ID with role prefix
                    const rolePrefix = roleType === 'GYM_MANAGER' ? 'MGR' : 'EMP';
                    const employeeId = `${rolePrefix}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;

                    // Create a basic staff profile for this user
                    staffProfile = await ctx.prisma.staffProfile.create({
                        data: {
                            userId: user.id,
                            status,
                            startDate: new Date(),
                            employeeId,
                            roleType,
                            department: userRole.role === 'ADMIN' ? 'Management' : 'General',
                            employmentDetails: {
                                contractType: 'FULL_TIME',
                                salaryType: 'MONTHLY',
                                baseSalary: 0,
                                currency: 'INR',
                                workingHours: {
                                    regularHoursPerWeek: 40,
                                    regularHoursPerDay: 8,
                                    workDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
                                    startTime: '09:00',
                                    endTime: '17:00'
                                },
                                shiftPattern: {
                                    type: 'DAY_SHIFT',
                                    shifts: []
                                },
                                overtimeRate: 1.5,
                                annualLeaveEntitlement: userRole.role === 'ADMIN' ? 25 : 21,
                                sickLeaveEntitlement: 10,
                                paidHolidays: [],
                                deductionPolicies: [],
                                benefits: [],
                                probationPeriod: userRole.role === 'ADMIN' ? 0 : 90,
                                noticePeriod: userRole.role === 'ADMIN' ? 60 : 30
                            }
                        },
                        include: {
                            user: {
                                include: {
                                    userRoles: {
                                        where: { role: { in: ['STAFF', 'ADMIN'] } }
                                    }
                                }
                            }
                        }
                    });

                } else {
                    const errorMessage = user
                        ? `User found but has no staff/admin roles. User roles: ${user.userRoles?.map(r => `${r.role}@${r.gymId}`).join(', ') || 'none'}`
                        : `User not found with ID: ${staffId}`;

                    process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(`[Enhanced Staff Service] Staff profile lookup failed: ${errorMessage}`);

                    throw new StaffManagementError(
                        `Staff profile not found: ${errorMessage}`,
                        StaffErrorCode.STAFF_NOT_FOUND,
                        {
                            staffId,
                            userExists: !!user,
                            userRoles: user?.userRoles?.map(r => r.role) || [],
                            errorDetails: errorMessage
                        }
                    );
                }
            }

            // Get the gym ID from the user's staff role (including ADMIN role)
            const staffRole = staffProfile.user.userRoles.find(role =>
                role.role === 'STAFF' || role.role === 'ADMIN'
            );
            if (!staffRole) {
                throw new StaffManagementError(
                    "Staff role not found for user",
                    StaffErrorCode.STAFF_NOT_FOUND,
                    { staffId, userId: staffProfile.userId }
                );
            }

            return mapToEnhancedStaffProfile(staffProfile, staffProfile.user, staffRole.gymId);
        },
        {
            operationName: "getEnhancedStaffProfile",
            userId: ctx.user.id
        }
    );
}

/**
 * Get staff summary statistics
 */
export async function getStaffSummary(
    ctx: ServiceContext,
    gymId: string
): Promise<StaffSummary> {
    return withServiceErrorHandling(
        async () => {
            // Get gym data to identify the creator/owner
            const gym = await ctx.prisma.gym.findUnique({
                where: { id: gymId },
                select: { creatorId: true }
            });

            const gymCreatorId = gym?.creatorId;

            // Get staff profiles for this specific gym, excluding the gym creator
            const staffProfiles = await ctx.prisma.staffProfile.findMany({
                where: {
                    user: {
                        userRoles: {
                            some: {
                                gymId: gymId
                            }
                        },
                        // Exclude the gym creator from staff statistics
                        ...(gymCreatorId && {
                            adminProfile: {
                                NOT: {
                                    id: gymCreatorId
                                }
                            }
                        })
                    }
                },
                include: { user: true }
            });

            const summary: StaffSummary = {
                totalStaff: staffProfiles.length,
                activeStaff: staffProfiles.filter(s => s.status === StaffStatus.ACTIVE).length,
                inactiveStaff: staffProfiles.filter(s => s.status === StaffStatus.INACTIVE).length,
                pendingStaff: staffProfiles.filter(s => s.status === StaffStatus.PENDING).length,
                byRole: {} as Record<StaffRoleType, number>,
                byDepartment: {},
                byContractType: {} as Record<ContractType, number>
            };

            // Initialize role counts
            Object.values(StaffRoleType).forEach(role => {
                summary.byRole[role] = 0;
            });

            // Initialize contract type counts
            Object.values(ContractType).forEach(type => {
                summary.byContractType[type] = 0;
            });

            // Calculate statistics
            staffProfiles.forEach(profile => {
                const roleType = profile.roleType as StaffRoleType;
                const employmentDetails = profile.employmentDetails as unknown as EmploymentDetails;

                if (roleType) {
                    summary.byRole[roleType]++;
                }

                if (profile.department) {
                    summary.byDepartment[profile.department] =
                        (summary.byDepartment[profile.department] || 0) + 1;
                }

                if (employmentDetails?.contractType) {
                    summary.byContractType[employmentDetails.contractType]++;
                }
            });

            return summary;
        },
        {
            operationName: "getStaffSummary",
            userId: ctx.user.id
        }
    );
}

/**
 * Validate employment details
 */
export function validateEmploymentDetails(details: EmploymentDetails): void {
    // Validate salary information
    if (!details.baseSalary || details.baseSalary <= 0) {
        throw new ValidationError(
            "Base salary must be greater than 0",
            "baseSalary",
            ValidationErrorCode.INVALID_RANGE
        );
    }

    if (!Object.values(SalaryType).includes(details.salaryType)) {
        throw new ValidationError(
            "Invalid salary type",
            "salaryType",
            ValidationErrorCode.INVALID_ENUM_VALUE
        );
    }

    // Validate working hours
    if (!details.workingHours) {
        throw new ValidationError(
            "Working hours information is required",
            "workingHours",
            ValidationErrorCode.REQUIRED_FIELD
        );
    }

    if (!details.workingHours.regularHoursPerWeek || details.workingHours.regularHoursPerWeek <= 0) {
        throw new ValidationError(
            "Regular hours per week must be greater than 0",
            "workingHours.regularHoursPerWeek",
            ValidationErrorCode.INVALID_RANGE
        );
    }

    if (!details.workingHours.workDays || details.workingHours.workDays.length === 0) {
        throw new ValidationError(
            "At least one work day must be specified",
            "workingHours.workDays",
            ValidationErrorCode.REQUIRED_FIELD
        );
    }

    // Validate shift pattern
    if (!details.shiftPattern) {
        throw new ValidationError(
            "Shift pattern information is required",
            "shiftPattern",
            ValidationErrorCode.REQUIRED_FIELD
        );
    }

    if (!Object.values(ShiftType).includes(details.shiftPattern.type)) {
        throw new ValidationError(
            "Invalid shift type",
            "shiftPattern.type",
            ValidationErrorCode.INVALID_ENUM_VALUE
        );
    }

    // Validate leave entitlements
    if (details.annualLeaveEntitlement < 0) {
        throw new ValidationError(
            "Annual leave entitlement cannot be negative",
            "annualLeaveEntitlement",
            ValidationErrorCode.INVALID_RANGE
        );
    }

    if (details.sickLeaveEntitlement < 0) {
        throw new ValidationError(
            "Sick leave entitlement cannot be negative",
            "sickLeaveEntitlement",
            ValidationErrorCode.INVALID_RANGE
        );
    }

    // Validate deduction policies
    if (details.deductionPolicies && Array.isArray(details.deductionPolicies)) {
        details.deductionPolicies.forEach((policy, index) => {
            if (!policy.name || policy.name.trim().length === 0) {
                throw new ValidationError(
                    "Deduction policy name is required",
                    `deductionPolicies[${index}].name`,
                    ValidationErrorCode.REQUIRED_FIELD
                );
            }

            if (!Object.values(DeductionType).includes(policy.type)) {
                throw new ValidationError(
                    "Invalid deduction type",
                    `deductionPolicies[${index}].type`,
                    ValidationErrorCode.INVALID_ENUM_VALUE
                );
            }

            if (policy.amount < 0) {
                throw new ValidationError(
                    "Deduction amount cannot be negative",
                    `deductionPolicies[${index}].amount`,
                    ValidationErrorCode.INVALID_RANGE
                );
            }
        });
    }

    // Validate contract information
    if (!Object.values(ContractType).includes(details.contractType)) {
        throw new ValidationError(
            "Invalid contract type",
            "contractType",
            ValidationErrorCode.INVALID_ENUM_VALUE
        );
    }
}

/**
 * Validate partial employment details for updates
 * Only validates fields that are being updated and ensures the merged result is valid
 */
function validatePartialEmploymentDetails(
    mergedDetails: any,
    currentDetails: EmploymentDetails
): void {
    // Create a complete object by filling in missing required fields from current details
    const completeDetails: EmploymentDetails = {
        baseSalary: mergedDetails.baseSalary ?? currentDetails.baseSalary,
        salaryType: mergedDetails.salaryType ?? currentDetails.salaryType,
        currency: mergedDetails.currency ?? currentDetails.currency,
        workingHours: {
            regularHoursPerWeek: mergedDetails.workingHours?.regularHoursPerWeek ?? currentDetails.workingHours?.regularHoursPerWeek ?? 40,
            regularHoursPerDay: mergedDetails.workingHours?.regularHoursPerDay ?? currentDetails.workingHours?.regularHoursPerDay ?? 8,
            workDays: mergedDetails.workingHours?.workDays ?? currentDetails.workingHours?.workDays ?? ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'],
            startTime: mergedDetails.workingHours?.startTime ?? currentDetails.workingHours?.startTime ?? '09:00',
            endTime: mergedDetails.workingHours?.endTime ?? currentDetails.workingHours?.endTime ?? '17:00',
        },
        shiftPattern: {
            type: mergedDetails.shiftPattern?.type ?? currentDetails.shiftPattern?.type ?? ShiftType.DAY_SHIFT,
            shifts: mergedDetails.shiftPattern?.shifts ?? currentDetails.shiftPattern?.shifts ?? [],
        },
        overtimeRate: mergedDetails.overtimeRate ?? currentDetails.overtimeRate,
        annualLeaveEntitlement: mergedDetails.annualLeaveEntitlement ?? currentDetails.annualLeaveEntitlement,
        sickLeaveEntitlement: mergedDetails.sickLeaveEntitlement ?? currentDetails.sickLeaveEntitlement,
        paidHolidays: mergedDetails.paidHolidays ?? currentDetails.paidHolidays,
        deductionPolicies: mergedDetails.deductionPolicies ?? currentDetails.deductionPolicies,
        benefits: mergedDetails.benefits ?? currentDetails.benefits,
        contractType: mergedDetails.contractType ?? currentDetails.contractType,
        probationPeriod: mergedDetails.probationPeriod ?? currentDetails.probationPeriod,
        noticePeriod: mergedDetails.noticePeriod ?? currentDetails.noticePeriod,
    };

    // Now validate the complete object
    validateEmploymentDetails(completeDetails);
}

/**
 * Check if status transition is valid
 */
function isValidStatusTransition(currentStatus: StaffStatus, newStatus: StaffStatus): boolean {
    const validTransitions: Record<StaffStatus, StaffStatus[]> = {
        [StaffStatus.PENDING]: [StaffStatus.ACTIVE, StaffStatus.TERMINATED],
        [StaffStatus.ACTIVE]: [StaffStatus.INACTIVE, StaffStatus.TERMINATED],
        [StaffStatus.INACTIVE]: [StaffStatus.ACTIVE, StaffStatus.TERMINATED],
        [StaffStatus.TERMINATED]: [] // No transitions from terminated
    };

    return validTransitions[currentStatus]?.includes(newStatus) || false;
}

/**
 * Generate unique employee ID
 */
function generateEmployeeId(gymId: string, roleType: StaffRoleType): string {
    const rolePrefix = roleType.substring(0, 3).toUpperCase();
    const gymPrefix = gymId.substring(0, 3).toUpperCase();
    const timestamp = Date.now().toString().slice(-6);
    return `${gymPrefix}-${rolePrefix}-${timestamp}`;
}

/**
 * Map database model to enhanced staff profile
 */
function mapToEnhancedStaffProfile(
    staffProfile: any,
    user: any,
    gymId: string
): EnhancedStaffProfile {
    return {
        id: staffProfile.id,
        userId: user.id,
        gymId,
        employeeId: staffProfile.employeeId || '',
        startDate: staffProfile.startDate || new Date(),
        endDate: staffProfile.endDate || undefined,
        status: staffProfile.status as StaffStatus,
        roleType: staffProfile.roleType as StaffRoleType,
        department: staffProfile.department || '',
        employmentDetails: staffProfile.employmentDetails as EmploymentDetails,
        phoneNumber: user.phone || null,
        // Include user information
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            imageUrl: user.imageUrl,
            clerkId: user.clerkId
        },
        createdAt: staffProfile.createdAt,
        updatedAt: staffProfile.updatedAt
    };
}
