import { prisma } from "@/db";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

interface ServiceContext {
    prisma: typeof prisma;
    user: { id: string };
}

export async function requeryQueriedMember(
    ctx: ServiceContext,
    id: string,
    gymId: string
) {
    return withServiceErrorHandling(
        async () => {
            const adminProfile = await ctx.prisma.adminProfile.findFirst({
                where: { userId: ctx.user.id },
            });

            if (!adminProfile) {
                throw new Error("Admin profile not found");
            }

            const queriedMember = await ctx.prisma.queriedMember.findUnique({
                where: { id },
            });

            if (!queriedMember) {
                throw new Error("Queried member not found");
            }

            const gym = await ctx.prisma.gym.findUnique({
                where: { id: gymId },
                include: {
                    creator: true,
                    GymPlan: {
                        orderBy: { price: 'asc' },
                        take: 10,
                    },
                },
            });

            if (!gym) {
                throw new Error("Gym not found");
            }

            // Check permission
            const gymAccess = await ctx.prisma.gym.findFirst({
                where: {
                    id: gymId,
                    OR: [
                        { creatorId: adminProfile.id },
                        { admins: { some: { id: adminProfile.id } } },
                    ],
                },
            });

            if (!gymAccess) {
                throw new Error("You don't have permission");
            }

            // Send email if available
            if (queriedMember.email) {
                try {
                    let facilities: string[] = [];
                    if (gym.amenitiesJson) {
                        try {
                            const amenities = typeof gym.amenitiesJson === 'string'
                                ? JSON.parse(gym.amenitiesJson as string)
                                : gym.amenitiesJson;

                            if (Array.isArray(amenities)) {
                                facilities = amenities.map((a: any) =>
                                    typeof a === 'string' ? a : a.name || a.label || ''
                                ).filter(Boolean);
                            }
                        } catch (error) {
                            console.error('Error parsing amenities:', error);
                        }
                    }

                    const { queryMemberTemplate } = require('@/lib/email-templates');
                    const template = queryMemberTemplate({
                        memberName: queriedMember.name,
                        gymName: gym.name,
                        gymAddress: gym.address,
                        plans: gym.GymPlan?.map((p: any) => ({
                            name: p.name,
                            price: p.price,
                            durationDays: p.durationDays,
                            description: p.description,
                        })),
                        gymPhone: gym.phone,
                        gymEmail: gym.email,
                        facilities,
                    });

                    const emailService = await import("@/server/services/email/emailNotificationService");
                    const emailNotificationService = new emailService.EmailNotificationService();

                    await emailNotificationService.sendRawEmail({
                        to: queriedMember.email,
                        subject: template.subject,
                        html: template.html,
                    });
                } catch (error) {
                    console.error("Failed to send email:", error);
                }
            }

            // Send WhatsApp message
            try {
                const whatsappService = await import("@/server/services/whatsapp/whatsappService");
                const service = new whatsappService.WhatsAppService();

                const whatsappMessage = `Hello ${queriedMember.name}! Thank you for your interest in ${gym.name}. We'd love to have you join us! Our plans start from ₹${gym.GymPlan?.[0]?.price || 'contact us'}. Contact us at ${gym.phone || gym.email} to get started!`;

                if (gym.creator?.id) {
                    await service.sendMessage(
                        gym.creator.id,
                        queriedMember.phone,
                        whatsappMessage
                    );
                }
            } catch (error) {
                console.error("Failed to send WhatsApp message:", error);
            }

            return { success: true, message: "Requery sent successfully" };
        },
        { operationName: "requeryQueriedMember", userId: ctx.user.id }
    );
}
