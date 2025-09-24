import { db } from '@/server/db';
import { logger } from '../logger';
import { ExtractedGymData, ExtractedMemberData, ExtractedPlanData, ExtractedPaymentData } from './migration-ai';
import { Gender, DietPlanCategory } from '@prisma/client';
import { v4 as uuid } from 'uuid';
import { MigrationNotificationService } from './migration-notifications';

export interface SeedingResult {
  success: boolean;
  gym?: any;
  members?: any[];
  plans?: any[];
  payments?: any[];
  classes?: any[];
  stats: {
    membersCreated: number;
    plansCreated: number;
    paymentsCreated: number;
    classesCreated: number;
    errors: string[];
  };
  error?: string;
}

export class MigrationSeederService {
  
  /**
   * Seed the database with extracted gym data
   */
  async seedGymData(migrationRequestId: string, extractedData: ExtractedGymData): Promise<SeedingResult> {
    const result: SeedingResult = {
      success: false,
      stats: {
        membersCreated: 0,
        plansCreated: 0,
        paymentsCreated: 0,
        classesCreated: 0,
        errors: []
      }
    };

    try {
      logger.info('Starting database seeding for migration', { migrationRequestId });

      // Get the migration request with admin info
      const migrationRequest = await db.migrationRequest.findUnique({
        where: { id: migrationRequestId },
        include: {
          requester: {
            include: {
              user: true
            }
          },
          gym: true
        }
      });

      if (!migrationRequest) {
        return { ...result, error: 'Migration request not found' };
      }

      // Start a transaction to ensure data consistency
      const seedResult = await db.$transaction(async (tx) => {
        let gym = migrationRequest.gym;
        
        // Create gym if it doesn't exist
        if (!gym) {
          gym = await this.createGym(tx, migrationRequest, extractedData);
          result.gym = gym;
        } else {
          result.gym = gym;
        }

        // Seed membership plans first (needed for member associations)
        if (extractedData.plans.length > 0) {
          const plans = await this.seedPlans(tx, gym!.id, extractedData.plans);
          result.plans = plans;
          result.stats.plansCreated = plans.length;
        }

        // Seed members
        if (extractedData.members.length > 0) {
          const members = await this.seedMembers(tx, gym!.id, extractedData.members);
          result.members = members;
          result.stats.membersCreated = members.length;
        }

        // Seed classes
        if (extractedData.classes.length > 0) {
          const classes = await this.seedClasses(tx, gym!.id, extractedData.classes);
          result.classes = classes;
          result.stats.classesCreated = classes.length;
        }

        // Seed payments (requires members and plans to exist)
        if (extractedData.payments.length > 0 && result.members && result.plans) {
          const payments = await this.seedPayments(tx, gym!.id, extractedData.payments, result.members, result.plans);
          result.payments = payments;
          result.stats.paymentsCreated = payments.length;
        }

        return result;
      });

      // Update migration request with seeding results
      await db.migrationRequest.update({
        where: { id: migrationRequestId },
        data: {
          seedGeneratedAt: new Date(),
          seedAppliedAt: new Date(),
          createdMembersCount: result.stats.membersCreated,
          createdPlansCount: result.stats.plansCreated,
          createdPaymentsCount: result.stats.paymentsCreated,
          status: 'COMPLETED',
          completedAt: new Date()
        }
      });

      // Send completion notification
      const notificationService = new MigrationNotificationService();
      await notificationService.sendMigrationCompletedNotification(
        migrationRequestId,
        result.stats
      );

      logger.info('Database seeding completed successfully', {
        migrationRequestId,
        stats: result.stats
      });

      return { ...seedResult, success: true };

    } catch (error) {
      logger.error('Error during database seeding', { migrationRequestId, error });
      
      // Update migration as failed
      await db.migrationRequest.update({
        where: { id: migrationRequestId },
        data: {
          status: 'FAILED',
          errorMessage: error instanceof Error ? error.message : 'Seeding failed'
        }
      }).catch(dbError => logger.error('Failed to update migration status', { dbError }));

      return { 
        ...result, 
        error: error instanceof Error ? error.message : 'Unknown error during seeding' 
      };
    }
  }

  /**
   * Create a new gym from migration data
   */
  private async createGym(tx: any, migrationRequest: any, extractedData: ExtractedGymData): Promise<any> {
    const gymName = this.inferGymName(migrationRequest, extractedData);
    const gymSlug = await this.generateUniqueSlug(tx, gymName);

    const gym = await tx.gym.create({
      data: {
        name: gymName,
        slug: gymSlug,
        address: 'Address to be updated', // Placeholder
        timezone: 'UTC', // Default timezone
        description: `Gym migrated from ${migrationRequest.previousSoftwareName || 'previous system'}`,
        status: 'ACTIVE',
        creatorId: migrationRequest.requesterId,
        admins: {
          connect: { id: migrationRequest.requesterId }
        }
      }
    });

    logger.info('Created gym from migration data', { gymId: gym.id, gymName });
    return gym;
  }

