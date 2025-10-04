import { TRPCError } from "@trpc/server";
import * as crypto from "crypto";
import { z } from "zod";
import { prisma } from "../../../db/index";
import { installationCommandGenerator } from "../../../services/installation-command-generator";
import { protectedProcedure, publicProcedure, router } from "../trpc";

// Bridge deployment status enum
export const BridgeStatusEnum = z.enum(['pending', 'installed', 'active', 'offline', 'error']);

// Bridge platform support
export const BridgePlatformEnum = z.enum(['windows', 'linux', 'macos']);

// Installation format options
export const InstallationFormatEnum = z.enum(['powershell', 'batch', 'msi', 'docker', 'systemd', 'deb', 'brew', 'dmg']);

export const bridgeManagementRouter = router({
  // Generate installation command for automated bridge installation
  generateInstallationCommand: protectedProcedure
    .input(z.object({
      gymId: z.string(),
      options: z.object({
        autoStart: z.boolean().default(true),
        enableTelemetry: z.boolean().default(true),
        enableAutoUpdates: z.boolean().default(true)
      }).optional().default({})
    }))
    .mutation(async ({ input, ctx }) => {
      const { gymId, options } = input;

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

      // Use the installation command generator service
      const installationCommand = await installationCommandGenerator.generateCommand(gymId, options);

      return {
        success: true,
        command: {
          id: crypto.randomUUID(), // Generate a temporary ID for the response
          powershellCommand: installationCommand.command,
          expiresAt: installationCommand.expiresAt,
          gymId: installationCommand.gymId,
          pairCode: installationCommand.pairCode
        },
        message: "Installation command generated successfully"
      };
    }),

  // Validate installation command (called by PowerShell installer)
  validateInstallationCommand: publicProcedure
    .input(z.object({
      pairCode: z.string(),
      signature: z.string(),
      nonce: z.string(),
      gymId: z.string(),
      expiresAt: z.string(),
      platformEndpoint: z.string(),
      ipAddress: z.string().optional(),
      userAgent: z.string().optional()
    }))
    .mutation(async ({ input }) => {
      // Use the installation command generator service
      const result = await installationCommandGenerator.validateInstallationCommand(input);

      if (!result.success) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: result.message
        });
      }

      return {
        success: result.success,
        bridgeConfig: result.bridgeConfig,
        message: result.message
      };
    }),

  // Log installation progress (called by PowerShell installer)
  logInstallationProgress: publicProcedure
    .input(z.object({
      nonce: z.string(),
      step: z.enum(['VALIDATION', 'PREREQUISITES', 'DOWNLOAD', 'INSTALLATION', 'CONFIGURATION', 'SERVICE_SETUP', 'CONNECTION_TEST']),
      status: z.enum(['STARTED', 'COMPLETED', 'FAILED']),
      message: z.string(),
      errorDetails: z.string().optional(),
      systemInfo: z.object({
        os: z.string(),
        powershellVersion: z.string(),
        dotnetVersion: z.string().optional(),
        architecture: z.string()
      }).optional()
    }))
    .mutation(async ({ input }) => {
      try {
        // Find the installation command
        const installationCommand = await prisma.installationCommand.findFirst({
          where: {
            nonce: input.nonce
          }
        });

        if (!installationCommand) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Installation command not found"
          });
        }

        // Create installation log entry
        await prisma.installationLog.create({
          data: {
            installationCommandId: installationCommand.id,
            gymId: installationCommand.gymId,
            step: input.step,
            status: input.status,
            message: input.message,
            errorDetails: input.errorDetails,
            systemInfo: input.systemInfo as any
          }
        });

        return {
          success: true,
          message: "Installation progress logged successfully"
        };

      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to log installation progress"
        });
      }
    }),

  // Get installation command status and logs
  getInstallationCommandStatus: protectedProcedure
    .input(z.object({
      gymId: z.string(),
      commandId: z.string().optional()
    }))
    .query(async ({ input, ctx }) => {
      const { gymId, commandId } = input;

      // Verify gym access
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

      // Get installation commands for this gym
      const whereClause: any = { gymId };
      if (commandId) {
        whereClause.id = commandId;
      }

      const commands = await prisma.installationCommand.findMany({
        where: whereClause,
        include: {
          logs: {
            orderBy: { timestamp: 'desc' }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: commandId ? 1 : 10 // Limit to recent commands if not specific
      });

      return {
        commands: commands.map(cmd => ({
          id: cmd.id,
          status: cmd.status,
          createdAt: cmd.createdAt,
          expiresAt: cmd.expiresAt,
          usedAt: cmd.usedAt,
          ipAddress: cmd.ipAddress,
          userAgent: cmd.userAgent,
          logs: cmd.logs.map(log => ({
            id: log.id,
            step: log.step,
            status: log.status,
            message: log.message,
            errorDetails: log.errorDetails,
            systemInfo: log.systemInfo,
            timestamp: log.timestamp
          }))
        }))
      };
    }),

  // Revoke installation command
  revokeInstallationCommand: protectedProcedure
    .input(z.object({
      commandId: z.string()
    }))
    .mutation(async ({ input, ctx }) => {
      const { commandId } = input;

      // Verify user access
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

      // Find the command and verify gym access
      const command = await prisma.installationCommand.findUnique({
        where: { id: commandId },
        include: {
          gym: {
            include: {
              creator: true,
              admins: true,
              userRoles: {
                where: { userId: dbUser.id }
              }
            }
          }
        }
      });

      if (!command) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Installation command not found"
        });
      }

      // Check access
      const hasAccess = command.gym.creator.userId === dbUser.id ||
        command.gym.admins.some(admin => admin.userId === dbUser.id) ||
        command.gym.userRoles.some(role => role.role === 'ADMIN');

      if (!hasAccess) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Access denied to this installation command"
        });
      }

      // Revoke the command
      await prisma.installationCommand.update({
        where: { id: commandId },
        data: {
          status: 'REVOKED',
          updatedAt: new Date()
        }
      });

      return {
        success: true,
        message: "Installation command revoked successfully"
      };
    }),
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

      // Get active pair code from new PairCode table
      const activePairCode = await ctx.prisma.pairCode.findFirst({
        where: {
          gymId: gym.id,
          used: false,
          expiresAt: { gt: new Date() }
        },
        orderBy: { createdAt: 'desc' }
      });

      return {
        deployment,
        gym: {
          id: gym.id,
          name: gym.name,
          pairCode: activePairCode?.code || null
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
            status: deployment.status
          },
          message: "Using existing bridge deployment"
        };
      }

      // Generate secure device credentials for new deployment
      const deviceId = `bridge_${gymId}_${crypto.randomBytes(8).toString('hex')}`;
      const deviceKey = crypto.randomBytes(32).toString('hex');

      // Get or create pair code using the new PairCode table
      let activePairCode = await prisma.pairCode.findFirst({
        where: {
          gymId: gymId,
          used: false,
          expiresAt: { gt: new Date() }
        },
        orderBy: { createdAt: 'desc' }
      });

      let pairCode: string;
      if (!activePairCode) {
        // Generate new pair code if none exists
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let code = '';

        for (let i = 0; i < 12; i++) {
          if (i > 0 && i % 4 === 0) code += '-';
          code += chars.charAt(Math.floor(Math.random() * chars.length));
        }

        const expiresAt = new Date(Date.now() + (30 * 60 * 1000)); // 30 minutes

        activePairCode = await prisma.pairCode.create({
          data: {
            code: code,
            gymId: gymId,
            expiresAt: expiresAt
          }
        });
      }

      pairCode = activePairCode.code;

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

          // Get or create pair code using the new PairCode table
          let activePairCode = await prisma.pairCode.findFirst({
            where: {
              gymId: gymId,
              used: false,
              expiresAt: { gt: new Date() }
            },
            orderBy: { createdAt: 'desc' }
          });

          let pairCode: string;
          if (!activePairCode) {
            // Generate new pair code if none exists
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
            let code = '';

            for (let i = 0; i < 12; i++) {
              if (i > 0 && i % 4 === 0) code += '-';
              code += chars.charAt(Math.floor(Math.random() * chars.length));
            }

            const expiresAt = new Date(Date.now() + (30 * 60 * 1000)); // 30 minutes

            activePairCode = await prisma.pairCode.create({
              data: {
                code: code,
                gymId: gymId,
                expiresAt: expiresAt
              }
            });
          }

          pairCode = activePairCode.code;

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
          // Use working simple installer with device credentials for zero-friction installation
          const workingInstallerUrl = 'https://raw.githubusercontent.com/MAnishSingh13275/repset_bridge/main/simple-repset-installer.ps1';
          installCommand = `Invoke-Expression "& {$(Invoke-RestMethod '${workingInstallerUrl}')} -PairCode '${pairCode}' -DeviceId '${deployment.deviceId}' -DeviceKey '${deployment.deviceKey}'"`;
          downloadUrl = workingInstallerUrl;
          break;

        case 'batch':
          downloadUrl = installerUrl;
          installCommand = 'Download and run the .bat file as Administrator';
          break;

        case 'docker':
          installCommand = `docker run -d --name gym-bridge-${gymId.slice(0, 8)} ` +
            `-e GYM_ID=${gymId} ` +
            `-e DEVICE_ID=${deployment.deviceId} ` +
            `-e DEVICE_KEY=${deployment.deviceKey} ` +
            `-e PAIR_CODE=${pairCode} ` +
            `--network host --restart unless-stopped ` +
            `repset/gym-bridge:latest`;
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
          pairCode: pairCode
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

  // Receive installation telemetry data (called by PowerShell installer)
  logInstallationTelemetry: publicProcedure
    .input(z.object({
      eventType: z.string(),
      installationId: z.string(),
      gymId: z.string(),
      timestamp: z.string(),
      data: z.record(z.any()),
      critical: z.boolean().optional().default(false)
    }))
    .mutation(async ({ input }) => {
      try {
        const { eventType, installationId, gymId, timestamp, data, critical } = input;

        // Find the installation command to associate telemetry
        const installationCommand = await prisma.installationCommand.findFirst({
          where: {
            gymId: gymId,
            status: { in: ['ACTIVE', 'USED'] }
          },
          orderBy: { createdAt: 'desc' }
        });

        // Create telemetry record
        await prisma.installationTelemetry.create({
          data: {
            installationCommandId: installationCommand?.id,
            installationId: installationId,
            gymId: gymId,
            eventType: eventType,
            timestamp: new Date(timestamp),
            data: data as any,
            critical: critical
          }
        });

        // Update installation metrics if this is a summary event
        if (eventType === 'InstallationSummary') {
          await updateInstallationMetrics(installationId, gymId, data);
        }

        return {
          success: true,
          message: "Telemetry data recorded successfully"
        };

      } catch (error) {
        console.error('Failed to log installation telemetry:', error);

        // Don't throw error to avoid breaking installation process
        return {
          success: false,
          message: "Failed to record telemetry data"
        };
      }
    }),

  // Receive installation progress updates (called by PowerShell installer)
  logInstallationProgressUpdate: publicProcedure
    .input(z.object({
      installationId: z.string(),
      gymId: z.string(),
      timestamp: z.string(),
      step: z.string(),
      stepNumber: z.number(),
      totalSteps: z.number(),
      status: z.string(),
      percentComplete: z.number(),
      subStep: z.string().optional(),
      subStepNumber: z.number().optional(),
      totalSubSteps: z.number().optional()
    }))
    .mutation(async ({ input }) => {
      try {
        const progressData = {
          installationId: input.installationId,
          gymId: input.gymId,
          timestamp: new Date(input.timestamp),
          step: input.step,
          stepNumber: input.stepNumber,
          totalSteps: input.totalSteps,
          status: input.status,
          percentComplete: input.percentComplete,
          subStep: input.subStep,
          subStepNumber: input.subStepNumber,
          totalSubSteps: input.totalSubSteps
        };

        // Store progress update
        await prisma.installationProgress.create({
          data: progressData
        });

        return {
          success: true,
          message: "Progress update recorded successfully"
        };

      } catch (error) {
        console.error('Failed to log installation progress:', error);

        return {
          success: false,
          message: "Failed to record progress update"
        };
      }
    }),

  // Get installation analytics for dashboard
  getInstallationAnalytics: protectedProcedure
    .input(z.object({
      gymId: z.string().optional(),
      timeRange: z.enum(['1h', '24h', '7d', '30d']).optional().default('24h'),
      includeSystemInfo: z.boolean().optional().default(false)
    }))
    .query(async ({ input, ctx }) => {
      const { gymId, timeRange, includeSystemInfo } = input;

      // Verify user access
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

      // Build where clause for gym access
      const whereClause: any = {
        timestamp: { gte: startTime }
      };

      if (gymId) {
        // Verify gym access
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

        whereClause.gymId = gymId;
      } else {
        // Get all gyms user has access to
        const accessibleGyms = await prisma.gym.findMany({
          where: {
            OR: [
              { creator: { userId: dbUser.id } },
              { admins: { some: { userId: dbUser.id } } },
              { userRoles: { some: { userId: dbUser.id, role: { in: ['ADMIN', 'STAFF'] } } } }
            ]
          },
          select: { id: true }
        });

        whereClause.gymId = { in: accessibleGyms.map(g => g.id) };
      }

      // Get installation telemetry data
      const telemetryData = await prisma.installationTelemetry.findMany({
        where: whereClause,
        include: {
          installationCommand: {
            select: {
              id: true,
              status: true,
              createdAt: true,
              usedAt: true
            }
          }
        },
        orderBy: { timestamp: 'desc' }
      });

      // Get installation progress data
      const progressData = await prisma.installationProgress.findMany({
        where: whereClause,
        orderBy: { timestamp: 'desc' }
      });

      // Calculate analytics
      const analytics = calculateInstallationAnalytics(telemetryData, progressData, includeSystemInfo);

      return analytics;
    }),

  // Get installation performance metrics
  getInstallationPerformanceMetrics: protectedProcedure
    .input(z.object({
      gymId: z.string().optional(),
      timeRange: z.enum(['1h', '24h', '7d', '30d']).optional().default('24h')
    }))
    .query(async ({ input, ctx }) => {
      const { gymId, timeRange } = input;

      // Verify user access (similar to above)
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

      // Get performance-related telemetry
      const performanceData = await prisma.installationTelemetry.findMany({
        where: {
          timestamp: { gte: startTime },
          gymId: gymId,
          eventType: { in: ['StepPerformance', 'DownloadMetrics', 'RetryAttempt', 'InstallationSummary'] }
        },
        orderBy: { timestamp: 'desc' }
      });

      // Calculate performance metrics
      const metrics = calculatePerformanceMetrics(performanceData);

      return metrics;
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

// Helper function to update installation metrics
async function updateInstallationMetrics(installationId: string, gymId: string, summaryData: any) {
  try {
    // Extract metrics from summary data
    const success = summaryData.Success || false;
    const totalDuration = summaryData.TotalDuration || 0;
    const errorCode = summaryData.ErrorCode || 0;
    const systemInfo = summaryData.SystemInfo || {};
    const performanceMetrics = summaryData.PerformanceMetrics || {};
    const installationMetrics = summaryData.InstallationMetrics || {};

    // Create or update installation metrics record
    await prisma.installationMetrics.upsert({
      where: {
        installationId: installationId
      },
      update: {
        success: success,
        totalDuration: totalDuration,
        errorCode: errorCode,
        systemInfo: systemInfo as any,
        performanceMetrics: performanceMetrics as any,
        installationMetrics: installationMetrics as any,
        updatedAt: new Date()
      },
      create: {
        installationId: installationId,
        gymId: gymId,
        success: success,
        totalDuration: totalDuration,
        errorCode: errorCode,
        systemInfo: systemInfo as any,
        performanceMetrics: performanceMetrics as any,
        installationMetrics: installationMetrics as any
      }
    });

  } catch (error) {
    console.error('Failed to update installation metrics:', error);
  }
}

// Helper function to calculate installation analytics
function calculateInstallationAnalytics(telemetryData: any[], progressData: any[], includeSystemInfo: boolean = false) {
  const analytics = {
    summary: {
      totalInstallations: 0,
      successfulInstallations: 0,
      failedInstallations: 0,
      successRate: 0,
      averageDuration: 0,
      totalErrors: 0,
      totalWarnings: 0
    },
    stepAnalytics: {} as Record<string, any>,
    errorAnalytics: {
      errorsByCategory: {} as Record<string, number>,
      errorsByStep: {} as Record<string, number>,
      commonErrors: [] as any[]
    },
    performanceAnalytics: {
      averageStepDurations: {} as Record<string, number>,
      downloadMetrics: {
        averageSpeed: 0,
        totalBytesDownloaded: 0,
        averageDuration: 0
      },
      retryAnalytics: {} as Record<string, any>
    },
    systemAnalytics: includeSystemInfo ? {
      operatingSystems: {} as Record<string, number>,
      powershellVersions: {} as Record<string, number>,
      architectures: {} as Record<string, number>,
      networkConfigurations: {} as Record<string, number>
    } : undefined,
    timeSeriesData: [] as any[]
  };

  // Group telemetry data by installation ID
  const installationGroups = telemetryData.reduce((groups, item) => {
    const installationId = item.installationId;
    if (!groups[installationId]) {
      groups[installationId] = [];
    }
    groups[installationId].push(item);
    return groups;
  }, {} as Record<string, any[]>);

  // Process each installation
  Object.entries(installationGroups).forEach(([installationId, events]) => {
    const summaryEvent = (events as any[]).find((e: any) => e.eventType === 'InstallationSummary');

    if (summaryEvent) {
      analytics.summary.totalInstallations++;

      const summaryData = summaryEvent.data;
      if (summaryData.Success) {
        analytics.summary.successfulInstallations++;
      } else {
        analytics.summary.failedInstallations++;
      }

      if (summaryData.TotalDuration) {
        analytics.summary.averageDuration += summaryData.TotalDuration;
      }

      // Process system info if requested
      if (includeSystemInfo && summaryData.SystemInfo) {
        const systemInfo = summaryData.SystemInfo;

        // OS distribution
        if (systemInfo.OSVersion) {
          const osKey = systemInfo.OSVersion.split(' ')[0] || 'Unknown';
          analytics.systemAnalytics!.operatingSystems[osKey] = (analytics.systemAnalytics!.operatingSystems[osKey] || 0) + 1;
        }

        // PowerShell versions
        if (systemInfo.PowerShellVersion) {
          const psVersion = systemInfo.PowerShellVersion.split('.')[0] || 'Unknown';
          analytics.systemAnalytics!.powershellVersions[psVersion] = (analytics.systemAnalytics!.powershellVersions[psVersion] || 0) + 1;
        }

        // Architecture distribution
        if (systemInfo.OSArchitecture) {
          analytics.systemAnalytics!.architectures[systemInfo.OSArchitecture] = (analytics.systemAnalytics!.architectures[systemInfo.OSArchitecture] || 0) + 1;
        }
      }
    }

    // Process error events
    const errorEvents = (events as any[]).filter((e: any) => e.eventType === 'InstallationError');
    errorEvents.forEach((errorEvent: any) => {
      analytics.summary.totalErrors++;

      const errorData = errorEvent.data;
      if (errorData.Category) {
        analytics.errorAnalytics.errorsByCategory[errorData.Category] = (analytics.errorAnalytics.errorsByCategory[errorData.Category] || 0) + 1;
      }

      if (errorData.StepName) {
        analytics.errorAnalytics.errorsByStep[errorData.StepName] = (analytics.errorAnalytics.errorsByStep[errorData.StepName] || 0) + 1;
      }
    });

    // Process performance events
    const performanceEvents = (events as any[]).filter((e: any) => e.eventType === 'StepPerformance');
    performanceEvents.forEach((perfEvent: any) => {
      const perfData = perfEvent.data;
      if (perfData.StepName && perfData.Duration) {
        if (!analytics.performanceAnalytics.averageStepDurations[perfData.StepName]) {
          analytics.performanceAnalytics.averageStepDurations[perfData.StepName] = [] as any;
        }
        const stepDurations = analytics.performanceAnalytics.averageStepDurations[perfData.StepName] as unknown as any[];
        stepDurations.push(perfData.Duration);
      }
    });

    // Process download metrics
    const downloadEvents = (events as any[]).filter((e: any) => e.eventType === 'DownloadMetrics');
    downloadEvents.forEach((downloadEvent: any) => {
      const downloadData = downloadEvent.data;
      if (downloadData.DownloadSpeed) {
        analytics.performanceAnalytics.downloadMetrics.averageSpeed += downloadData.DownloadSpeed;
      }
      if (downloadData.BytesDownloaded) {
        analytics.performanceAnalytics.downloadMetrics.totalBytesDownloaded += downloadData.BytesDownloaded;
      }
      if (downloadData.DurationSeconds) {
        analytics.performanceAnalytics.downloadMetrics.averageDuration += downloadData.DurationSeconds;
      }
    });
  });

  // Calculate averages and rates
  if (analytics.summary.totalInstallations > 0) {
    analytics.summary.successRate = (analytics.summary.successfulInstallations / analytics.summary.totalInstallations) * 100;
    analytics.summary.averageDuration = analytics.summary.averageDuration / analytics.summary.totalInstallations;
  }

  // Calculate average step durations
  Object.keys(analytics.performanceAnalytics.averageStepDurations).forEach(stepName => {
    const durations = analytics.performanceAnalytics.averageStepDurations[stepName] as unknown as any[];
    if (durations && durations.length > 0) {
      analytics.performanceAnalytics.averageStepDurations[stepName] = durations.reduce((sum: number, duration: number) => sum + duration, 0) / durations.length;
    }
  });

  // Calculate download averages
  const downloadEventCount = telemetryData.filter(e => e.eventType === 'DownloadMetrics').length;
  if (downloadEventCount > 0) {
    analytics.performanceAnalytics.downloadMetrics.averageSpeed = analytics.performanceAnalytics.downloadMetrics.averageSpeed / downloadEventCount;
    analytics.performanceAnalytics.downloadMetrics.averageDuration = analytics.performanceAnalytics.downloadMetrics.averageDuration / downloadEventCount;
  }

  // Generate time series data for charts
  const timeSeriesMap = new Map<string, any>();
  telemetryData.forEach(event => {
    const dateKey = event.timestamp.toISOString().split('T')[0]; // Group by date
    if (!timeSeriesMap.has(dateKey)) {
      timeSeriesMap.set(dateKey, {
        date: dateKey,
        installations: 0,
        successes: 0,
        failures: 0,
        errors: 0
      });
    }

    const dayData = timeSeriesMap.get(dateKey);
    if (event.eventType === 'InstallationSummary') {
      dayData.installations++;
      if (event.data.Success) {
        dayData.successes++;
      } else {
        dayData.failures++;
      }
    } else if (event.eventType === 'InstallationError') {
      dayData.errors++;
    }
  });

  analytics.timeSeriesData = Array.from(timeSeriesMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  // Find common errors
  analytics.errorAnalytics.commonErrors = Object.entries(analytics.errorAnalytics.errorsByCategory)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return analytics;
}

// Helper function to calculate performance metrics
function calculatePerformanceMetrics(performanceData: any[]) {
  const metrics = {
    stepPerformance: {} as Record<string, any>,
    downloadPerformance: {
      averageSpeed: 0,
      totalBytes: 0,
      averageDuration: 0,
      successRate: 0
    },
    retryAnalytics: {} as Record<string, any>,
    overallPerformance: {
      averageInstallationTime: 0,
      fastestInstallation: Number.MAX_VALUE,
      slowestInstallation: 0,
      performanceDistribution: {
        fast: 0,    // < 5 minutes
        normal: 0,  // 5-15 minutes
        slow: 0     // > 15 minutes
      }
    }
  };

  // Process step performance data
  const stepPerformanceEvents = performanceData.filter(e => e.eventType === 'StepPerformance');
  stepPerformanceEvents.forEach(event => {
    const data = event.data;
    if (data.StepName) {
      if (!metrics.stepPerformance[data.StepName]) {
        metrics.stepPerformance[data.StepName] = {
          totalDuration: 0,
          count: 0,
          averageDuration: 0,
          minDuration: Number.MAX_VALUE,
          maxDuration: 0,
          successCount: 0,
          failureCount: 0
        };
      }

      const stepMetrics = metrics.stepPerformance[data.StepName];
      stepMetrics.totalDuration += data.Duration || 0;
      stepMetrics.count++;
      stepMetrics.minDuration = Math.min(stepMetrics.minDuration, data.Duration || 0);
      stepMetrics.maxDuration = Math.max(stepMetrics.maxDuration, data.Duration || 0);

      if (data.Status === 'Completed') {
        stepMetrics.successCount++;
      } else {
        stepMetrics.failureCount++;
      }
    }
  });

  // Calculate step averages
  Object.keys(metrics.stepPerformance).forEach(stepName => {
    const stepMetrics = metrics.stepPerformance[stepName];
    if (stepMetrics.count > 0) {
      stepMetrics.averageDuration = stepMetrics.totalDuration / stepMetrics.count;
    }
  });

  // Process download performance data
  const downloadEvents = performanceData.filter(e => e.eventType === 'DownloadMetrics');
  let totalDownloadSpeed = 0;
  let totalDownloadDuration = 0;
  let successfulDownloads = 0;

  downloadEvents.forEach(event => {
    const data = event.data;
    if (data.DownloadSpeed) {
      totalDownloadSpeed += data.DownloadSpeed;
    }
    if (data.DurationSeconds) {
      totalDownloadDuration += data.DurationSeconds;
    }
    if (data.BytesDownloaded) {
      metrics.downloadPerformance.totalBytes += data.BytesDownloaded;
    }
    if (data.Status === 'Success') {
      successfulDownloads++;
    }
  });

  if (downloadEvents.length > 0) {
    metrics.downloadPerformance.averageSpeed = totalDownloadSpeed / downloadEvents.length;
    metrics.downloadPerformance.averageDuration = totalDownloadDuration / downloadEvents.length;
    metrics.downloadPerformance.successRate = (successfulDownloads / downloadEvents.length) * 100;
  }

  // Process installation summary data for overall performance
  const summaryEvents = performanceData.filter(e => e.eventType === 'InstallationSummary');
  let totalInstallationTime = 0;

  summaryEvents.forEach(event => {
    const data = event.data;
    if (data.TotalDuration) {
      const duration = data.TotalDuration;
      totalInstallationTime += duration;

      metrics.overallPerformance.fastestInstallation = Math.min(metrics.overallPerformance.fastestInstallation, duration);
      metrics.overallPerformance.slowestInstallation = Math.max(metrics.overallPerformance.slowestInstallation, duration);

      // Categorize installation speed (in seconds)
      if (duration < 300) { // < 5 minutes
        metrics.overallPerformance.performanceDistribution.fast++;
      } else if (duration < 900) { // 5-15 minutes
        metrics.overallPerformance.performanceDistribution.normal++;
      } else { // > 15 minutes
        metrics.overallPerformance.performanceDistribution.slow++;
      }
    }
  });

  if (summaryEvents.length > 0) {
    metrics.overallPerformance.averageInstallationTime = totalInstallationTime / summaryEvents.length;
  }

  // Process retry analytics
  const retryEvents = performanceData.filter(e => e.eventType === 'RetryAttempt');
  retryEvents.forEach(event => {
    const data = event.data;
    if (data.Operation) {
      if (!metrics.retryAnalytics[data.Operation]) {
        metrics.retryAnalytics[data.Operation] = {
          totalAttempts: 0,
          successfulRetries: 0,
          failedRetries: 0,
          averageRetryDelay: 0,
          maxAttemptsReached: 0
        };
      }

      const retryMetrics = metrics.retryAnalytics[data.Operation];
      retryMetrics.totalAttempts++;

      if (data.AttemptRecord?.Result === 'Success') {
        retryMetrics.successfulRetries++;
      } else if (data.AttemptRecord?.Result === 'Failed') {
        retryMetrics.failedRetries++;
      }

      if (data.AttemptRecord?.DelaySeconds) {
        retryMetrics.averageRetryDelay += data.AttemptRecord.DelaySeconds;
      }
    }
  });

  // Calculate retry averages
  Object.keys(metrics.retryAnalytics).forEach(operation => {
    const retryMetrics = metrics.retryAnalytics[operation];
    if (retryMetrics.totalAttempts > 0) {
      retryMetrics.averageRetryDelay = retryMetrics.averageRetryDelay / retryMetrics.totalAttempts;
    }
  });

  return metrics;
}




