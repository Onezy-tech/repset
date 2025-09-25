import { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/db';
import crypto from 'crypto';

interface PairRequest {
  pair_code: string;
  device_info?: {
    platform?: string;
    arch?: string;
    version?: string;
  };
}

interface PairResponse {
  success: boolean;
  device_id?: string;
  device_key?: string;
  gym_id?: string;
  gym_name?: string;
  server_url?: string;
  error?: string;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<PairResponse>
) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      error: 'Method not allowed. Use POST.'
    });
  }

  try {
    const { pair_code, device_info }: PairRequest = req.body;

    if (!pair_code) {
      return res.status(400).json({
        success: false,
        error: 'pair_code is required'
      });
    }

    // Clean up the pair code format (remove dashes and handle different formats)
    let cleanPairCode = pair_code.replace(/[-\s]/g, '').toUpperCase();
    
    // Handle different pair code formats
    if (cleanPairCode.length === 12) {
      // Format: 0A9903C86460 -> 0A99-03C8-6460
      cleanPairCode = cleanPairCode.match(/.{1,4}/g)?.join('-') || cleanPairCode;
    }

    // Find gym with matching pair code
    const gym = await prisma.gym.findFirst({
      where: {
        pairCode: {
          equals: cleanPairCode,
          mode: 'insensitive'
        }
      },
      select: {
        id: true,
        name: true,
        pairCode: true
      }
    });

    if (!gym) {
      return res.status(404).json({
        success: false,
        error: 'Invalid or expired pair code'
      });
    }

    // Check if there's already a bridge deployment for this gym
    let deployment = await prisma.bridgeDeployment.findFirst({
      where: { gymId: gym.id },
      orderBy: { createdAt: 'desc' }
    });

    if (deployment) {
      // If already paired and active, return existing credentials
      if (deployment.status === 'active') {
        return res.status(200).json({
          success: true,
          device_id: deployment.deviceId,
          device_key: deployment.deviceKey,
          gym_id: gym.id,
          gym_name: gym.name,
          server_url: process.env.NEXT_PUBLIC_APP_URL || 'https://repset.onezy.in'
        });
      }

      // Update existing deployment
      deployment = await prisma.bridgeDeployment.update({
        where: { id: deployment.id },
        data: {
          status: 'installed',
          installedAt: new Date(),
          lastHeartbeat: new Date(),
          systemInfo: device_info as any
        }
      });
    } else {
      // Create new bridge deployment
      const deviceId = `bridge_${gym.id}_${crypto.randomBytes(8).toString('hex')}`;
      const deviceKey = crypto.randomBytes(32).toString('hex');

      deployment = await prisma.bridgeDeployment.create({
        data: {
          gymId: gym.id,
          deviceId,
          deviceKey,
          pairCode: cleanPairCode,
          status: 'installed',
          installedAt: new Date(),
          lastHeartbeat: new Date(),
          platform: device_info?.platform || 'windows',
          version: device_info?.version || '1.1.0',
          systemInfo: device_info as any
        }
      });
    }

    // Return successful pairing response
    return res.status(200).json({
      success: true,
      device_id: deployment.deviceId,
      device_key: deployment.deviceKey,
      gym_id: gym.id,
      gym_name: gym.name,
      server_url: process.env.NEXT_PUBLIC_APP_URL || 'https://repset.onezy.in'
    });

  } catch (error) {
    console.error('Bridge pairing error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error during pairing'
    });
  }
}