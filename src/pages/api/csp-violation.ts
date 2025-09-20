/**
 * CSP Violation Report API Endpoint
 * 
 * This endpoint receives CSP violation reports from browsers and
 * processes them through the CSP violation handler.
 */

import type { NextApiRequest, NextApiResponse } from 'next'
import { cspViolationHandler, type CSPViolationReport } from '../../lib/csp/csp-violation-handler'

export default function handler(req: NextApiRequest, res: NextApiResponse) {
    // Only accept POST requests
    if (req.method !== 'POST') {
        res.setHeader('Allow', ['POST'])
        return res.status(405).json({ error: 'Method not allowed' })
    }

    try {
        // Parse CSP violation report
        const report: CSPViolationReport = req.body

        // Validate report structure
        if (!report || !report['csp-report']) {
            return res.status(400).json({
                error: 'Invalid CSP report format',
                expected: 'Report should contain csp-report object'
            })
        }

        const cspReport = report['csp-report']

        // Validate required fields
        if (!cspReport['blocked-uri'] || !cspReport['violated-directive']) {
            return res.status(400).json({
                error: 'Missing required CSP report fields',
                required: ['blocked-uri', 'violated-directive']
            })
        }

        // Add request metadata
        const enhancedReport: CSPViolationReport = {
            ...report,
            'csp-report': {
                ...cspReport,
                // Add user agent from request headers
                'user-agent': req.headers['user-agent'] || 'unknown'
            } as CSPViolationReport['csp-report']
        }

        // Process the violation report
        cspViolationHandler.handleViolationReport(enhancedReport)

        // Log successful processing
        console.log('CSP violation report processed successfully', {
            blockedURI: cspReport['blocked-uri'],
            violatedDirective: cspReport['violated-directive'],
            timestamp: new Date().toISOString(),
            userAgent: req.headers['user-agent']
        })

        // Return success response
        res.status(200).json({
            status: 'success',
            message: 'CSP violation report processed',
            timestamp: new Date().toISOString()
        })

    } catch (error) {
        console.error('Error processing CSP violation report:', error)

        res.status(500).json({
            error: 'Internal server error',
            message: 'Failed to process CSP violation report'
        })
    }
}

// Configure API route
export const config = {
    api: {
        bodyParser: {
            sizeLimit: '1mb',
        },
    },
}