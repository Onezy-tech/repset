import { prisma } from '@/db';
import { logger } from '@/lib/logger';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

// Get users available for fingerprint enrollment
export async function GET(request: NextRequest) {
  try {
    // Extract device authentication from headers
    const deviceId = request.headers.get('X-Device-ID');
    const deviceKey = request.headers.get('X-Device-Key');

    if (!deviceId || !deviceKey) {
      return NextResponse.json({ 
        error: 'Missing device credentials',
        message: 'Device ID and Device Key are required in headers'
      }, { status: 401 });
    }

    // Verify device credentials
    const bridgeDevice = await prisma.bridgeDevice.findUnique({
      where: { deviceId },
      include: { gym: true }
    });

    if (!bridgeDevice || bridgeDevice.deviceKey !== deviceKey) {
      return NextResponse.json({ 
        error: 'Invalid device credentials',
        message: 'Device not found or invalid credentials'
      }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const includeEnrolled = searchParams.get('includeEnrolled') === 'true';

    // Get users who have access to this gym
    const users = await prisma.user.findMany({
      where: {
        userRoles: {
          some: {
            gymId: bridgeDevice.gymId,
            role: { in: ['MEMBER', 'STAFF', 'ADMIN'] }
          }
        },
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } }
          ]
        })
      },
      include: {
        userRoles: {
          where: { gymId: bridgeDevice.gymId },
          select: { role: true }
        },
        fingerprintEnrollments: {
          where: {
            bridgeDeviceId: bridgeDevice.id,
            isActive: true
          },
          select: {
            id: true,
            externalUserId: true,
            fingerIndex: true,
            enrolledAt: true,
            lastUsedAt: true
          }
        }
      },
      orderBy: [
        { name: 'asc' }
      ]
    });

    // Filter out users who already have fingerprints enrolled (unless includeEnrolled is true)
    const filteredUsers = includeEnrolled 
      ? users 
      : users.filter(user => user.fingerprintEnrollments.length === 0);

    return NextResponse.json({
      success: true,
      users: filteredUsers.map(user => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.userRoles[0]?.role,
        fingerprintEnrollments: user.fingerprintEnrollments.map(enrollment => ({
          id: enrollment.id,
          externalUserId: enrollment.externalUserId,
          fingerIndex: enrollment.fingerIndex,
          enrolledAt: enrollment.enrolledAt,
          lastUsedAt: enrollment.lastUsedAt
        })),
        hasFingerprints: user.fingerprintEnrollments.length > 0
      })),
      gym: {
        id: bridgeDevice.gym.id,
        name: bridgeDevice.gym.name
      },
      device: {
        id: bridgeDevice.deviceId,
        hostname: bridgeDevice.hostname
      }
    });

  } catch (error) {
    logger.error('Failed to get users for fingerprint enrollment', error);
    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to get users'
    }, { status: 500 });
  }
}

// Search for a specific user by email or member ID
export async function POST(request: NextRequest) {
  try {
    // Extract device authentication from headers
    const deviceId = request.headers.get('X-Device-ID');
    const deviceKey = request.headers.get('X-Device-Key');

    if (!deviceId || !deviceKey) {
      return NextResponse.json({ 
        error: 'Missing device credentials',
        message: 'Device ID and Device Key are required in headers'
      }, { status: 401 });
    }

    // Verify device credentials
    const bridgeDevice = await prisma.bridgeDevice.findUnique({
      where: { deviceId },
      include: { gym: true }
    });

    if (!bridgeDevice || bridgeDevice.deviceKey !== deviceKey) {
      return NextResponse.json({ 
        error: 'Invalid device credentials',
        message: 'Device not found or invalid credentials'
      }, { status: 403 });
    }

    const searchSchema = z.object({
      query: z.string().min(1),
      searchType: z.enum(['email', 'name', 'id']).default('email')
    });

    const body = await request.json();
    const { query, searchType } = searchSchema.parse(body);

    const whereClause: any = {
      userRoles: {
        some: {
          gymId: bridgeDevice.gymId,
          role: { in: ['MEMBER', 'STAFF', 'ADMIN'] }
        }
      }
    };

    // Add search criteria based on type
    switch (searchType) {
      case 'email':
        whereClause.email = { equals: query, mode: 'insensitive' };
        break;
      case 'name':
        whereClause.name = { contains: query, mode: 'insensitive' };
        break;
      case 'id':
        whereClause.id = query;
        break;
    }

    const user = await prisma.user.findFirst({
      where: whereClause,
      include: {
        userRoles: {
          where: { gymId: bridgeDevice.gymId },
          select: { role: true }
        },
        fingerprintEnrollments: {
          where: {
            bridgeDeviceId: bridgeDevice.id,
            isActive: true
          },
          select: {
            id: true,
            externalUserId: true,
            fingerIndex: true,
            enrolledAt: true,
            lastUsedAt: true,
            quality: true
          }
        }
      }
    });

    if (!user) {
      return NextResponse.json({
        error: 'User not found',
        message: 'No user found with the provided search criteria'
      }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.userRoles[0]?.role,
        fingerprintEnrollments: user.fingerprintEnrollments.map(enrollment => ({
          id: enrollment.id,
          externalUserId: enrollment.externalUserId,
          fingerIndex: enrollment.fingerIndex,
          enrolledAt: enrollment.enrolledAt,
          lastUsedAt: enrollment.lastUsedAt,
          quality: enrollment.quality
        })),
        hasFingerprints: user.fingerprintEnrollments.length > 0,
      }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({
        error: 'Invalid request data',
        details: error.errors
      }, { status: 400 });
    }

    logger.error('Failed to search for user', error);
    return NextResponse.json({
      error: 'Internal server error',
      message: 'Failed to search for user'
    }, { status: 500 });
  }
}