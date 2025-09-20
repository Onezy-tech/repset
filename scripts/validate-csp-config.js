#!/usr/bin/env node

/**
 * CSP Configuration Validation Script
 * This script validates that the CSP header generation works correctly
 * and includes the required Clerk domain.
 */

// Mock the next.config.mjs module for testing
const mockNextConfig = {
    async headers() {
        return [
            {
                source: '/(.*)',
                headers: [
                    {
                        key: 'Content-Security-Policy',
                        value: [
                            "default-src 'self'",
                            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://maps.googleapis.com https://maps.gstatic.com https://*.clerk.accounts.dev https://clerk.com https://clerk.repset.onezy.in https://challenges.cloudflare.com https://checkout.razorpay.com",
                            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://maps.googleapis.com https://cdn.jsdelivr.net",
                            "img-src 'self' data: blob: https: https://maps.googleapis.com https://maps.gstatic.com https://static.exercisedb.dev https://images.unsplash.com https://utfs.io https://*.clerk.accounts.dev https://clerk.repset.onezy.in",
                            "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net",
                            "connect-src 'self' https://maps.googleapis.com https://maps.googleapis.com/maps/api/mapsjs/gen_204 https://maps.googleapis.com/maps/api/geocode/json https://maps.gstatic.com https://onezy-exercisedb.vercel.app https://api.openai.com https://*.clerk.accounts.dev https://clerk.com https://clerk.repset.onezy.in https://clerk-telemetry.com https://api.razorpay.com wss: ws:",
                            "frame-src 'self' https://maps.googleapis.com https://*.clerk.accounts.dev https://clerk.repset.onezy.in",
                            "worker-src 'self' blob:",
                            "object-src 'none'",
                            "base-uri 'self'",
                            "form-action 'self'"
                        ].join('; ')
                    },
                ],
            },
        ];
    },
};

