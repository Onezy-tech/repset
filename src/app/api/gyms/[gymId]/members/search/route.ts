import { prisma } from "@/db";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ gymId: string }> }
) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { gymId } = await params;
        const searchParams = req.nextUrl.searchParams;
        const query = searchParams.get("q") || "";

        if (!query || query.length < 2) {
            return NextResponse.json({ users: [] });
        }

        // Search for users in this gym (members, staff, admins)
        const users = await prisma.user.findMany({
            where: {
                OR: [
                    // Search by name
                    {
                        name: {
                            contains: query,
                            mode: "insensitive",
                        },
                    },
                    // Search by email
                    {
                        email: {
                            contains: query,
                            mode: "insensitive",
                        },
                    },
                    // Search by phone
                    {
                        phone: {
                            contains: query,
                            mode: "insensitive",
                        },
                    },
                    // Search by biometric ID
                    {
                        memberProfile: {
                            biometricId: {
                                contains: query,
                                mode: "insensitive",
                            },
                        },
                    },
                ],
                AND: [
                    {
                        OR: [
                            // Has a role in this gym
                            {
                                userRoles: {
                                    some: {
                                        gymId: gymId,
                                    },
                                },
                            },
                            // Is a member with subscription in this gym
                            {
                                memberProfile: {
                                    gymSubscriptions: {
                                        some: {
                                            plan: {
                                                gymId: gymId,
                                            },
                                        },
                                    },
                                },
                            },
                        ],
                    },
                ],
            },
            include: {
                userRoles: {
                    where: {
                        gymId: gymId,
                    },
                    select: {
                        role: true,
                    },
                },
                memberProfile: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        biometricId: true,
                    },
                },
                staffProfile: {
                    select: {
                        id: true,
                        employeeId: true,
                        roleType: true,
                        status: true,
                    },
                },
                adminProfile: {
                    select: {
                        id: true,
                    },
                },
            },
            take: 10,
            orderBy: {
                name: "asc",
            },
        });

        // Format the results
        const formattedUsers = users.map((user: typeof users[number]) => {
            const roles = user.userRoles.map((ur: { role: string }) => ur.role);
            let userType = "MEMBER";

            if (user.adminProfile) {
                userType = "ADMIN";
            } else if (user.staffProfile) {
                userType = "STAFF";
            }

            const displayName = user.name ||
                (user.memberProfile ? `${user.memberProfile.firstName || ""} ${user.memberProfile.lastName || ""}`.trim() : "") ||
                user.email;

            return {
                id: user.id,
                name: displayName,
                email: user.email,
                phone: user.phone,
                imageUrl: user.imageUrl,
                biometricId: user.memberProfile?.biometricId,
                userType,
                roles,
                employeeId: user.staffProfile?.employeeId,
                roleType: user.staffProfile?.roleType,
            };
        });

        return NextResponse.json({ users: formattedUsers });
    } catch (error) {
        console.error("Error searching gym members:", error);
        return NextResponse.json(
            { error: "Failed to search members" },
            { status: 500 }
        );
    }
}
