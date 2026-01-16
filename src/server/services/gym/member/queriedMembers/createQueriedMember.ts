import { prisma } from "@/db";
import { withServiceErrorHandling } from "@/server/utils/errorHandling";

interface ServiceContext {
    prisma: typeof prisma;
    user: { id: string };
}

interface CreateQueriedMemberData {
    gymId: string;
    name: string;
    phone: string;
    email?: string;
    notes?: string;
    addedByAdminProfileId: string;
}

export async function createQueriedMember(
    ctx: ServiceContext,
    data: CreateQueriedMemberData
) {
    return withServiceErrorHandling(
        async () => {
            const { gymId, name, phone, email, notes, addedByAdminProfileId } = data;

            const adminProfile = await ctx.prisma.adminProfile.findFirst({
                where: { userId: ctx.user.id },
            });

            if (!adminProfile) {
                throw new Error("Admin profile not found");
            }

            const gymAccess = await ctx.prisma.gym.findFirst({
                where: {
                    id: gymId,
                    OR: [
                        { creatorId: adminProfile.id },
                        { admins: { some: { id: adminProfile.id } } },
                    ],
                },
                include: {
                    creator: true,
                    GymPlan: {
                        orderBy: { price: 'asc' },
                        take: 10,
                    },
                },
            });

            if (!gymAccess) {
                throw new Error("You don't have permission");
            }

            const queriedMember = await ctx.prisma.queriedMember.create({
                data: { gymId, name, phone, email, notes, addedByAdminProfileId },
            });

            // Send email if provided
            if (email) {
                try {
                    let facilities: string[] = [];
                    if (gymAccess.amenitiesJson) {
                        try {
                            const amenities = typeof gymAccess.amenitiesJson === 'string'
                                ? JSON.parse(gymAccess.amenitiesJson as string)
                                : gymAccess.amenitiesJson;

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
                        memberName: name,
                        gymName: gymAccess.name,
                        gymAddress: gymAccess.address,
                        plans: gymAccess.GymPlan?.map((p: any) => ({
                            name: p.name,
                            price: p.price,
                            durationDays: p.durationDays,
                            description: p.description,
                        })),
                        gymPhone: gymAccess.phone,
                        gymEmail: gymAccess.email,
                        facilities,
                    });

                    const emailService = await import("@/server/services/email/emailNotificationService");
                    const emailNotificationService = new emailService.EmailNotificationService();

                    await emailNotificationService.sendRawEmail({
                        to: email,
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

                const whatsappMessage = `Hello ${name}! Thank you for your interest in ${gymAccess.name}. We'd love to have you join us! Our plans start from ₹${gymAccess.GymPlan?.[0]?.price || 'contact us'}. Contact us at ${gymAccess.phone || gymAccess.email} to get started!`;

                if (gymAccess.creator?.id) {
                    await service.sendMessage(
                        gymAccess.creator.id,
                        phone,
                        whatsappMessage
                    );
                }
            } catch (error) {
                console.error("Failed to send WhatsApp message:", error);
            }

            return queriedMember;
        },
        { operationName: "createQueriedMember", userId: ctx.user.id }
    );
}
