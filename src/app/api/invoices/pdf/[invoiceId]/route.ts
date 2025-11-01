import { getAuth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../db";

// Generate HTML content for invoice PDF
function generateInvoicePDFHTML(invoice: any, showDownloadButton: boolean = true): string {
    const isGymPayment = invoice.planScope === 'GYM';
    const planName = isGymPayment
        ? invoice.gymSubscription?.plan?.name || 'Gym Membership'
        : invoice.platformSubscription?.plan?.name || 'Platform Subscription';
    const gymName = isGymPayment ? invoice.gymSubscription?.plan?.gym?.name : undefined;

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Invoice ${invoice.invoiceNumber}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.5;
            color: #f7fafc;
            background: #111827;
            margin: 0;
            padding: 40px 20px;
        }
        
        .invoice-container {
            max-width: 700px;
            margin: 0 auto;
            background: #1f2937;
            border-radius: 8px;
            overflow: hidden;
        }
        
        .invoice-header {
            padding: 40px 40px 30px;
            border-bottom: 1px solid #374151;
        }
        
        .header-top {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 20px;
        }
        
        .company-name {
            font-size: 1.8rem;
            font-weight: 600;
            color: #ef4444;
            margin: 0;
        }
        
        .invoice-number {
            font-size: 0.9rem;
            color: #9ca3af;
            text-align: right;
        }
        
        .invoice-title {
            font-size: 2rem;
            font-weight: 300;
            color: #f9fafb;
            margin: 0;
        }
        
        .invoice-content {
            padding: 40px;
        }
        
        .download-section {
            text-align: center;
            margin-bottom: 30px;
            padding: 20px;
            background: #ef4444;
            border-radius: 6px;
        }
        
        .download-btn {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 10px 20px;
            background: rgba(255, 255, 255, 0.2);
            color: white;
            text-decoration: none;
            border-radius: 4px;
            font-weight: 500;
            cursor: pointer;
            border: none;
            transition: background 0.2s ease;
            font-size: 14px;
        }
        
        .download-btn:hover {
            background: rgba(255, 255, 255, 0.3);
        }
        
        .invoice-details {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            margin-bottom: 40px;
            padding-bottom: 30px;
            border-bottom: 1px solid #374151;
        }
        
        .detail-section {
            margin-bottom: 20px;
        }
        
        .detail-label {
            font-size: 0.9rem;
            color: #9ca3af;
            margin-bottom: 4px;
        }
        
        .detail-value {
            color: #f3f4f6;
            font-weight: 500;
        }
        
        .status-badge {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 0.8rem;
            font-weight: 500;
        }
        
        .status-paid {
            background: #065f46;
            color: #6ee7b7;
        }
        
        .status-generated {
            background: #92400e;
            color: #fbbf24;
        }
        
        .status-sent {
            background: #1e40af;
            color: #93c5fd;
        }
        
        .items-section {
            margin: 30px 0;
        }
        
        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
        }
        
        .items-table th {
            background: #374151;
            color: #f9fafb;
            padding: 12px;
            text-align: left;
            font-weight: 500;
            font-size: 0.9rem;
            border-bottom: 1px solid #4b5563;
        }
        
        .items-table td {
            padding: 12px;
            border-bottom: 1px solid #374151;
            color: #f3f4f6;
        }
        
        .item-description {
            font-weight: 500;
            color: #f9fafb;
            margin-bottom: 2px;
        }
        
        .item-details {
            font-size: 0.85rem;
            color: #9ca3af;
        }
        
        .amount-cell {
            text-align: right;
            font-weight: 600;
            color: #f9fafb;
        }
        
        .totals-section {
            border-top: 1px solid #374151;
            padding-top: 20px;
            margin-top: 20px;
        }
        
        .totals-table {
            width: 300px;
            margin-left: auto;
        }
        
        .total-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
        }
        
        .total-row.subtotal {
            color: #9ca3af;
            font-size: 0.9rem;
        }
        
        .total-row.discount {
            color: #fca5a5;
            font-size: 0.9rem;
        }
        
        .total-row.tax {
            color: #9ca3af;
            font-size: 0.9rem;
        }
        
        .total-row.final {
            border-top: 1px solid #374151;
            font-weight: 600;
            font-size: 1.1rem;
            color: #f9fafb;
            padding-top: 12px;
            margin-top: 8px;
        }
        
        .footer {
            margin-top: 40px;
            padding: 20px;
            text-align: center;
            border-top: 1px solid #374151;
        }
        
        .footer-note {
            color: #9ca3af;
            font-size: 0.85rem;
            line-height: 1.4;
        }
        
        @media print {
            body { 
                background: white !important;
                color: #1f2937 !important;
                padding: 0;
            }
            .invoice-container { 
                background: white !important;
                border: none;
                border-radius: 0;
            }
            .download-section { 
                display: none;
            }
            .invoice-header {
                background: white !important;
                color: #1f2937 !important;
                border-bottom: 2px solid #1f2937;
            }
            .company-name {
                color: #ef4444 !important;
            }
            .invoice-title {
                color: #1f2937 !important;
            }
            .invoice-content {
                background: white !important;
                color: #1f2937 !important;
            }
            .items-table th {
                background: #f3f4f6 !important;
                color: #1f2937 !important;
            }
            .items-table td {
                color: #1f2937 !important;
            }
            .detail-value, .item-description, .amount-cell {
                color: #1f2937 !important;
            }
        }
        
        @media (max-width: 768px) {
            .invoice-meta {
                grid-template-columns: 1fr;
                gap: 20px;
            }
            
            .invoice-title-section {
                flex-direction: column;
                align-items: flex-start;
                gap: 15px;
            }
            
            .invoice-title {
                font-size: 2rem;
            }
            
            .company-name {
                font-size: 2rem;
            }
        }
    </style>