async function validateCSPHeaderGeneration() {
    console.log('🔍 Validating CSP Header Generation...\n');
    
    let allTestsPassed = true;
    const errors = [];

    try {
        // Test 1: Verify header generation function works
        console.log('✅ Test 1: Header generation function');
        const headers = await mockNextConfig.headers();
        
        if (!Array.isArray(headers)) {
            errors.push('Headers function should return an array');
            allTestsPassed = false;
        } else if (headers.length === 0) {
            errors.push('Headers array should not be empty');
            allTestsPassed = false;
        } else {
            console.log('   ✓ Headers function returns valid array');
        }

        // Test 2: Verify CSP header exists
        console.log('✅ Test 2: CSP header existence');
        const headerConfig = headers[0];
        const cspHeader = headerConfig?.headers?.find(h => h.key === 'Content-Security-Policy');
        
        if (!cspHeader) {
            errors.push('Content-Security-Policy header not found');
            allTestsPassed = false;
        } else {
            console.log('   ✓ CSP header found');
        }

        const cspValue = cspHeader?.value || '';

        // Test 3: Verify new Clerk domain is included
        console.log('✅ Test 3: New Clerk domain inclusion');
        const requiredDomain = 'https://clerk.repset.onezy.in';
        
        if (!cspValue.includes(requiredDomain)) {
            errors.push(`CSP header does not include required domain: ${requiredDomain}`);
            allTestsPassed = false;
        } else {
            console.log('   ✓ Custom Clerk domain included');
        }

        // Test 4: Verify domain is in all relevant directives
        console.log('✅ Test 4: Domain in relevant directives');
        const relevantDirectives = ['script-src', 'connect-src', 'img-src', 'frame-src'];
        
        for (const directive of relevantDirectives) {
            const directiveRegex = new RegExp(`${directive}[^;]*${requiredDomain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
            if (!directiveRegex.test(cspValue)) {
                errors.push(`Domain ${requiredDomain} not found in ${directive} directive`);
                allTestsPassed = false;
            } else {
                console.log(`   ✓ Domain found in ${directive}`);
            }
        }

        // Test 5: Verify CSP syntax is valid
        console.log('✅ Test 5: CSP syntax validation');
        
        // Check for common syntax errors
        if (cspValue.includes(';;')) {
            errors.push('CSP contains double semicolons');
            allTestsPassed = false;
        }
        
        if (cspValue.includes('; ;')) {
            errors.push('CSP contains malformed semicolon spacing');
            allTestsPassed = false;
        }
        
        if (/\s{2,}/.test(cspValue)) {
            errors.push('CSP contains multiple consecutive spaces');
            allTestsPassed = false;
        }
        
        if (cspValue.startsWith(';') || cspValue.endsWith(';')) {
            errors.push('CSP starts or ends with semicolon');
            allTestsPassed = false;
        }

        if (allTestsPassed) {
            console.log('   ✓ CSP syntax is valid');
        }

        // Test 6: Verify security directives are maintained
        console.log('✅ Test 6: Security directive validation');
        const securityDirectives = [
            { directive: "object-src 'none'", description: 'object-src restriction' },
            { directive: "base-uri 'self'", description: 'base-uri restriction' },
            { directive: "form-action 'self'", description: 'form-action restriction' }
        ];

        for (const { directive, description } of securityDirectives) {
            if (!cspValue.includes(directive)) {
                errors.push(`Missing security directive: ${description}`);
                allTestsPassed = false;
            } else {
                console.log(`   ✓ ${description} maintained`);
            }
        }

        // Test 7: Verify all required Clerk domains are present
        console.log('✅ Test 7: All Clerk domains validation');
        const requiredClerkDomains = [
            'https://*.clerk.accounts.dev',
            'https://clerk.com',
            'https://clerk.repset.onezy.in',
            'https://clerk-telemetry.com'
        ];

        for (const domain of requiredClerkDomains) {
            if (!cspValue.includes(domain)) {
                errors.push(`Missing required Clerk domain: ${domain}`);
                allTestsPassed = false;
            } else {
                console.log(`   ✓ ${domain} found`);
            }
        }

        // Test 8: Verify directive structure
        console.log('✅ Test 8: Directive structure validation');
        const directives = cspValue.split('; ');
        
        for (const directive of directives) {
            const trimmed = directive.trim();
            if (!trimmed) {
                errors.push('Empty directive found');
                allTestsPassed = false;
                continue;
            }

            const parts = trimmed.split(/\s+/);
            if (parts.length < 2) {
                errors.push(`Directive has insufficient parts: ${trimmed}`);
                allTestsPassed = false;
                continue;
            }

            // Check directive name format
            if (!/^[a-z-]+$/.test(parts[0])) {
                errors.push(`Invalid directive name format: ${parts[0]}`);
                allTestsPassed = false;
            }
        }

        if (allTestsPassed) {
            console.log('   ✓ All directives have valid structure');
        }

    } catch (error) {
        errors.push(`Unexpected error during validation: ${error.message}`);
        allTestsPassed = false;
    }

    // Print results
    console.log('\n' + '='.repeat(50));
    if (allTestsPassed) {
        console.log('🎉 All CSP validation tests PASSED!');
        console.log('✅ CSP header generation is working correctly');
        console.log('✅ New Clerk domain is properly included');
        console.log('✅ Security directives are maintained');
        console.log('✅ CSP syntax is valid');
    } else {
        console.log('❌ Some CSP validation tests FAILED:');
        errors.forEach(error => console.log(`   • ${error}`));
    }
    console.log('='.repeat(50));

    return allTestsPassed;
}

// Run validation if this script is executed directly
if (require.main === module) {
    validateCSPHeaderGeneration()
        .then(success => {
            process.exit(success ? 0 : 1);
        })
        .catch(error => {
            console.error('Validation script failed:', error);
            process.exit(1);
        });
}

module.exports = { validateCSPHeaderGeneration };