  /**
   * Seed membership plans
   */
  private async seedPlans(tx: any, gymId: string, plansData: ExtractedPlanData[]): Promise<any[]> {
    const createdPlans = [];

    for (const planData of plansData) {
      try {
        const plan = await tx.gymPlan.create({
          data: {
            gymId,
            name: planData.name,
            description: planData.description || `${planData.name} membership plan`,
            price: planData.price,
            durationDays: this.convertDurationToDays(planData.duration, planData.durationType),
            benefits: planData.benefits || [
              'Gym access',
              'Equipment usage',
              'Standard facilities'
            ]
          }
        });

        createdPlans.push(plan);
        logger.debug('Created gym plan', { planId: plan.id, planName: plan.name });
      } catch (error) {
        logger.error('Error creating gym plan', { planName: planData.name, error });
      }
    }

    return createdPlans;
  }

  /**
   * Seed gym members
   */
  private async seedMembers(tx: any, gymId: string, membersData: ExtractedMemberData[]): Promise<any[]> {
    const createdMembers = [];

    for (const memberData of membersData) {
      try {
        // Check if user already exists by email
        let user = null;
        if (memberData.email) {
          user = await tx.user.findUnique({
            where: { email: memberData.email }
          });
        }

        // Create user if doesn't exist
        if (!user) {
          const clerkId = `migrated_${uuid()}`;
          user = await tx.user.create({
            data: {
              clerkId,
              name: memberData.name,
              email: memberData.email || `${clerkId}@migrated.local`,
              phone: memberData.phone,
              platformRoles: 'USER'
            }
          });
        }

        // Create member profile
        const memberProfile = await tx.memberProfile.create({
          data: {
            userId: user.id,
            firstName: this.extractFirstName(memberData.name),
            lastName: this.extractLastName(memberData.name),
            emergencyContact: memberData.emergencyContact,
            emergencyPhone: memberData.emergencyPhone,
            address: memberData.address,
            fitnessGoals: ['General Fitness'], // Default goal
            medicalConditions: memberData.notes,
            emailNotifications: true,
            smsNotifications: false,
            pushNotifications: true
          }
        });

        // Create user role for the gym
        await tx.userRole.create({
          data: {
            userId: user.id,
            gymId,
            role: 'MEMBER'
          }
        });

        // Create gym subscription if membership type is available
        if (memberData.membershipType) {
          // Try to find matching plan
          const matchingPlan = await tx.gymPlan.findFirst({
            where: {
              gymId,
              name: {
                contains: memberData.membershipType,
                mode: 'insensitive'
              }
            }
          });

          if (matchingPlan) {
            await tx.gymSubscription.create({
              data: {
                planId: matchingPlan.id,
                memberProfileId: memberProfile.id,
                startDate: memberData.joinDate ? new Date(memberData.joinDate) : new Date(),
                status: this.mapMemberStatus(memberData.status),
                autoRenewal: false // Default for migrated data
              }
            });
          }
        }

        createdMembers.push({
          user,
          memberProfile,
          originalData: memberData
        });

        logger.debug('Created member', { userId: user.id, memberName: memberData.name });
      } catch (error) {
        logger.error('Error creating member', { memberName: memberData.name, error });
      }
    }

    return createdMembers;
  }

  /**
   * Seed classes
   */
  private async seedClasses(tx: any, gymId: string, classesData: any[]): Promise<any[]> {
    const createdClasses = [];

    for (const classData of classesData) {
      try {
        // For migrated classes, we'll create them as templates since we don't have specific schedules
        const classItem = await tx.class.create({
          data: {
            gymId,
            title: classData.name,
            description: classData.description || `${classData.name} fitness class`,
            startTime: new Date(), // Placeholder - needs to be set by gym admin
            endTime: new Date(Date.now() + (classData.duration ? classData.duration * 60 * 1000 : 3600000)), // Default 1 hour
            capacity: classData.capacity || 20, // Default capacity
            status: 'SCHEDULED'
          }
        });

        createdClasses.push(classItem);
        logger.debug('Created class', { classId: classItem.id, className: classData.name });
      } catch (error) {
        logger.error('Error creating class', { className: classData.name, error });
      }
    }

    return createdClasses;
  }