</head>
<body>
    <div class="invoice-container">
        <!-- Header -->
        <div class="invoice-header">
            <div class="header-top">
                <div class="company-name">RepSet</div>
                <div class="invoice-number">Invoice #${invoice.invoiceNumber}</div>
            </div>
            <div class="invoice-title">INVOICE</div>
        </div>
        
        <div class="invoice-content">
            ${showDownloadButton ? `
            <div class="download-section">
                <button onclick="savePDF()" class="download-btn">
                    Save as PDF
                </button>
            </div>
            
            <script>
                function savePDF() {
                    if (window.print) {
                        const downloadSection = document.querySelector('.download-section');
                        if (downloadSection) downloadSection.style.display = 'none';
                        window.print();
                        setTimeout(() => {
                            if (downloadSection) downloadSection.style.display = 'block';
                        }, 1000);
                    }
                }
            </script>
            ` : ''}
            
            <!-- Invoice Details -->
            <div class="invoice-details">
                <div class="detail-section">
                    <div class="detail-label">Bill To</div>
                    <div class="detail-value">
                        ${invoice.user.name || 'Customer'}<br>
                        ${invoice.user.email}
                    </div>
                </div>
                
                <div class="detail-section">
                    <div class="detail-label">Invoice Date</div>
                    <div class="detail-value">${new Date(invoice.issueDate).toLocaleDateString()}</div>
                    
                    ${invoice.billingPeriodStart && invoice.billingPeriodEnd ? `
                    <div class="detail-label" style="margin-top: 15px;">Service Period</div>
                    <div class="detail-value">${new Date(invoice.billingPeriodStart).toLocaleDateString()} - ${new Date(invoice.billingPeriodEnd).toLocaleDateString()}</div>
                    ` : ''}
                    
                    <div class="detail-label" style="margin-top: 15px;">Status</div>
                    <div class="detail-value">
                        <span class="status-badge ${invoice.status.toLowerCase() === 'paid' ? 'status-paid' :
            invoice.status.toLowerCase() === 'sent' ? 'status-sent' :
                'status-generated'
        }">
                            ${invoice.status}
                        </span>
                    </div>
                </div>
            </div>

            <!-- Items Section -->
            <div class="items-section">
                <h3 class="section-title">📋 Service Details</h3>
                <table class="items-table">
                    <thead>
                        <tr>
                            <th>Description</th>
                            <th style="text-align: right; width: 150px;">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>
                                <div class="item-description">${planName}</div>
                                <div class="item-details">
                                    ${gymName ? `🏋️ Gym: ${gymName}<br>` : ''}
                                    ${invoice.billingPeriodStart && invoice.billingPeriodEnd ? `
                                    📅 Service Period: ${new Date(invoice.billingPeriodStart).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
        })} - ${new Date(invoice.billingPeriodEnd).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        })}
                                    ` : ''}
                                </div>
                            </td>
                            <td class="amount-cell">${invoice.currency} ${Number(invoice.subtotal).toLocaleString()}</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <!-- Totals Section -->
            <div class="totals-section">
                <div class="totals-table">
                    <div class="total-row subtotal">
                        <span>Subtotal:</span>
                        <span>${invoice.currency} ${Number(invoice.subtotal).toLocaleString()}</span>
                    </div>
                    
                    ${invoice.discountAmount > 0 ? `
                    <div class="total-row discount">
                        <span>💰 Discount Applied:</span>
                        <span>-${invoice.currency} ${Number(invoice.discountAmount).toLocaleString()}</span>
                    </div>
                    ` : ''}
                    
                    ${invoice.taxAmount > 0 ? `
                    <div class="total-row tax">
                        <span>Tax:</span>
                        <span>${invoice.currency} ${Number(invoice.taxAmount).toLocaleString()}</span>
                    </div>
                    ` : ''}
                    
                    <div class="total-row final">
                        <span>💳 Total Amount:</span>
                        <span>${invoice.currency} ${Number(invoice.totalAmount).toLocaleString()}</span>
                    </div>
                </div>
            </div>

            <!-- Footer -->
            <div class="footer">
                <div class="footer-content">
                    <div class="thank-you">🙏 Thank you for choosing RepSet!</div>
                    <div class="footer-note">
                        This is a computer-generated invoice and does not require a signature. 
                        For any questions regarding this invoice, please contact our support team.
                        ${invoice.notes ? `<br><br><strong>Additional Notes:</strong> ${invoice.notes}` : ''}
                    </div>
                </div>
            </div>
        </div>
    </div>
</body>
</html>`;
}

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

        const { invoiceId } = await params;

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

        // Check if user wants to download the file
        const url = new URL(request.url);
        const download = url.searchParams.get('download');

        // Generate PDF HTML content with download button if viewing inline
        const pdfHtml = generateInvoicePDFHTML(invoice, download !== 'true');

        if (download === 'true') {
            // Force download as HTML file
            return new NextResponse(pdfHtml, {
                headers: {
                    'Content-Type': 'text/html',
                    'Content-Disposition': `attachment; filename="invoice-${invoice.invoiceNumber}.html"`,
                },
            });
        } else {
            // Display in browser with download option
            return new NextResponse(pdfHtml, {
                headers: {
                    'Content-Type': 'text/html',
                    'Content-Disposition': `inline; filename="invoice-${invoice.invoiceNumber}.html"`,
                },
            });
        }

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