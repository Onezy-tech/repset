/**
 * WhatsApp Invitation Integration Tests
 * 
 * Tests the integration between email and WhatsApp invitation services
 */

import { describe, test, expect, beforeEach, vi, Mock } from 'vitest';
import { prisma } from '@/db';
import { WhatsAppInvitationService } from '../invitationService';
import { WhatsAppService } from '../whatsappService';
import {
  memberWhatsAppInvitationTemplate,
  staffWhatsAppInvitationTemplate,
  simpleWhatsAppInvitationTemplate
} from '@/lib/whatsapp-invitation-templates';

// Mock dependencies
vi.mock('@/db', () => ({
  prisma: {
    memberInvite: {
      findUnique: vi.fn(),
    },
    staffInvite: {
      findUnique: vi.fn(),
    },
  },
}));

vi.mock('../whatsappService');
vi.mock('@/lib/whatsapp-invitation-templates');

describe('WhatsApp Invitation Integration', () => {
  let invitationService: WhatsAppInvitationService;
  let mockWhatsAppService: Mock;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup mocks
    mockWhatsAppService = vi.fn().mockImplementation(() => ({
      isWhatsAppReady: vi.fn(),
      sendMessage: vi.fn(),
    }));
    
    (WhatsAppService as any).mockImplementation(mockWhatsAppService);
    
    invitationService = new WhatsAppInvitationService();
  });

  describe('Member Invitation', () => {
    test('should send WhatsApp message when conditions are met', async () => {
      // Mock data
      const mockInvite = {
        id: 'invite-123',
        name: 'John Doe',
        phone: '+919876543210',
        gym: { name: 'Test Gym', address: '123 Test St' },
        invitedByAdminProfile: {
          id: 'admin-123',
          user: { name: 'Admin User' }
        },
        role: 'MEMBER',
        createdSubscription: {
          plan: { name: 'Premium Plan' },
          startDate: new Date('2024-01-01'),
          currentPeriodEnd: new Date('2024-02-01'),
          status: 'ACTIVE'
        },
        createdPayment: {
          amount: 1000,
          currency: 'INR',
          createdAt: new Date('2024-01-01')
        }
      };

      // Setup mocks
      (prisma.memberInvite.findUnique as Mock).mockResolvedValue(mockInvite);
      
      const mockWhatsAppInstance = {
        isWhatsAppReady: vi.fn().mockResolvedValue(true),
        sendMessage: vi.fn().mockResolvedValue({ success: true, message: 'Sent' })
      };
      mockWhatsAppService.mockReturnValue(mockWhatsAppInstance);
      
      (memberWhatsAppInvitationTemplate as Mock).mockReturnValue('Test WhatsApp message');

      // Test
      const result = await invitationService.sendMemberInvitation({
        inviteId: 'invite-123',
        acceptUrl: 'https://example.com/accept/invite-123',
        isPrePopulated: true
      });

      // Assertions
      expect(result.success).toBe(true);
      expect(result.sent).toBe(true);
      expect(mockWhatsAppInstance.isWhatsAppReady).toHaveBeenCalledWith('admin-123');
      expect(mockWhatsAppInstance.sendMessage).toHaveBeenCalledWith(
        'admin-123',
        '+919876543210',
        'Test WhatsApp message'
      );
    });

    test('should handle missing phone number gracefully', async () => {
      // Mock data without phone
      const mockInvite = {
        id: 'invite-123',
        name: 'John Doe',
        phone: '',
        gym: { name: 'Test Gym' },
        invitedByAdminProfile: {
          id: 'admin-123',
          user: { name: 'Admin User' }
        }
      };

      (prisma.memberInvite.findUnique as Mock).mockResolvedValue(mockInvite);

      const result = await invitationService.sendMemberInvitation({
        inviteId: 'invite-123',
        acceptUrl: 'https://example.com/accept/invite-123'
      });

      expect(result.success).toBe(true);
      expect(result.sent).toBe(false);
      expect(result.reason).toBe('no_phone');
    });

    test('should handle WhatsApp not connected gracefully', async () => {
      // Mock data
      const mockInvite = {
        id: 'invite-123',
        name: 'John Doe',
        phone: '+919876543210',
        gym: { name: 'Test Gym' },
        invitedByAdminProfile: {
          id: 'admin-123',
          user: { name: 'Admin User' }
        }
      };

      (prisma.memberInvite.findUnique as Mock).mockResolvedValue(mockInvite);
      
      const mockWhatsAppInstance = {
        isWhatsAppReady: vi.fn().mockResolvedValue(false),
        sendMessage: vi.fn()
      };
      mockWhatsAppService.mockReturnValue(mockWhatsAppInstance);

      const result = await invitationService.sendMemberInvitation({
        inviteId: 'invite-123',
        acceptUrl: 'https://example.com/accept/invite-123'
      });

      expect(result.success).toBe(true);
      expect(result.sent).toBe(false);
      expect(result.reason).toBe('whatsapp_not_connected');
      expect(mockWhatsAppInstance.sendMessage).not.toHaveBeenCalled();
    });
  });

  describe('Staff Invitation', () => {
    test('should send WhatsApp message when conditions are met', async () => {
      // Mock data
      const mockInvite = {
        id: 'staff-invite-123',
        name: 'Jane Smith',
        phone: '+919876543210',
        role: 'TRAINER',
        roleType: 'FITNESS_TRAINER',
        department: 'Fitness',
        salary: 30000,
        startDate: new Date('2024-01-15'),
        expiresAt: new Date('2024-02-15'),
        gym: { 
          name: 'Test Gym', 
          address: '123 Test St'
        },
        invitedByAdminProfile: {
          id: 'admin-123',
          user: { name: 'Admin User' }
        },
        employmentDetails: {
          workingHours: '9 AM - 6 PM',
          probationPeriod: 3,
          benefits: ['Health Insurance', 'Gym Access']
        }
      };

      (prisma.staffInvite.findUnique as Mock).mockResolvedValue(mockInvite);
      
      const mockWhatsAppInstance = {
        isWhatsAppReady: vi.fn().mockResolvedValue(true),
        sendMessage: vi.fn().mockResolvedValue({ success: true, message: 'Sent' })
      };
      mockWhatsAppService.mockReturnValue(mockWhatsAppInstance);
      
      (staffWhatsAppInvitationTemplate as Mock).mockReturnValue('Test staff WhatsApp message');

      const result = await invitationService.sendStaffInvitation({
        inviteId: 'staff-invite-123',
        acceptUrl: 'https://example.com/accept/staff-invite-123'
      });

      expect(result.success).toBe(true);
      expect(result.sent).toBe(true);
      expect(mockWhatsAppInstance.isWhatsAppReady).toHaveBeenCalledWith('admin-123');
      expect(mockWhatsAppInstance.sendMessage).toHaveBeenCalledWith(
        'admin-123',
        '+919876543210',
        'Test staff WhatsApp message'
      );
    });
  });

  describe('Template Generation', () => {
    test('should use simple template as fallback for member invitation', async () => {
      const mockInvite = {
        id: 'invite-123',
        name: 'John Doe',
        phone: '+919876543210',
        gym: { name: 'Test Gym' },
        invitedByAdminProfile: {
          id: 'admin-123',
          user: { name: 'Admin User' }
        }
      };

      (prisma.memberInvite.findUnique as Mock).mockResolvedValue(mockInvite);
      
      const mockWhatsAppInstance = {
        isWhatsAppReady: vi.fn().mockResolvedValue(true),
        sendMessage: vi.fn().mockResolvedValue({ success: true })
      };
      mockWhatsAppService.mockReturnValue(mockWhatsAppInstance);

      // Make the main template throw an error
      (memberWhatsAppInvitationTemplate as Mock).mockImplementation(() => {
        throw new Error('Template error');
      });
      (simpleWhatsAppInvitationTemplate as Mock).mockReturnValue('Simple fallback message');

      const result = await invitationService.sendMemberInvitation({
        inviteId: 'invite-123',
        acceptUrl: 'https://example.com/accept/invite-123'
      });

      expect(result.success).toBe(true);
      expect(result.sent).toBe(true);
      expect(simpleWhatsAppInvitationTemplate).toHaveBeenCalledWith(
        'member',
        'John Doe',
        'Test Gym',
        'https://example.com/accept/invite-123'
      );
    });
  });

  describe('Error Handling', () => {
    test('should handle database errors gracefully', async () => {
      (prisma.memberInvite.findUnique as Mock).mockRejectedValue(new Error('Database error'));

      const result = await invitationService.sendMemberInvitation({
        inviteId: 'invite-123',
        acceptUrl: 'https://example.com/accept/invite-123'
      });

      expect(result.success).toBe(false);
      expect(result.sent).toBe(false);
      expect(result.reason).toBe('send_failed');
      expect(result.error).toContain('Database error');
    });

    test('should handle WhatsApp service errors gracefully', async () => {
      const mockInvite = {
        id: 'invite-123',
        name: 'John Doe',
        phone: '+919876543210',
        gym: { name: 'Test Gym' },
        invitedByAdminProfile: {
          id: 'admin-123',
          user: { name: 'Admin User' }
        }
      };

      (prisma.memberInvite.findUnique as Mock).mockResolvedValue(mockInvite);
      
      const mockWhatsAppInstance = {
        isWhatsAppReady: vi.fn().mockResolvedValue(true),
        sendMessage: vi.fn().mockResolvedValue({ success: false, message: 'Send failed' })
      };
      mockWhatsAppService.mockReturnValue(mockWhatsAppInstance);

      (memberWhatsAppInvitationTemplate as Mock).mockReturnValue('Test message');

      const result = await invitationService.sendMemberInvitation({
        inviteId: 'invite-123',
        acceptUrl: 'https://example.com/accept/invite-123'
      });

      expect(result.success).toBe(false);
      expect(result.sent).toBe(false);
      expect(result.reason).toBe('send_failed');
      expect(result.error).toContain('Failed to send WhatsApp message');
    });
  });

  describe('Utility Methods', () => {
    test('should check WhatsApp availability', async () => {
      const mockWhatsAppInstance = {
        isWhatsAppReady: vi.fn().mockResolvedValue(true)
      };
      mockWhatsAppService.mockReturnValue(mockWhatsAppInstance);

      const result = await invitationService.isWhatsAppAvailable('admin-123');

      expect(result).toBe(true);
      expect(mockWhatsAppInstance.isWhatsAppReady).toHaveBeenCalledWith('admin-123');
    });

    test('should get connection status', async () => {
      const mockStatus = {
        ready: true,
        hasCredentials: true,
        qr: undefined,
        name: 'Test WhatsApp'
      };

      const mockWhatsAppInstance = {
        getConnectionStatus: vi.fn().mockResolvedValue(mockStatus)
      };
      mockWhatsAppService.mockReturnValue(mockWhatsAppInstance);

      const result = await invitationService.getConnectionStatus('admin-123');

      expect(result).toEqual(mockStatus);
      expect(mockWhatsAppInstance.getConnectionStatus).toHaveBeenCalledWith('admin-123');
    });
  });
});