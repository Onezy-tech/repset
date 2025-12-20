/**
 * CSP Violation Report API Endpoint
 * 
 * This endpoint receives CSP violation reports from browsers and
 * processes them through the CSP violation handler.
 */

import { NextRequest, NextResponse } from 'next/server'
import { cspViolationHandler, type CSPViolationReport } from '../../../lib/csp/csp-violation-handler'

export async function POST(request: NextRequest) {
    try {
        // Parse CSP violation report
        const report: CSPViolationReport = await request.json()

        // Validate report structure
        if (!report || !report['csp-report']) {
            return NextResponse.json({
                error: 'Invalid CSP report format',
                expected: 'Report should contain csp-report object'
            }, { status: 400 })
        }

        const cspReport = report['csp-report']

        // Validate required fields
        if (!cspReport['blocked-uri'] || !cspReport['violated-directive']) {
            return NextResponse.json({
                error: 'Missing required CSP report fields',
                required: ['blocked-uri', 'violated-directive']
            }, { status: 400 })
        }

        // Add request metadata
        const enhancedReport: CSPViolationReport = {
            ...report,
            'csp-report': {
                ...cspReport,
                // Add user agent from request headers
                'user-agent': request.headers.get('user-agent') || 'unknown'
            } as CSPViolationReport['csp-report']
        }

        // Process the violation report
        cspViolationHandler.handleViolationReport(enhancedReport)

        // Log successful processing with violation details
        if (process.env.NODE_ENV === "development") {
            console.log('CSP violation report processed:', {
                timestamp: new Date().toISOString(),
                blockedURI: cspReport['blocked-uri'],
                violatedDirective: cspReport['violated-directive'],
                sourceFile: cspReport['source-file'],
                userAgent: request.headers.get('user-agent')
            })
        } else {
            console.log('CSP violation report processed:', {
                timestamp: new Date().toISOString(),
                userAgent: request.headers.get('user-agent')
            })
        }

        // Return success response
        return NextResponse.json({
            status: 'success',
            message: 'CSP violation report processed',
            timestamp: new Date().toISOString()
        })

    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error processing CSP violation report:', error)

        return NextResponse.json({
            error: 'Internal server error',
            message: 'Failed to process CSP violation report'
        }, { status: 500 })
    }
}
