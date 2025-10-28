import { LegalPageType, getLegalPageData } from '@/lib/legal-data';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
    request: NextRequest,
    { params }: { params: { pageType: string } }
) {
    try {
        const pageType = params.pageType as LegalPageType;

        // Validate page type
        if (!['terms', 'privacypolicy', 'refundpolicy'].includes(pageType)) {
            return NextResponse.json(
                { error: 'Invalid page type' },
                { status: 400 }
            );
        }

        const data = getLegalPageData(pageType);

        return NextResponse.json(data);
    } catch (error) {
        console.error('Error fetching legal page data:', error);
        return NextResponse.json(
            { error: 'Failed to fetch legal page data' },
            { status: 500 }
        );
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: { pageType: string } }
) {
    try {
        const pageType = params.pageType as LegalPageType;

        // Validate page type
        if (!['terms', 'privacypolicy', 'refundpolicy'].includes(pageType)) {
            return NextResponse.json(
                { error: 'Invalid page type' },
                { status: 400 }
            );
        }

        const updates = await request.json();

        // In a real implementation, you would:
        // 1. Validate the updates
        // 2. Update the database/file system
        // 3. Clear caches
        // 4. Possibly regenerate static pages

        console.log(`Updating ${pageType} with:`, updates);

        // For now, just return success
        return NextResponse.json({
            success: true,
            message: `${pageType} updated successfully`
        });

    } catch (error) {
        console.error('Error updating legal page data:', error);
        return NextResponse.json(
            { error: 'Failed to update legal page data' },
            { status: 500 }
        );
    }
}