import { z } from "zod";
import { router, protectedProcedure, publicProcedure } from "@/server/api/trpc";
import { prisma } from "@/db";
import { TRPCError } from "@trpc/server";
import crypto from "crypto";

// Bridge deployment status enum
export const BridgeStatusEnum = z.enum(['pending', 'installed', 'active', 'offline', 'error']);

// Bridge platform support
export const BridgePlatformEnum = z.enum(['windows', 'linux', 'macos']);

// Installation format options
export const InstallationFormatEnum = z.enum(['powershell', 'batch', 'msi', 'docker', 'systemd', 'deb', 'brew', 'dmg']);

export const bridgeManagementRouter = router({
  // Get bridge deployment status for a gym
  getBridgeDeployment: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ input, ctx }) => {
      const { gymId } = input;

      // First resolve internal user ID from Clerk ID
      const dbUser = await prisma.user.findUnique({
        where: { clerkId: ctx.auth.userId! },
        select: { id: true }
      });

      if (!dbUser) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not found in database"
        });
      }

      // Check if user has access to this gym
      const gym = await prisma.gym.findFirst({
        where: {
          id: gymId,
          OR: [
            { creator: { userId: dbUser.id } },
            { admins: { some: { userId: dbUser.id } } },
            { userRoles: { some: { userId: dbUser.id, role: { in: ['ADMIN', 'STAFF'] } } } }
          ]
        }
      });

      if (!gym) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Access denied to this gym"
        });
      }

      const deployment = await prisma.bridgeDeployment.findFirst({
        where: { gymId },
        include: {
          devices: {
            orderBy: { lastSeen: 'desc' }
          },
          _count: {
            select: { events: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return {
        deployment,
        gym: {
          id: gym.id,
          name: gym.name,
          pairCode: gym.pairCode
        }
      };
    }),

  // Generate a new bridge deployment
  createBridgeDeployment: protectedProcedure
    .input(z.object({
      gymId: z.string(),
      platform: BridgePlatformEnum.optional().default('windows'),
      options: z.object({
        autoStart: z.boolean().default(true),
        enableTelemetry: z.boolean().default(true),
        enableAutoUpdates: z.boolean().default(true)
      }).optional().default({})
    }))
    .mutation(async ({ input, ctx }) => {
      const { gymId, platform, options } = input;

      // First resolve internal user ID from Clerk ID
      const dbUser = await prisma.user.findUnique({
        where: { clerkId: ctx.auth.userId! },
        select: { id: true }
      });

      if (!dbUser) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "User not found in database"
        });
      }

      // Verify gym access
      const gym = await prisma.gym.findFirst({
        where: {
          id: gymId,
          OR: [
            { creator: { userId: dbUser.id } },
            { admins: { some: { userId: dbUser.id } } },
            { userRoles: { some: { userId: dbUser.id, role: 'ADMIN' } } }
          ]
        }
      });

      if (!gym) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Access denied to this gym"
        });
      }

      // Check if deployment already exists
      let deployment = await prisma.bridgeDeployment.findFirst({
        where: { gymId },
        orderBy: { createdAt: 'desc' }
      });

      if (deployment) {
        // Update existing deployment with new options if provided
        deployment = await prisma.bridgeDeployment.update({
          where: { id: deployment.id },
          data: {
            platform,
            options: options as any,
            version: '1.1.0',
            updatedAt: new Date()
          }
        });
        
        return {
          success: true,
          deployment: {
            id: deployment.id,
            deviceId: deployment.deviceId,
            pairCode: deployment.pairCode,
            status: deployment.status
          },
          message: "Using existing bridge deployment"
        };
      }

      // Generate secure device credentials for new deployment
      const deviceId = `bridge_${gymId}_${crypto.randomBytes(8).toString('hex')}`;
      const deviceKey = crypto.randomBytes(32).toString('hex');

      // Create or update pair code if needed
      let pairCode = gym.pairCode;
      if (!pairCode) {
        pairCode = crypto.randomBytes(4).toString('hex').toUpperCase();
        await prisma.gym.update({
          where: { id: gymId },
          data: { pairCode }
        });
      }

      // Create new bridge deployment record
      deployment = await prisma.bridgeDeployment.create({
        data: {
          gymId,
          deviceId,
          deviceKey,
          pairCode,
          status: 'pending',
          platform,
          options: options as any,
          version: '1.1.0' // Current bridge version
        }
      });

      return {
        success: true,
        deployment: {
          id: deployment.id,
          deviceId,
          pairCode,
          status: deployment.status
        },
        message: "Bridge deployment created successfully"
      };
    }),

  // Generate platform-specific installer
  generateInstaller: protectedProcedure
    .input(z.object({
      gymId: z.string(),
      format: InstallationFormatEnum,
      platform: BridgePlatformEnum.optional()
    }))
    .mutation(async ({ input, ctx }) => {
      const { gymId, format, platform } = input;

      // Get or create bridge deployment
      let deployment = await prisma.bridgeDeployment.findFirst({
        where: { gymId },
        orderBy: { createdAt: 'desc' }
      });

      if (!deployment) {
        // Create new deployment by calling the create procedure directly
        try {
          // Generate secure device credentials
          const deviceId = `bridge_${gymId}_${crypto.randomBytes(8).toString('hex')}`;
          const deviceKey = crypto.randomBytes(32).toString('hex');

          // Get or create pair code
          const gym = await prisma.gym.findUnique({
            where: { id: gymId },
            select: { pairCode: true }
          });

          let pairCode = gym?.pairCode;
          if (!pairCode) {
            pairCode = crypto.randomBytes(4).toString('hex').toUpperCase();
            await prisma.gym.update({
              where: { id: gymId },
              data: { pairCode }
            });
          }

          // Create bridge deployment record
          deployment = await prisma.bridgeDeployment.create({
            data: {
              gymId,
              deviceId,
              deviceKey,
              pairCode,
              status: 'pending',
              platform: platform || 'windows',
              version: '1.1.0'
            }
          });
        } catch (error) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to create bridge deployment"
          });
        }
      }

      if (!deployment) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create bridge deployment"
        });
      }

      // Generate installation URL with embedded configuration
      const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://repset.onezy.in';
      const installerUrl = `${baseUrl}/api/bridge/install?format=${format}&gymId=${gymId}&deploymentId=${deployment.id}`;

      // Generate platform-specific installation command
      let installCommand = '';
      let downloadUrl = '';

      switch (format) {
        case 'powershell':
          // Use the fixed installer directly from GitHub for PowerShell with proper parameter syntax
          const directInstallerUrl = 'https://raw.githubusercontent.com/MAnishSingh13275/repset_bridge/main/repset-final-installer.ps1';
          installCommand = `$script = iwr '${directInstallerUrl}'; & ([scriptblock]::Create($script.Content)) -PairCode "${deployment.pairCode}"`;
          downloadUrl = directInstallerUrl;
          break;

        case 'batch':
          downloadUrl = `${installerUrl}`;
          installCommand = 'Download and run the .bat file as Administrator';
          break;

        case 'docker':
          installCommand = `docker run -d --name gym-bridge-${gymId.slice(0, 8)} \\
  -e GYM_ID=${gymId} \\
  -e DEVICE_ID=${deployment.deviceId} \\
  -e DEVICE_KEY=${deployment.deviceKey} \\
  -e PAIR_CODE=${deployment.pairCode} \\
  --network host --restart unless-stopped \\
  repset/gym-bridge:latest`;
          break;

        case 'systemd':
          installCommand = `curl -sSL ${installerUrl} | sudo bash`;
          downloadUrl = installerUrl;
          break;

        default:
          installCommand = `Download from: ${installerUrl}`;
          downloadUrl = installerUrl;
      }

      return {
        success: true,
        installer: {
          format,
          platform: platform || 'windows',
          command: installCommand,
          downloadUrl,
          deploymentId: deployment.id,
          pairCode: deployment.pairCode
        }
      };
    }),

  // Get connected devices for a bridge deployment
  getConnectedDevices: protectedProcedure
    .input(z.object({ gymId: z.string() }))
    .query(async ({ input, ctx }) => {
      const deployment = await prisma.bridgeDeployment.findFirst({
        where: {
          gymId: input.gymId,
        },
        include: {
          devices: {
            orderBy: { lastSeen: 'desc' }
          }
        }
      });

      if (!deployment) {
        return { devices: [] };
      }

      return {
        devices: deployment.devices.map(device => ({
          id: device.id,
          type: device.deviceType,
          model: device.deviceModel,
          ipAddress: device.ipAddress,
          port: device.port,
          status: device.status,
          lastSeen: device.lastSeen,
          firmwareVersion: device.firmwareVersion,
          capabilities: device.capabilities
        }))
      };
    }),

  // Bridge heartbeat endpoint (called by bridge software)
  bridgeHeartbeat: publicProcedure
    .input(z.object({
      deviceId: z.string(),
      status: z.object({
        version: z.string(),
        uptime: z.number(),
        connectedDevices: z.number(),
        lastEventTime: z.string().optional(),
        systemInfo: z.object({
          platform: z.string(),
          arch: z.string(),
          memory: z.number(),
          cpu: z.number()
        }).optional()
      })
    }))
    .mutation(async ({ input }) => {
      const { deviceId, status } = input;

      // Update deployment status
      await prisma.bridgeDeployment.update({
        where: { deviceId },
        data: {
          status: 'active',
          lastHeartbeat: new Date(),
          version: status.version,
          systemInfo: status.systemInfo as any
        }
      });

      // Return any pending configuration updates
      const deployment = await prisma.bridgeDeployment.findUnique({
        where: { deviceId },
        include: { gym: true }
      });

      if (!deployment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Bridge deployment not found"
        });
      }

      return {
        success: true,
        configuration: {
          gymId: deployment.gymId,
          gymName: deployment.gym.name,
          serverUrl: process.env.NEXT_PUBLIC_APP_URL,
          features: {
            telemetryEnabled: true,
            autoUpdatesEnabled: true,
            analyticsEnabled: true
          }
        }
      };
    }),

  // Remote bridge actions
  remoteBridgeAction: protectedProcedure
    .input(z.object({
      gymId: z.string(),
      action: z.enum(['restart', 'update', 'configure', 'unpair', 'status'])
    }))
    .mutation(async ({ input, ctx }) => {
      const { gymId, action } = input;

      const deployment = await prisma.bridgeDeployment.findFirst({
        where: { gymId }
      });

      if (!deployment) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "No bridge deployment found for this gym"
        });
      }

      // In a real implementation, you would send commands to the bridge via WebSocket
      // or a message queue. For now, we'll just log the action.

      switch (action) {
        case 'restart':
          // Send restart command to bridge
          await prisma.bridgeDeployment.update({
            where: { id: deployment.id },
            data: {
              pendingActions: { restart: true },
              updatedAt: new Date()
            }
          });
          break;

        case 'update':
          // Trigger bridge update
          await prisma.bridgeDeployment.update({
            where: { id: deployment.id },
            data: {
              pendingActions: { update: true },
              updatedAt: new Date()
            }
          });
          break;

        case 'unpair':
          // Unpair the bridge
          await prisma.bridgeDeployment.update({
            where: { id: deployment.id },
            data: {
              status: 'pending',
              pairCode: crypto.randomBytes(4).toString('hex').toUpperCase(),
              updatedAt: new Date()
            }
          });
          break;
      }

      return {
        success: true,
        message: `${action} command sent to bridge`,
        action,
        deploymentId: deployment.id
      };
    }),

  // Get bridge analytics
  getBridgeAnalytics: protectedProcedure
    .input(z.object({
      gymId: z.string(),
      timeRange: z.enum(['1h', '24h', '7d', '30d']).optional().default('24h')
    }))
    .query(async ({ input }) => {
      const { gymId, timeRange } = input;

      // Calculate time range
      const now = new Date();
      let startTime = new Date();

      switch (timeRange) {
        case '1h':
          startTime = new Date(now.getTime() - 60 * 60 * 1000);
          break;
        case '24h':
          startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case '7d':
          startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case '30d':
          startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
      }

      const deployment = await prisma.bridgeDeployment.findFirst({
        where: { gymId },
        include: {
          events: {
            where: {
              timestamp: {
                gte: startTime
              }
            },
            orderBy: { timestamp: 'desc' }
          },
          devices: true
        }
      });

      if (!deployment) {
        return null;
      }

      // Calculate analytics
      const totalEvents = deployment.events.length;
      const successfulEvents = deployment.events.filter(e => e.status === 'success').length;
      const failedEvents = deployment.events.filter(e => e.status === 'failed').length;
      const duplicateEvents = deployment.events.filter(e => e.status === 'duplicate').length;

      const uniqueUsers = new Set(deployment.events.map(e => e.userId)).size;
      const connectedDevices = deployment.devices.filter(d => d.status === 'CONNECTED').length;

      return {
        deployment: {
          id: deployment.id,
          status: deployment.status,
          lastHeartbeat: deployment.lastHeartbeat,
          version: deployment.version
        },
        analytics: {
          totalEvents,
          successfulEvents,
          failedEvents,
          duplicateEvents,
          successRate: totalEvents > 0 ? (successfulEvents / totalEvents) * 100 : 0,
          uniqueUsers,
          connectedDevices,
          totalDevices: deployment.devices.length
        },
        recentEvents: deployment.events.slice(0, 10).map(event => ({
          id: event.id,
          type: event.eventType,
          userId: event.userId,
          timestamp: event.timestamp,
          status: event.status
        }))
      };
    })
});

// Helper function to generate secure credentials
function generateSecureDeviceId(): string {
  return `bridge_${crypto.randomBytes(16).toString('hex')}`;
}

function generateSecureApiKey(gymId: string, deviceId: string): string {
  return crypto
    .createHmac('sha256', process.env.BRIDGE_SIGNING_SECRET || 'default-secret')
    .update(`${gymId}:${deviceId}:${Date.now()}`)
    .digest('hex');
}