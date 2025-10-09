import { getAuth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../db";
import { createInvoiceService } from "../../../../../server/services/platform/invoiceService";
import { createPDFGenerationService } from "../../../../../server/services/platform/pdfGenerationService";

export async function GET(
    request: NextRequest,
    { params }: { params: { invoiceId: string } }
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

        const { invoiceId } = params;

        // Verify user owns this invoice
        const invoice = await prisma.invoice.findFirst({
            where: {
                id: invoiceId,
                userId: user.id,
            },
            include: {
                user: true,
                payment: true,
                gym: true,
                gymSubscription: {
                    include: {
                        plan: true,
                    },
                },
                platformSubscription: {
                    include: {
                        plan: true,
                    },
                },
            },
        });

        if (!invoice) {
            return NextResponse.json(
                { error: "Invoice not found" },
                { status: 404 }
            );
        }

        // Check if PDF already exists
        if (invoice.pdfUrl && invoice.pdfGeneratedAt) {
            // In production, you would serve the actual PDF file here
            // For now, we'll return the PDF URL
            return NextResponse.json({
                success: true,
                pdfUrl: invoice.pdfUrl,
                invoiceNumber: invoice.invoiceNumber,
            });
        }

        // Generate PDF if it doesn't exist
        const pdfService = createPDFGenerationService(prisma);
        const invoiceService = createInvoiceService(prisma);

        const pdfResult = await pdfService.generateInvoicePDF(invoice as any);

        // Update invoice with PDF URL
        await invoiceService.updateInvoiceStatus(invoiceId, invoice.status, {
            pdfUrl: pdfResult.pdfUrl,
        });

        // In production, you would return the actual PDF file as a blob
        // For now, return the PDF URL
        return NextResponse.json({
            success: true,
            pdfUrl: pdfResult.pdfUrl,
            invoiceNumber: invoice.invoiceNumber,
        });

    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error("Failed to generate/serve invoice PDF:", error);
        return NextResponse.json(
            { error: "Failed to generate invoice PDF" },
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