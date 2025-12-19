/**
 * CSP Monitoring API Endpoint
 * 
 * This endpoint provides CSP violation statistics and monitoring data
 * for administrators to track and analyze security policy violations.
 */

import { NextRequest, NextResponse } from 'next/server'
import { cspViolationHandler } from '../../../lib/csp/csp-violation-handler'

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const action = searchParams.get('action')

        switch (action) {
            case 'stats':
                return handleStatsRequest()
            case 'report':
                return handleReportRequest()
            case 'reset':
                return handleResetRequest()
            default:
                return handleDefaultRequest()
        }
    } catch (error) {
        process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Error in CSP monitoring endpoint:', error)

        return NextResponse.json({
            error: 'Internal server error',
            message: 'Failed to retrieve CSP monitoring data'
        }, { status: 500 })
    }
}

/**
 * Handle basic stats request
 */
function handleStatsRequest() {
    const stats = cspViolationHandler.getStats()

    return NextResponse.json({
        status: 'success',
        data: stats,
        timestamp: new Date().toISOString()
    })
}

/**
 * Handle comprehensive report request
 */
function handleReportRequest() {
    const report = cspViolationHandler.generateReport()

    return NextResponse.json({
        status: 'success',
        data: report,
        timestamp: new Date().toISOString()
    })
}

/**
 * Handle stats reset request
 */
function handleResetRequest() {
    // Only allow reset in development or with proper authentication
    if (process.env.NODE_ENV === 'production') {
        return NextResponse.json({
            error: 'Forbidden',
            message: 'Stats reset not allowed in production'
        }, { status: 403 })
    }

    cspViolationHandler.resetStats()

    return NextResponse.json({
        status: 'success',
        message: 'CSP violation stats reset successfully',
        timestamp: new Date().toISOString()
    })
}

/**
 * Handle default request (overview)
 */
function handleDefaultRequest() {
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

    return NextResponse.json({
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
