import { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/db';

interface HeartbeatRequest {
  device_id: string;
  device_key: string;
  status: {
    version: string;
    uptime: number;
    connected_devices: number;
    last_event_time?: string;
    system_info?: {
      platform: string;
      arch: string;
      memory: number;
      cpu: number;
    };
  };
}

interface HeartbeatResponse {
  success: boolean;
  configuration?: {
    gym_id: string;
    gym_name: string;
    server_url: string;
    features: {
      telemetry_enabled: boolean;
      auto_updates_enabled: boolean;
      analytics_enabled: boolean;
    };
  };
  error?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<HeartbeatResponse>
) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed. Use POST.'
    });
  }

  try {
    const { device_id, device_key, status }: HeartbeatRequest = req.body;

    if (!device_id || !device_key) {
      return res.status(400).json({
        success: false,
        error: 'device_id and device_key are required'
      });
    }

    // Find and verify the bridge deployment
    const deployment = await prisma.bridgeDeployment.findUnique({
      where: { deviceId: device_id },
      include: { gym: true }
    });

    if (!deployment) {
      return res.status(404).json({
        success: false,
        error: 'Bridge deployment not found'
      });
    }

    // Verify device key
    if (deployment.deviceKey !== device_key) {
      return res.status(401).json({
        success: false,
        error: 'Invalid device key'
      });
    }

    // Update deployment status and heartbeat
    await prisma.bridgeDeployment.update({
      where: { deviceId: device_id },
      data: {
        status: 'active',
        lastHeartbeat: new Date(),
        version: status.version,
        systemInfo: status.system_info as any
      }
    });

    // Return configuration
    return res.status(200).json({
      success: true,
      configuration: {
        gym_id: deployment.gymId,
        gym_name: deployment.gym.name,
        server_url: process.env.NEXT_PUBLIC_APP_URL || 'https://repset.onezy.in',
        features: {
          telemetry_enabled: true,
          auto_updates_enabled: true,
          analytics_enabled: true
        }
      }
    });

  } catch (error) {
    console.error('Bridge heartbeat error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error during heartbeat'
    });
  }
}