  /**
   * Seed payment records
   */
  private async seedPayments(tx: any, gymId: string, paymentsData: ExtractedPaymentData[], members: any[], plans: any[]): Promise<any[]> {
    const createdPayments = [];

    for (const paymentData of paymentsData) {
      try {
        // Find matching member
        const member = this.findMatchingMember(paymentData, members);
        const plan = this.findMatchingPlan(paymentData, plans);

        if (!member) {
          logger.warn('No matching member found for payment', { paymentData });
          continue;
        }

        // Create payment record
        const payment = await tx.payment.create({
          data: {
            amount: paymentData.amount,
            currency: 'INR', // Default currency
            status: this.mapPaymentStatus(paymentData.status),
            method: this.mapPaymentMethod(paymentData.method),
            description: paymentData.description || `Payment for ${plan?.name || 'membership'}`,
            paidAt: new Date(paymentData.date),
            userId: member.user.id,
            gymId,
            adminProfileId: null, // Will be set by gym admin if needed
            // Associate with subscription if plan is found
            gymSubscriptionId: plan ? (await this.findSubscription(tx, member.memberProfile.id, plan.id))?.id : null
          }
        });

        createdPayments.push(payment);
        logger.debug('Created payment', { paymentId: payment.id, amount: paymentData.amount });
      } catch (error) {
        logger.error('Error creating payment', { paymentData, error });
      }
    }

    return createdPayments;
  }

  // Utility methods

  private inferGymName(migrationRequest: any, extractedData: ExtractedGymData): string {
    // Try to infer gym name from various sources
    if (migrationRequest.title && !migrationRequest.title.toLowerCase().includes('migration')) {
      return migrationRequest.title;
    }
    
    if (extractedData.summary && extractedData.summary.includes('gym')) {
      const gymMatch = extractedData.summary.match(/([A-Za-z\s]+gym)/i);
      if (gymMatch?.[1]) return gymMatch[1].trim();
    }

    return `${migrationRequest.requester.user.name || 'Admin'}'s Gym`;
  }

  private async generateUniqueSlug(tx: any, gymName: string): Promise<string> {
    const baseSlug = gymName.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .trim();

    let slug = baseSlug;
    let counter = 1;

    while (true) {
      const existingGym = await tx.gym.findUnique({
        where: { slug }
      });

      if (!existingGym) {
        return slug;
      }

      slug = `${baseSlug}-${counter}`;
      counter++;
    }
  }

  private convertDurationToDays(duration?: number, durationType?: string): number {
    if (!duration) return 30; // Default 30 days

    switch (durationType) {
      case 'days': return duration;
      case 'weeks': return duration * 7;
      case 'months': return duration * 30;
      default: return duration; // Assume days if not specified
    }
  }

  private extractFirstName(fullName: string): string {
    return fullName.split(' ')[0] || fullName;
  }

  private extractLastName(fullName: string): string {
    const parts = fullName.split(' ');
    return parts.length > 1 ? parts.slice(1).join(' ') : '';
  }

  private mapMemberStatus(status?: string): 'ACTIVE' | 'INACTIVE' {
    if (!status) return 'ACTIVE';
    
    const normalizedStatus = status.toLowerCase();
    return ['active', 'current', 'paid'].includes(normalizedStatus) ? 'ACTIVE' : 'INACTIVE';
  }

  private mapPaymentStatus(status?: string): 'PENDING' | 'PAID' | 'FAILED' {
    if (!status) return 'PAID'; // Assume paid for historical records
    
    const normalizedStatus = status.toLowerCase();
    if (['paid', 'completed', 'success'].includes(normalizedStatus)) return 'PAID';
    if (['pending', 'processing'].includes(normalizedStatus)) return 'PENDING';
    return 'FAILED';
  }

  private mapPaymentMethod(method?: string): string {
    if (!method) return 'cash';
    
    const normalizedMethod = method.toLowerCase();
    if (['card', 'credit', 'debit'].includes(normalizedMethod)) return 'card';
    if (['bank', 'transfer', 'upi'].includes(normalizedMethod)) return 'bank_transfer';
    if (['cash'].includes(normalizedMethod)) return 'cash';
    return 'other';
  }

  private findMatchingMember(paymentData: ExtractedPaymentData, members: any[]): any | null {
    // Try to match by email first
    if (paymentData.memberEmail) {
      const member = members.find(m => m.user.email === paymentData.memberEmail);
      if (member) return member;
    }

    // Try to match by name
    if (paymentData.memberName) {
      const member = members.find(m => 
        (m.user.name?.toLowerCase().includes(paymentData.memberName!.toLowerCase()) ||
        (m.user.name && paymentData.memberName!.toLowerCase().includes(m.user.name.toLowerCase())))
      );
      if (member) return member;
    }

    return null;
  }

  private findMatchingPlan(paymentData: ExtractedPaymentData, plans: any[]): any | null {
    if (!paymentData.planName) return null;

    return plans.find(p => 
      p.name.toLowerCase().includes(paymentData.planName?.toLowerCase()) ||
      paymentData.planName?.toLowerCase().includes(p.name.toLowerCase())
    ) || null;
  }

  private async findSubscription(tx: any, memberProfileId: string, planId: string): Promise<any | null> {
    return tx.gymSubscription.findFirst({
      where: {
        memberProfileId,
        planId
      }
    });
  }
}