/**
 * Trial Billing Visibility Integration Tests
 * 
 * Tests the complete early payment billing experience to ensure
 * admins can see immediate billing confirmation and ongoing visibility
 * of their early trial payments.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { createTrialBillingVisibilityService } from '@/server/services/platform/trialBillingVisibilityService';

// Mock Prisma client for testing
const mockPrisma = {
  platformSubscription: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
  },
  payment: {
    findFirst: vi.fn(),
    findMany: vi.fn(),
  },
  invoice: {
    findFirst: vi.fn(),
    create: vi.fn(),
    findMany: vi.fn(),
  },
  adminProfile: {
    findUnique: vi.fn(),
  },
} as unknown as PrismaClient;

describe('Trial Billing Visibility', () => {
  const service = createTrialBillingVisibilityService(mockPrisma);
  
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Early Payment Visibility', () => {
    it('should immediately show billing information after early payment', async () => {
      // Mock subscription with trial period
      const mockSubscription = {
        id: 'sub_123',
        status: 'TRIAL',
        trialStatus: 'ACTIVE',
        trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        startDate: new Date(),
        plan: {
          name: 'Pro Plan',
          price: { toNumber: () => 2999 },
          duration: 30,
          trialDuration: 14
        },
        payments: [{
          id: 'pay_123',
          amount: 2999,
          finalAmount: 2999,
          status: 'CAPTURED',
          createdAt: new Date(),
          providerPaymentId: 'rzp_123'
        }],
        invoices: [],
        nextBillingAt: null,
        razorpaySubscriptionId: null
      };

      mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

      const billingInfo = await service.getTrialBillingInfo('sub_123');

      // Should immediately show billing information after early payment
      expect(billingInfo).toBeDefined();
      expect(billingInfo?.earlyPayment.made).toBe(true);
      expect(billingInfo?.billing.hasVisibleBilling).toBe(true);
      expect(billingInfo?.adminExperience.showBillingDashboard).toBe(true);
      expect(billingInfo?.adminExperience.showPaymentHistory).toBe(true);
      expect(billingInfo?.adminExperience.message).toContain('early payment has been processed');
    });

    it('should show trial status when no early payment is made', async () => {
      // Mock subscription with trial period, no early payment
      const mockSubscription = {
        id: 'sub_123',
        status: 'TRIAL',
        trialStatus: 'ACTIVE',
        trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        startDate: new Date(),
        plan: {
          name: 'Pro Plan',
          price: { toNumber: () => 2999 },
          duration: 30,
          trialDuration: 14
        },
        payments: [], // No payments made
        invoices: [],
        nextBillingAt: null,
        razorpaySubscriptionId: null
      };

      mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

      const billingInfo = await service.getTrialBillingInfo('sub_123');

      expect(billingInfo).toBeDefined();
      expect(billingInfo?.earlyPayment.made).toBe(false);
      expect(billingInfo?.billing.hasVisibleBilling).toBe(false); // No billing visible until payment or trial ends
      expect(billingInfo?.adminExperience.showBillingDashboard).toBe(true); // Always show for better UX
      expect(billingInfo?.adminExperience.message).toContain('trial period');
      expect(billingInfo?.adminExperience.actionRequired).toContain('early payment');
    });
  });

  describe('Early Payment Confirmation Process', () => {
    it('should process early payment confirmation and set up billing visibility', async () => {
      const mockSubscription = {
        id: 'sub_123',
        status: 'TRIAL',
        trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        plan: {
          name: 'Pro Plan',
          price: { toNumber: () => 2999 },
          duration: 30
        },
        adminProfile: {
          userId: 'user_123',
          user: {
            name: 'Test Admin',
            email: 'admin@test.com'
          }
        },
        nextBillingAt: null
      };

      const mockPayment = {
        id: 'pay_123',
        amount: 2999,
        finalAmount: 2999,
        status: 'CAPTURED',
        createdAt: new Date(),
        platformSubscriptionId: 'sub_123'
      };

      mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
      mockPrisma.payment.findUnique.mockResolvedValue(mockPayment);
      mockPrisma.platformSubscription.update.mockResolvedValue({
        ...mockSubscription,
        trialStatus: 'CONVERTED',
        nextBillingAt: new Date(Date.now() + 37 * 24 * 60 * 60 * 1000) // Trial end + 30 days
      });
      mockPrisma.invoice.findFirst.mockResolvedValue(null); // No existing invoice
      mockPrisma.invoice.create.mockResolvedValue({
        id: 'inv_123',
        number: 'INV-12345',
        totalAmount: 2999,
        status: 'PAID'
      });

      const confirmation = await service.processEarlyPaymentConfirmation('sub_123', 'pay_123');

      expect(confirmation.paymentConfirmed).toBe(true);
      expect(confirmation.subscriptionUpdated).toBe(true);
      expect(confirmation.billingSetup).toBe(true);
      expect(confirmation.invoice.generated).toBe(true);
      expect(confirmation.adminMessage).toContain('Payment confirmed');
      expect(confirmation.adminMessage).toContain('billing details and invoice');
      expect(confirmation.adminMessage).toContain('immediately');
    });

    it('should handle invoice generation failure gracefully', async () => {
      const mockSubscription = {
        id: 'sub_123',
        status: 'TRIAL',
        trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        plan: {
          name: 'Pro Plan',
          price: { toNumber: () => 2999 },
          duration: 30
        },
        adminProfile: {
          userId: 'user_123',
          user: {
            name: 'Test Admin',
            email: 'admin@test.com'
          }
        },
        nextBillingAt: null
      };

      const mockPayment = {
        id: 'pay_123',
        amount: 2999,
        finalAmount: 2999,
        status: 'CAPTURED',
        createdAt: new Date()
      };

      mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);
      mockPrisma.payment.findUnique.mockResolvedValue(mockPayment);
      mockPrisma.platformSubscription.update.mockResolvedValue(mockSubscription);
      mockPrisma.invoice.findFirst.mockResolvedValue(null);
      mockPrisma.invoice.create.mockRejectedValue(new Error('Invoice service unavailable'));

      // Should not throw error even if invoice generation fails
      const confirmation = await service.processEarlyPaymentConfirmation('sub_123', 'pay_123');

      expect(confirmation.paymentConfirmed).toBe(true);
      expect(confirmation.invoice.generated).toBe(false); // Invoice generation failed
      expect(confirmation.adminMessage).toContain('Payment confirmed'); // Should still confirm payment
    });
  });

  describe('Admin Dashboard Experience', () => {
    it('should provide comprehensive dashboard data for admin with early payment', async () => {
      const mockSubscription = {
        id: 'sub_123',
        status: 'TRIAL',
        trialStatus: 'CONVERTED',
        trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        nextBillingAt: new Date(Date.now() + 37 * 24 * 60 * 60 * 1000),
        createdAt: new Date(),
        plan: {
          name: 'Pro Plan'
        }
      };

      const mockPayments = [{
        id: 'pay_123',
        amount: 2999,
        finalAmount: 2999,
        status: 'CAPTURED',
        createdAt: new Date(),
        platformSubscriptionId: 'sub_123'
      }];

      const mockInvoices = [{
        id: 'inv_123',
        number: 'INV-12345',
        totalAmount: 2999,
        status: 'PAID',
        createdAt: new Date()
      }];

      mockPrisma.platformSubscription.findFirst.mockResolvedValue(mockSubscription);
      mockPrisma.platformSubscription.findUnique.mockResolvedValue({
        ...mockSubscription,
        payments: mockPayments,
        invoices: mockInvoices
      });
      mockPrisma.payment.findMany.mockResolvedValue(mockPayments);
      mockPrisma.invoice.findMany.mockResolvedValue(mockInvoices);

      const dashboard = await service.getAdminBillingDashboard('admin_123');

      expect(dashboard.subscription).toBeDefined();
      expect(dashboard.subscription?.earlyPayment.made).toBe(true);
      expect(dashboard.summary.billingActive).toBe(true);
      expect(dashboard.recentActivity).toHaveLength(3); // Payment + Invoice + Subscription created
      expect(dashboard.recentActivity.some(activity => activity.type === 'PAYMENT')).toBe(true);
      expect(dashboard.recentActivity.some(activity => activity.type === 'INVOICE')).toBe(true);
    });

    it('should show appropriate message for trial without early payment', async () => {
      const mockSubscription = {
        id: 'sub_123',
        status: 'TRIAL',
        trialStatus: 'ACTIVE',
        trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        nextBillingAt: null,
        createdAt: new Date(),
        plan: {
          name: 'Pro Plan'
        }
      };

      mockPrisma.platformSubscription.findFirst.mockResolvedValue(mockSubscription);
      mockPrisma.platformSubscription.findUnique.mockResolvedValue({
        ...mockSubscription,
        payments: [],
        invoices: []
      });
      mockPrisma.payment.findMany.mockResolvedValue([]);
      mockPrisma.invoice.findMany.mockResolvedValue([]);

      const dashboard = await service.getAdminBillingDashboard('admin_123');

      expect(dashboard.subscription?.earlyPayment.made).toBe(false);
      expect(dashboard.summary.billingActive).toBe(false);
      expect(dashboard.summary.nextAction).toContain('Make payment');
      expect(dashboard.summary.nextActionDate).toBeDefined();
    });
  });

  describe('Billing Cycle Calculation', () => {
    it('should correctly calculate billing cycle for early payment', async () => {
      const trialEndDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const mockSubscription = {
        id: 'sub_123',
        status: 'TRIAL',
        trialEndDate,
        startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Started 7 days ago
        plan: {
          name: 'Pro Plan',
          price: { toNumber: () => 2999 },
          duration: 30,
          trialDuration: 14
        },
        payments: [{
          id: 'pay_123',
          amount: 2999,
          finalAmount: 2999,
          status: 'CAPTURED',
          createdAt: new Date()
        }],
        invoices: []
      };

      mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

      const billingInfo = await service.getTrialBillingInfo('sub_123');

      expect(billingInfo?.billing.currentBillingCycle).toBeDefined();
      expect(billingInfo?.billing.currentBillingCycle?.status).toBe('PAID');
      expect(billingInfo?.billing.currentBillingCycle?.startDate).toEqual(trialEndDate);
      expect(billingInfo?.billing.currentBillingCycle?.amount).toBe(2999);

      // End date should be trial end date + plan duration
      const expectedEndDate = new Date(trialEndDate);
      expectedEndDate.setDate(expectedEndDate.getDate() + 30);
      expect(billingInfo?.billing.currentBillingCycle?.endDate.getTime()).toBeCloseTo(expectedEndDate.getTime(), -1000);
    });

    it('should show trial period as current billing cycle when no early payment', async () => {
      const trialEndDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      
      const mockSubscription = {
        id: 'sub_123',
        status: 'TRIAL',
        trialEndDate,
        startDate,
        plan: {
          name: 'Pro Plan',
          price: { toNumber: () => 2999 },
          duration: 30,
          trialDuration: 14
        },
        payments: [], // No early payment
        invoices: []
      };

      mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

      const billingInfo = await service.getTrialBillingInfo('sub_123');

      expect(billingInfo?.billing.currentBillingCycle).toBeDefined();
      expect(billingInfo?.billing.currentBillingCycle?.status).toBe('TRIAL');
      expect(billingInfo?.billing.currentBillingCycle?.startDate).toEqual(startDate);
      expect(billingInfo?.billing.currentBillingCycle?.endDate).toEqual(trialEndDate);
      expect(billingInfo?.billing.currentBillingCycle?.amount).toBe(0);
    });
  });
});

describe('Trial Billing UX Improvements', () => {
  it('should always show billing dashboard for better admin experience', async () => {
    const service = createTrialBillingVisibilityService(mockPrisma);
    
    // Even without payment, should show billing dashboard
    const mockSubscription = {
      id: 'sub_123',
      status: 'TRIAL',
      trialStatus: 'ACTIVE',
      trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      plan: {
        name: 'Pro Plan',
        price: { toNumber: () => 2999 },
        duration: 30,
        trialDuration: 14
      },
      payments: [],
      invoices: []
    };

    mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

    const billingInfo = await service.getTrialBillingInfo('sub_123');

    expect(billingInfo?.adminExperience.showBillingDashboard).toBe(true);
  });

  it('should provide clear admin messaging based on payment status', async () => {
    const service = createTrialBillingVisibilityService(mockPrisma);

    // Test different scenarios
    const scenarios = [
      {
        name: 'Early payment made during trial',
        hasEarlyPayment: true,
        isTrialActive: true,
        expectedMessage: 'early payment has been processed'
      },
      {
        name: 'Early payment made, trial ended',
        hasEarlyPayment: true,
        isTrialActive: false,
        expectedMessage: 'subscription is active and billing is set up automatically'
      },
      {
        name: 'No early payment, trial active',
        hasEarlyPayment: false,
        isTrialActive: true,
        expectedMessage: 'trial period'
      }
    ];

    for (const scenario of scenarios) {
      const trialEndDate = scenario.isTrialActive 
        ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        : new Date(Date.now() - 1 * 24 * 60 * 60 * 1000);

      const mockSubscription = {
        id: `sub_${scenario.name}`,
        status: 'TRIAL',
        trialEndDate,
        plan: {
          name: 'Pro Plan',
          price: { toNumber: () => 2999 },
          duration: 30,
          trialDuration: 14
        },
        payments: scenario.hasEarlyPayment ? [{
          id: 'pay_123',
          amount: 2999,
          finalAmount: 2999,
          status: 'CAPTURED',
          createdAt: new Date()
        }] : [],
        invoices: []
      };

      mockPrisma.platformSubscription.findUnique.mockResolvedValue(mockSubscription);

      const billingInfo = await service.getTrialBillingInfo(`sub_${scenario.name}`);

      expect(billingInfo?.adminExperience.message.toLowerCase()).toContain(scenario.expectedMessage.toLowerCase());
    }
  });
});