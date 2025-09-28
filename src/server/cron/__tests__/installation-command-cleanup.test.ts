import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { 
  cleanupExpiredInstallationCommands,
  cleanupOldInstallationLogs,
  getInstallationCommandStats,
  revokeInstallationCommand,
  revokeGymInstallationCommands
} from '../installation-command-cleanup';

// Mock Prisma
const mockPrisma = {
  installationCommand: {
    findMany: vi.fn(),
    updateMany: vi.fn(),
    deleteMany: vi.fn(),
    update: vi.fn(),
    groupBy: vi.fn()
  },
  installationLog: {
    deleteMany: vi.fn()
  }
};

vi.mock('@/db', () => ({
  prisma: mockPrisma
}));

// Mock logger
vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn()
  }
}));

describe('Installation Command Cleanup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('cleanupExpiredInstallationCommands', () => {
    it('should cleanup expired commands successfully', async () => {
      const now = new Date('2024-01-15T12:00:00Z');
      vi.setSystemTime(now);

      const expiredCommands = [
        {
          id: 'cmd1',
          gymId: 'gym1',
          nonce: 'nonce1',
          expiresAt: new Date('2024-01-14T12:00:00Z')
        },
        {
          id: 'cmd2',
          gymId: 'gym2',
          nonce: 'nonce2',
          expiresAt: new Date('2024-01-13T12:00:00Z')
        }
      ];

      mockPrisma.installationCommand.findMany.mockResolvedValue(expiredCommands);
      mockPrisma.installationCommand.updateMany.mockResolvedValue({ count: 2 });
      mockPrisma.installationCommand.deleteMany.mockResolvedValue({ count: 1 });

      const result = await cleanupExpiredInstallationCommands();

      expect(result.expiredCount).toBe(2);
      expect(result.deletedCount).toBe(1);

      expect(mockPrisma.installationCommand.findMany).toHaveBeenCalledWith({
        where: {
          expiresAt: { lt: now },
          status: 'ACTIVE'
        },
        select: {
          id: true,
          gymId: true,
          nonce: true,
          expiresAt: true
        }
      });

      expect(mockPrisma.installationCommand.updateMany).toHaveBeenCalledWith({
        where: {
          id: { in: ['cmd1', 'cmd2'] }
        },
        data: {
          status: 'EXPIRED',
          updatedAt: now
        }
      });
    });

    it('should handle no expired commands', async () => {
      mockPrisma.installationCommand.findMany.mockResolvedValue([]);

      const result = await cleanupExpiredInstallationCommands();

      expect(result.expiredCount).toBe(0);
      expect(result.deletedCount).toBe(0);
      expect(mockPrisma.installationCommand.updateMany).not.toHaveBeenCalled();
    });

    it('should handle errors gracefully', async () => {
      const error = new Error('Database error');
      mockPrisma.installationCommand.findMany.mockRejectedValue(error);

      await expect(cleanupExpiredInstallationCommands()).rejects.toThrow('Database error');
    });
  });

  describe('cleanupOldInstallationLogs', () => {
    it('should cleanup old logs successfully', async () => {
      const now = new Date('2024-01-15T12:00:00Z');
      vi.setSystemTime(now);

      mockPrisma.installationLog.deleteMany.mockResolvedValue({ count: 5 });

      const result = await cleanupOldInstallationLogs();

      expect(result).toBe(5);

      const ninetyDaysAgo = new Date(now.getTime() - (90 * 24 * 60 * 60 * 1000));
      expect(mockPrisma.installationLog.deleteMany).toHaveBeenCalledWith({
        where: {
          timestamp: { lt: ninetyDaysAgo }
        }
      });
    });

    it('should handle errors gracefully', async () => {
      const error = new Error('Database error');
      mockPrisma.installationLog.deleteMany.mockRejectedValue(error);

      await expect(cleanupOldInstallationLogs()).rejects.toThrow('Database error');
    });
  });

  describe('getInstallationCommandStats', () => {
    it('should return comprehensive statistics', async () => {
      const now = new Date('2024-01-15T12:00:00Z');
      vi.setSystemTime(now);

      const statusCounts = [
        { status: 'ACTIVE', _count: { id: 5 } },
        { status: 'USED', _count: { id: 10 } },
        { status: 'EXPIRED', _count: { id: 3 } },
        { status: 'REVOKED', _count: { id: 2 } }
      ];

      const recentUsage = [
        { usedAt: new Date('2024-01-14T10:00:00Z') },
        { usedAt: new Date('2024-01-14T15:00:00Z') },
        { usedAt: new Date('2024-01-13T12:00:00Z') }
      ];

      mockPrisma.installationCommand.groupBy.mockResolvedValue(statusCounts);
      mockPrisma.installationCommand.findMany.mockResolvedValue(recentUsage);

      const stats = await getInstallationCommandStats();

      expect(stats.total).toBe(20);
      expect(stats.active).toBe(5);
      expect(stats.used).toBe(10);
      expect(stats.expired).toBe(3);
      expect(stats.revoked).toBe(2);
      expect(stats.recentUsage).toHaveLength(2); // 2 unique dates
    });

    it('should handle empty statistics', async () => {
      mockPrisma.installationCommand.groupBy.mockResolvedValue([]);
      mockPrisma.installationCommand.findMany.mockResolvedValue([]);

      const stats = await getInstallationCommandStats();

      expect(stats.total).toBe(0);
      expect(stats.active).toBe(0);
      expect(stats.used).toBe(0);
      expect(stats.expired).toBe(0);
      expect(stats.revoked).toBe(0);
      expect(stats.recentUsage).toHaveLength(0);
    });
  });

  describe('revokeInstallationCommand', () => {
    it('should revoke command successfully', async () => {
      const commandId = 'cmd123';
      mockPrisma.installationCommand.update.mockResolvedValue({
        id: commandId,
        status: 'REVOKED'
      });

      const result = await revokeInstallationCommand(commandId);

      expect(result).toBe(true);
      expect(mockPrisma.installationCommand.update).toHaveBeenCalledWith({
        where: {
          id: commandId,
          status: 'ACTIVE'
        },
        data: {
          status: 'REVOKED',
          updatedAt: expect.any(Date)
        }
      });
    });

    it('should handle revocation errors', async () => {
      const commandId = 'cmd123';
      const error = new Error('Command not found');
      mockPrisma.installationCommand.update.mockRejectedValue(error);

      const result = await revokeInstallationCommand(commandId);

      expect(result).toBe(false);
    });
  });

  describe('revokeGymInstallationCommands', () => {
    it('should revoke all gym commands successfully', async () => {
      const gymId = 'gym123';
      mockPrisma.installationCommand.updateMany.mockResolvedValue({ count: 3 });

      const result = await revokeGymInstallationCommands(gymId);

      expect(result).toBe(3);
      expect(mockPrisma.installationCommand.updateMany).toHaveBeenCalledWith({
        where: {
          gymId,
          status: 'ACTIVE'
        },
        data: {
          status: 'REVOKED',
          updatedAt: expect.any(Date)
        }
      });
    });

    it('should handle revocation errors', async () => {
      const gymId = 'gym123';
      const error = new Error('Database error');
      mockPrisma.installationCommand.updateMany.mockRejectedValue(error);

      await expect(revokeGymInstallationCommands(gymId)).rejects.toThrow('Database error');
    });
  });
});