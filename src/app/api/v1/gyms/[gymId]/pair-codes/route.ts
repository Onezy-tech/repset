import { prisma } from '@/db';
import { NextRequest, NextResponse } from 'next/server';

interface PairCodeGenerationRequest {
    expiryMinutes?: number;
}

// Generate pair code in ABC1-DEF2-GHI3 format
function generatePairCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';

    for (let i = 0; i < 12; i++) {
        if (i > 0 && i % 4 === 0) code += '-';
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return code;
}

export async function POST(
    request: NextRequest,
    { params }: { params: { gymId: string } }
) {
    try {
        const { gymId } = params;
        const body: PairCodeGenerationRequest = await request.json();
        const { expiryMinutes = 30 } = body; // Default 30 minutes

        // Verify gym exists
        const gym = await prisma.gym.findUnique({
            where: { id: gymId },
            select: { id: true, name: true }
        });

        if (!gym) {
            return NextResponse.json({
                error: 'Gym not found'
            }, { status: 404 });
        }

        // Generate unique pair code
        let pairCode: string;
        let attempts = 0;
        const maxAttempts = 10;

        do {
            pairCode = generatePairCode();
            attempts++;

            // Check if code already exists
            const existingCode = await prisma.pairCode.findUnique({
                where: { code: pairCode }
            });

            if (!existingCode) break;

            if (attempts >= maxAttempts) {
                return NextResponse.json({
                    error: 'Failed to generate unique pair code'
                }, { status: 500 });
            }
        } while (true);

        // Calculate expiration time
        const expiresAt = new Date(Date.now() + (expiryMinutes * 60 * 1000));

        // Create pair code record
        const pairCodeRecord = await prisma.pairCode.create({
            data: {
                code: pairCode,
                gymId: gymId,
                expiresAt: expiresAt,
                // TODO: Add createdBy from auth middleware when available
            }
        });

        return NextResponse.json({
            pairCode: pairCode,
            expiresAt: expiresAt,
            expiryMinutes: expiryMinutes
        });

    } catch (error) {
        console.error('Pair code generation error:', error);
        return NextResponse.json({
            error: 'Failed to generate pair code'
        }, { status: 500 });
    }
}