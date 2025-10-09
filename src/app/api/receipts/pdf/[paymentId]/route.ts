import { getAuth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../db";
import { createPDFGenerationService } from "../../../../../server/services/platform/pdfGenerationService";

export async function GET(
    request: NextRequest,
    { params }: { params: { paymentId: string } }
) {
    try {
        // Authenticate user
        const { userId } = getAuth(request);
        if (!userId) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        // Get user from database
        const user = await prisma.user.findUnique({
            where: { clerkId: userId },
        });

        if (!user) {
            return NextResponse.json(
                { error: "User not found" },
                { status: 404 }
            );
        }

        const { paymentId } = params;

        // Verify user owns this payment
        const payment = await prisma.payment.findFirst({
            where: {
                id: paymentId,
                userId: user.id,
            },
        });

        if (!payment) {
            return NextResponse.json(
                { error: "Payment not found" },
                { status: 404 }
            );
        }

        // Generate receipt PDF
        const pdfService = createPDFGenerationService(prisma);
        const pdfResult = await pdfService.generateReceiptPDF(paymentId);

        // In production, you would return the actual PDF file as a blob
        // For now, return the PDF URL
        return NextResponse.json({
            success: true,
            pdfUrl: pdfResult.pdfUrl,
            receiptNumber: payment.receiptNumber || payment.id,
        });

    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to generate/serve receipt PDF:", error);
        return NextResponse.json(
            { error: "Failed to generate receipt PDF" },
            { status: 500 }
        );
    }
}

// Handle OPTIONS for CORS
export async function OPTIONS() {
    return new NextResponse(null, {
        status: 200,
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
    });
}