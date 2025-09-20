/**
 * Debug API endpoint to validate Razorpay configuration
 * This endpoint helps diagnose Razorpay configuration issues
 */

import { razorpayService } from '@/lib/services/razorpay';
import { validateServerRazorpayConfig } from '@/lib/utils/razorpayValidation';
import { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    // Only allow GET requests
    if (req.method !== 'GET') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    // Only allow in development mode for security
    if (process.env.NODE_ENV === 'production') {
        return res.status(403).json({ error: 'Debug endpoint not available in production' });
    }

    try {
        // Validate server configuration
        const configValidation = validateServerRazorpayConfig();

        // Check Razorpay service health
        const serviceHealth = razorpayService.getHealthStatus();

        // Test basic Razorpay functionality (without making actual API calls)
        const serviceTest = {
            initialized: false,
            error: null as string | null,
        };

        try {
            // This will test if the service can be initialized without making API calls
            serviceTest.initialized = serviceHealth.initialized;
        } catch (error) {
            serviceTest.error = error instanceof Error ? error.message : 'Unknown error';
        }

        const response = {
            timestamp: new Date().toISOString(),
            environment: process.env.NODE_ENV,
            configuration: {
                validation: configValidation,
                environment_variables: {
                    RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID ? `${process.env.RAZORPAY_KEY_ID.substring(0, 8)}...` : 'NOT_SET',
                    RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET ? 'SET' : 'NOT_SET',
                    NEXT_PUBLIC_RAZORPAY_KEY_ID: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ? `${process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID.substring(0, 8)}...` : 'NOT_SET',
                    RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET ? 'SET' : 'NOT_SET',
                }
            },
            service: {
                health: serviceHealth,
                test: serviceTest,
            },
            recommendations: [] as string[]
        };

        // Add recommendations based on validation results
        if (!configValidation.isValid) {
            response.recommendations.push('Fix configuration errors before proceeding with payments');
        }

        if (configValidation.warnings.length > 0) {
            response.recommendations.push('Review configuration warnings for optimal setup');
        }

        if (!serviceHealth.initialized) {
            response.recommendations.push('Razorpay service failed to initialize - check server logs');
        }

        res.status(200).json(response);
    } catch (error) {
        console.error('Error in Razorpay config debug endpoint:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date().toISOString(),
        });
    }
}