import {  PrismaClient  } from "@/lib/prisma/generated/client";
import { TRPCError } from "@trpc/server";
import { logger } from "../../../lib/logger";
import { InvoiceWithDetails } from "./invoiceService";

export interface PDFGenerationOptions {
    template?: 'standard' | 'detailed';
    includeQRCode?: boolean;
    watermark?: string;
}

export class PDFGenerationService {
    constructor(private prisma: PrismaClient) { }

    /**
     * Generate PDF for invoice
     * This is a placeholder implementation - in production you would use a PDF library like puppeteer, jsPDF, or PDFKit
     */
    async generateInvoicePDF(
        invoice: InvoiceWithDetails,
        options: PDFGenerationOptions = {}
    ): Promise<{
        pdfUrl: string;
        pdfBuffer?: Buffer;
    }> {
        try {
            // In a real implementation, you would:
            // 1. Use a PDF generation library (puppeteer, jsPDF, PDFKit)
            // 2. Create a professional invoice template
            // 3. Upload to cloud storage (AWS S3, Google Cloud Storage)
            // 4. Return the public URL

            // For now, we'll create a mock PDF URL and simulate the process
            const pdfFilename = `invoice-${invoice.invoiceNumber}.pdf`;
            const mockPdfUrl = `${process.env.NEXTAUTH_URL}/api/invoices/pdf/${invoice.id}`;

            // Simulate PDF generation delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            // In production, you would generate actual PDF content here
            const pdfContent = this.generatePDFContent(invoice, options);

            logger.info("Invoice PDF generated", {
                invoiceId: invoice.id,
                invoiceNumber: invoice.invoiceNumber,
                pdfUrl: mockPdfUrl,
            });

            return {
                pdfUrl: mockPdfUrl,
                // pdfBuffer would contain actual PDF data in production
            };
        } catch (error) {
            logger.error("Failed to generate invoice PDF", {
                error,
                invoiceId: invoice.id,
            });
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Failed to generate invoice PDF",
                cause: error,
            });
        }
    }

    /**
     * Generate PDF content (mock implementation)
     * In production, this would create actual PDF using a library
     */
    private generatePDFContent(
        invoice: InvoiceWithDetails,
        options: PDFGenerationOptions
    ): string {
        // This is a mock HTML template that would be converted to PDF
        const htmlTemplate = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Invoice ${invoice.invoiceNumber}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .invoice-details { margin-bottom: 20px; }
          .billing-info { display: flex; justify-content: space-between; margin-bottom: 30px; }
          .items-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .items-table th, .items-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          .items-table th { background-color: #f2f2f2; }
          .totals { text-align: right; margin-top: 20px; }
          .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>INVOICE</h1>
          <h2>${invoice.invoiceNumber}</h2>
        </div>
        
        <div class="invoice-details">
          <p><strong>Issue Date:</strong> ${invoice.issueDate.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
          ${invoice.dueDate ? `<p><strong>Due Date:</strong> ${invoice.dueDate.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>` : ''}
          ${invoice.billingPeriodStart && invoice.billingPeriodEnd ?
                `<p><strong>Billing Period:</strong> ${invoice.billingPeriodStart.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })} - ${invoice.billingPeriodEnd.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>` : ''}
        </div>

        <div class="billing-info">
          <div>
            <h3>Bill To:</h3>
            <p>${invoice.user.name || 'N/A'}</p>
            <p>${invoice.user.email}</p>
          </div>
          <div>
            <h3>From:</h3>
            <p>RepSet Platform</p>
            ${invoice.gym ? `<p>${invoice.gym.name}</p>` : ''}
          </div>
        </div>

        <table class="items-table">
          <thead>
            <tr>
              <th>Description</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>${invoice.description || 'Subscription Payment'}</td>
              <td>${invoice.currency} ${invoice.subtotal.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        <div class="totals">
          <p><strong>Subtotal:</strong> ${invoice.currency} ${invoice.subtotal.toFixed(2)}</p>
          ${invoice.discountAmount > 0 ? `<p><strong>Discount:</strong> -${invoice.currency} ${invoice.discountAmount.toFixed(2)}</p>` : ''}
          ${invoice.taxAmount > 0 ? `<p><strong>Tax:</strong> ${invoice.currency} ${invoice.taxAmount.toFixed(2)}</p>` : ''}
          <h3><strong>Total:</strong> ${invoice.currency} ${invoice.totalAmount.toFixed(2)}</h3>
        </div>

        <div class="footer">
          <p>Payment ID: ${invoice.payment.providerPaymentId || invoice.payment.providerOrderId}</p>
          <p>Thank you for your business!</p>
        </div>
      </body>
      </html>
    `;

        return htmlTemplate;
    }

    /**
     * Generate receipt PDF for payment
     */
    async generateReceiptPDF(
        paymentId: string,
        options: PDFGenerationOptions = {}
    ): Promise<{
        pdfUrl: string;
        pdfBuffer?: Buffer;
    }> {
        try {
            // Get payment details
            const payment = await this.prisma.payment.findUnique({
                where: { id: paymentId },
                include: {
                    user: true,
                    gymSubscription: {
                        include: {
                            plan: {
                                include: {
                                    gym: true,
                                },
                            },
                        },
                    },
                    platformSubscription: {
                        include: {
                            plan: true,
                        },
                    },
                    invoice: true,
                },
            });

            if (!payment) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Payment not found",
                });
            }

            // Generate receipt PDF (similar to invoice but simpler format)
            const receiptFilename = `receipt-${payment.receiptNumber || payment.id}.pdf`;
            const mockPdfUrl = `${process.env.NEXTAUTH_URL}/api/receipts/pdf/${payment.id}`;

            // Simulate PDF generation
            await new Promise(resolve => setTimeout(resolve, 500));

            logger.info("Receipt PDF generated", {
                paymentId,
                receiptNumber: payment.receiptNumber,
                pdfUrl: mockPdfUrl,
            });

            return {
                pdfUrl: mockPdfUrl,
            };
        } catch (error) {
            logger.error("Failed to generate receipt PDF", {
                error,
                paymentId,
            });
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: "Failed to generate receipt PDF",
                cause: error,
            });
        }
    }

    /**
     * Batch generate PDFs for multiple invoices
     */
    async batchGenerateInvoicePDFs(
        invoiceIds: string[],
        options: PDFGenerationOptions = {}
    ): Promise<{
        successful: Array<{ invoiceId: string; pdfUrl: string }>;
        failed: Array<{ invoiceId: string; error: string }>;
    }> {
        const successful: Array<{ invoiceId: string; pdfUrl: string }> = [];
        const failed: Array<{ invoiceId: string; error: string }> = [];

        for (const invoiceId of invoiceIds) {
            try {
                const invoice = await this.prisma.invoice.findUnique({
                    where: { id: invoiceId },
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
                    failed.push({ invoiceId, error: "Invoice not found" });
                    continue;
                }

                const result = await this.generateInvoicePDF(invoice as InvoiceWithDetails, options);
                successful.push({ invoiceId, pdfUrl: result.pdfUrl });

                // Update invoice with PDF URL
                await this.prisma.invoice.update({
                    where: { id: invoiceId },
                    data: {
                        pdfUrl: result.pdfUrl,
                        pdfGeneratedAt: new Date(),
                    },
                });
            } catch (error) {
                failed.push({
                    invoiceId,
                    error: error instanceof Error ? error.message : "Unknown error",
                });
            }
        }

        logger.info("Batch PDF generation completed", {
            total: invoiceIds.length,
            successful: successful.length,
            failed: failed.length,
        });

        return { successful, failed };
    }
}

// Singleton instance
let pdfGenerationServiceInstance: PDFGenerationService | null = null;

export const createPDFGenerationService = (prisma: PrismaClient): PDFGenerationService => {
    if (!pdfGenerationServiceInstance) {
        pdfGenerationServiceInstance = new PDFGenerationService(prisma);
    }
    return pdfGenerationServiceInstance;
};
