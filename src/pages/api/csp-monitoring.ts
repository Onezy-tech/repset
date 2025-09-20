/**
 * CSP Monitoring API Endpoint
 * 
 * This endpoint provides CSP violation statistics and monitoring data
 * for administrators to track and analyze security policy violations.
 */

import type { NextApiRequest, NextApiResponse } from 'next'
import { cspViolationHandler } from '../../lib/csp/csp-violation-handler'

export default function handler(req: NextApiRequest, res: NextApiResponse) {
    // Only accept GET requests
    if (req.method !== 'GET') {
        res.setHeader('Allow', ['GET'])
        return res.status(405).json({ error: 'Method not allowed' })
    }

    try {
        const { action } = req.query

        switch (action) {
            case 'stats':
                return handleStatsRequest(req, res)
            case 'report':
                return handleReportRequest(req, res)
            case 'reset':
                return handleResetRequest(req, res)
            default:
                return handleDefaultRequest(req, res)
        }
    } catch (error) {
        console.error('Error in CSP monitoring endpoint:', error)

        res.status(500).json({
            error: 'Internal server error',
            message: 'Failed to retrieve CSP monitoring data'
        })
    }
}

/**
 * Handle basic stats request
 */
function handleStatsRequest(req: NextApiRequest, res: NextApiResponse) {
    const stats = cspViolationHandler.getStats()

    res.status(200).json({
        status: 'success',
        data: stats,
        timestamp: new Date().toISOString()
    })
}

/**
 * Handle comprehensive report request
 */
function handleReportRequest(req: NextApiRequest, res: NextApiResponse) {
    const report = cspViolationHandler.generateReport()

    res.status(200).json({
        status: 'success',
        data: report,
        timestamp: new Date().toISOString()
    })
}

/**
 * Handle stats reset request
 */
function handleResetRequest(req: NextApiRequest, res: NextApiResponse) {
    // Only allow reset in development or with proper authentication
    if (process.env.NODE_ENV === 'production') {
        return res.status(403).json({
            error: 'Forbidden',
            message: 'Stats reset not allowed in production'
        })
    }

    cspViolationHandler.resetStats()

    res.status(200).json({
        status: 'success',
        message: 'CSP violation stats reset successfully',
        timestamp: new Date().toISOString()
    })
}

/**
 * Handle default request (overview)
 */
function handleDefaultRequest(req: NextApiRequest, res: NextApiResponse) {
    const stats = cspViolationHandler.getStats()
    const topDirectives = cspViolationHandler.getTopViolatedDirectives(3)
    const commonViolations = cspViolationHandler.getMostCommonViolations(5)

    const overview = {
        summary: {
            totalViolations: stats.totalViolations,
            razorpayViolations: stats.razorpayViolations,
            lastViolation: stats.lastViolation,
            healthStatus: getHealthStatus(stats)
        },
        topDirectives,
        commonViolations,
        recommendations: generateRecommendations(stats)
    }

    res.status(200).json({
        status: 'success',
        data: overview,
        timestamp: new Date().toISOString()
    })
}

/**
 * Determine health status based on violation stats
 */
function getHealthStatus(stats: any): 'healthy' | 'warning' | 'critical' {
    if (stats.razorpayViolations > 0) {
        return 'critical'
    }

    if (stats.totalViolations > 50) {
        return 'warning'
    }

    return 'healthy'
}

/**
 * Generate recommendations based on violation patterns
 */
function generateRecommendations(stats: any): string[] {
    const recommendations: string[] = []

    if (stats.razorpayViolations > 0) {
        recommendations.push('🏦 Review Razorpay CSP configuration - payment processing may be affected')
    }

    if (stats.totalViolations > 100) {
        recommendations.push('📊 High number of CSP violations detected - review CSP policy configuration')
    }

    const scriptViolations = stats.violationsByDirective['script-src'] || 0
    if (scriptViolations > 20) {
        recommendations.push('📜 Multiple script-src violations - consider using nonce-based CSP')
    }

    const styleViolations = stats.violationsByDirective['style-src'] || 0
    if (styleViolations > 10) {
        recommendations.push('🎨 Multiple style-src violations - review inline style usage')
    }

    if (recommendations.length === 0) {
        recommendations.push('✅ CSP configuration appears to be working well')
    }

    return recommendations
}

// Configure API route
export const config = {
    api: {
        bodyParser: {
            sizeLimit: '1mb',
        },
    },
}