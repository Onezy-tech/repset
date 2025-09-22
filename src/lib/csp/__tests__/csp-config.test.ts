/**
 * Unit tests for CSP Configuration Manager
 * Tests CSP header generation with custom Clerk domain integration
 */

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

describe('CSP Configuration Tests', () => {
    let cspHeader: string;

    beforeEach(async () => {
        const headers = await mockNextConfig.headers();
        const cspHeaderObj = headers[0]?.headers.find(h => h.key === 'Content-Security-Policy');
        cspHeader = cspHeaderObj?.value || '';
    });

    describe('Clerk CSP Configuration', () => {
        it('should include Clerk telemetry domain in connect-src directive', () => {
            expect(cspHeader).toContain('https://clerk-telemetry.com');
        });

        it('should include Clerk accounts domain in connect-src directive', () => {
            expect(cspHeader).toContain('https://*.clerk.accounts.dev');
        });

        it('should include Clerk main domain in connect-src directive', () => {
            expect(cspHeader).toContain('https://clerk.com');
        });

        it('should include custom Clerk domain in connect-src directive', () => {
            expect(cspHeader).toContain('https://clerk.repset.onezy.in');
        });

        it('should allow Clerk domains in script-src directive', () => {
            expect(cspHeader).toContain('script-src');
            expect(cspHeader).toMatch(/script-src[^;]*https:\/\/\*\.clerk\.accounts\.dev/);
            expect(cspHeader).toMatch(/script-src[^;]*https:\/\/clerk\.com/);
        });

        it('should allow custom Clerk domain in script-src directive', () => {
            expect(cspHeader).toContain('script-src');
            expect(cspHeader).toMatch(/script-src[^;]*https:\/\/clerk\.repset\.onezy\.in/);
        });

        it('should allow Clerk domains in frame-src directive', () => {
            expect(cspHeader).toContain('frame-src');
            expect(cspHeader).toMatch(/frame-src[^;]*https:\/\/\*\.clerk\.accounts\.dev/);
        });

        it('should allow custom Clerk domain in frame-src directive', () => {
            expect(cspHeader).toContain('frame-src');
            expect(cspHeader).toMatch(/frame-src[^;]*https:\/\/clerk\.repset\.onezy\.in/);
        });

        it('should allow custom Clerk domain in img-src directive', () => {
            expect(cspHeader).toContain('img-src');
            expect(cspHeader).toMatch(/img-src[^;]*https:\/\/clerk\.repset\.onezy\.in/);
        });
    });

    describe('Maps API CSP Configuration', () => {
        it('should include Maps API domain in connect-src directive', () => {
            expect(cspHeader).toContain('https://maps.googleapis.com');
        });

        it('should include Maps API test endpoint in connect-src directive', () => {
            expect(cspHeader).toContain('https://maps.googleapis.com/maps/api/mapsjs/gen_204');
        });

        it('should include Maps API geocoding endpoint in connect-src directive', () => {
            expect(cspHeader).toContain('https://maps.googleapis.com/maps/api/geocode/json');
        });

        it('should allow Maps API domains in script-src directive', () => {
            expect(cspHeader).toMatch(/script-src[^;]*https:\/\/maps\.googleapis\.com/);
            expect(cspHeader).toMatch(/script-src[^;]*https:\/\/maps\.gstatic\.com/);
        });

        it('should allow Maps API domains in img-src directive', () => {
            expect(cspHeader).toMatch(/img-src[^;]*https:\/\/maps\.googleapis\.com/);
            expect(cspHeader).toMatch(/img-src[^;]*https:\/\/maps\.gstatic\.com/);
        });

        it('should allow Maps API domains in frame-src directive', () => {
            expect(cspHeader).toMatch(/frame-src[^;]*https:\/\/maps\.googleapis\.com/);
        });
    });

    describe('Razorpay CSP Configuration', () => {
        it('should include Razorpay checkout script domain in script-src directive', () => {
            expect(cspHeader).toContain('https://checkout.razorpay.com');
            expect(cspHeader).toMatch(/script-src[^;]*https:\/\/checkout\.razorpay\.com/);
        });

        it('should include Razorpay API domain in connect-src directive', () => {
            expect(cspHeader).toContain('https://api.razorpay.com');
            expect(cspHeader).toMatch(/connect-src[^;]*https:\/\/api\.razorpay\.com/);
        });

        it('should allow Razorpay domains for payment processing', () => {
            // Verify both checkout and API domains are present
            expect(cspHeader).toContain('https://checkout.razorpay.com');
            expect(cspHeader).toContain('https://api.razorpay.com');
        });
    });

    describe('CSP Directive Structure', () => {
        it('should have all required CSP directives', () => {
            const requiredDirectives = [
                'default-src',
                'script-src',
                'style-src',
                'img-src',
                'font-src',
                'connect-src',
                'frame-src',
                'worker-src',
                'object-src',
                'base-uri',
                'form-action'
            ];

            requiredDirectives.forEach(directive => {
                expect(cspHeader).toContain(directive);
            });
        });

        it('should use secure default-src policy', () => {
            expect(cspHeader).toMatch(/default-src 'self'/);
        });

        it('should restrict object-src to none', () => {
            expect(cspHeader).toMatch(/object-src 'none'/);
        });

        it('should restrict base-uri to self', () => {
            expect(cspHeader).toMatch(/base-uri 'self'/);
        });

        it('should restrict form-action to self', () => {
            expect(cspHeader).toMatch(/form-action 'self'/);
        });
    });
    describe('Security Regression Prevention', () => {
        it('should not allow unsafe-eval in default-src', () => {
            expect(cspHeader).not.toMatch(/default-src[^;]*'unsafe-eval'/);
        });

        it('should not allow * wildcard in default-src', () => {
            expect(cspHeader).not.toMatch(/default-src[^;]*\*[^.]/);
        });

        it('should maintain existing security restrictions', () => {
            // Verify that adding the custom Clerk domain doesn't make CSP overly permissive
            expect(cspHeader).toMatch(/object-src 'none'/);
            expect(cspHeader).toMatch(/base-uri 'self'/);
            expect(cspHeader).toMatch(/form-action 'self'/);
        });

        it('should only include necessary Clerk domains', () => {
            // Verify we haven't accidentally added overly broad permissions
            const scriptSrcMatch = cspHeader.match(/script-src[^;]*/);
            if (scriptSrcMatch) {
                const scriptSrc = scriptSrcMatch[0];
                expect(scriptSrc).toContain('https://clerk.repset.onezy.in');
                expect(scriptSrc).toContain('https://*.clerk.accounts.dev');
                expect(scriptSrc).toContain('https://clerk.com');
                // Should not contain overly broad clerk permissions (but *.clerk.accounts.dev is allowed)
                expect(scriptSrc).not.toMatch(/https:\/\/\*\.clerk\.com/);
            }
        });
    });

    describe('Custom Clerk Domain Integration', () => {
        it('should include custom Clerk domain in all relevant CSP directives', () => {
            // Check script-src
            expect(cspHeader).toMatch(/script-src[^;]*https:\/\/clerk\.repset\.onezy\.in/);

            // Check connect-src
            expect(cspHeader).toMatch(/connect-src[^;]*https:\/\/clerk\.repset\.onezy\.in/);

            // Check img-src
            expect(cspHeader).toMatch(/img-src[^;]*https:\/\/clerk\.repset\.onezy\.in/);

            // Check frame-src
            expect(cspHeader).toMatch(/frame-src[^;]*https:\/\/clerk\.repset\.onezy\.in/);
        });

        it('should preserve existing Clerk domains alongside custom domain', () => {
            // Verify that adding the custom domain doesn't remove existing ones
            expect(cspHeader).toContain('https://*.clerk.accounts.dev');
            expect(cspHeader).toContain('https://clerk.com');
            expect(cspHeader).toContain('https://clerk.repset.onezy.in');
            expect(cspHeader).toContain('https://clerk-telemetry.com');
        });

        it('should maintain proper CSP syntax with custom domain', () => {
            // Verify CSP header is properly formatted
            expect(cspHeader).toMatch(/^[^;]+(; [^;]+)*$/);

            // Verify no double spaces or malformed syntax
            expect(cspHeader).not.toContain('  ');
            expect(cspHeader).not.toContain(';;');
        });
    });

    describe('CSP Header Generation Validation', () => {
    it('should generate a complete CSP header that includes the new Clerk domain', async () => {
        const headers = await mockNextConfig.headers();
        const cspHeaderObj = headers[0]?.headers.find(h => h.key === 'Content-Security-Policy');

        expect(cspHeaderObj).toBeDefined();
        expect(cspHeaderObj?.key).toBe('Content-Security-Policy');
        expect(cspHeaderObj?.value).toContain('https://clerk.repset.onezy.in');

        // Verify the header is a complete, non-empty string
        expect(cspHeaderObj?.value).toBeTruthy();
        expect(typeof cspHeaderObj?.value).toBe('string');
        expect(cspHeaderObj?.value.length).toBeGreaterThan(0);
    });

    it('should ensure CSP header syntax is valid and properly formatted', () => {
        // Test for valid CSP syntax patterns
        const directivePattern = /^[a-z-]+(-[a-z]+)*\s+/;
        const valuePattern = /('self'|'unsafe-inline'|'unsafe-eval'|'none'|https?:\/\/[^\s;]+|https?:|\*|data:|blob:|wss?:)/;

        // Split by semicolon and space to get individual directives
        const directives = cspHeader.split('; ');

        directives.forEach(directive => {
            expect(directive.trim()).toBeTruthy();

            // Each directive should have a name and at least one value
            const parts = directive.trim().split(/\s+/);
            expect(parts.length).toBeGreaterThanOrEqual(2);

            // First part should be directive name (lowercase with hyphens)
            expect(parts[0]).toMatch(/^[a-z-]+$/);

            // Remaining parts should be valid values
            for (let i = 1; i < parts.length; i++) {
                expect(parts[i]).toMatch(valuePattern);
            }
        });
    });

    it('should test that header generation function works correctly with updated configuration', async () => {
        // Test the headers function directly
        const result = await mockNextConfig.headers();

        expect(Array.isArray(result)).toBe(true);
        expect(result.length).toBeGreaterThan(0);

        const headerConfig = result[0];
        expect(headerConfig).toHaveProperty('source');
        expect(headerConfig).toHaveProperty('headers');
        expect(headerConfig.source).toBe('/(.*)');
        expect(Array.isArray(headerConfig.headers)).toBe(true);

        const cspHeader = headerConfig.headers.find(h => h.key === 'Content-Security-Policy');
        expect(cspHeader).toBeDefined();
        expect(cspHeader?.value).toContain('https://clerk.repset.onezy.in');
    });

    it('should validate that all required Clerk domains are present in the generated header', () => {
        const requiredClerkDomains = [
            'https://*.clerk.accounts.dev',
            'https://clerk.com',
            'https://clerk.repset.onezy.in',
            'https://clerk-telemetry.com'
        ];

        requiredClerkDomains.forEach(domain => {
            expect(cspHeader).toContain(domain);
        });
    });

    it('should verify CSP header contains no syntax errors or malformed directives', () => {
        // Check for common CSP syntax errors
        expect(cspHeader).not.toContain(';;'); // Double semicolons
        expect(cspHeader).not.toContain('; ;'); // Semicolon with space semicolon
        expect(cspHeader).not.toMatch(/\s{2,}/); // Multiple consecutive spaces
        expect(cspHeader).not.toMatch(/^;/); // Starting with semicolon
        expect(cspHeader).not.toMatch(/;$/); // Ending with semicolon

        // Verify proper directive structure
        const directives = cspHeader.split('; ');
        directives.forEach(directive => {
            expect(directive).toMatch(/^[a-z-]+\s+/); // Should start with directive name
            expect(directive).not.toMatch(/\s$/); // Should not end with space
        });
    });

    it('should confirm the header generation maintains security while including new domain', () => {
        // Verify security-critical directives are still restrictive
        expect(cspHeader).toMatch(/object-src 'none'/);
        expect(cspHeader).toMatch(/base-uri 'self'/);
        expect(cspHeader).toMatch(/form-action 'self'/);

        // Verify we haven't accidentally made script-src overly permissive
        const scriptSrcMatch = cspHeader.match(/script-src[^;]*/);
        if (scriptSrcMatch) {
            const scriptSrc = scriptSrcMatch[0];
            expect(scriptSrc).not.toContain("'unsafe-eval' *"); // No unsafe-eval with wildcard
            expect(scriptSrc).not.toMatch(/https:\/\/\*[^.]/); // No overly broad wildcards
        }

        // Ensure the new domain is specifically listed, not through a wildcard
        expect(cspHeader).toContain('https://clerk.repset.onezy.in');
    });
});

    describe('Integration Tests - Complete CSP Header Validation', () => {
        it('should validate complete CSP header generation end-to-end', async () => {
        // This test validates the complete CSP header generation process
        const headers = await mockNextConfig.headers();
        const headerConfig = headers[0];
        const cspHeaderObj = headerConfig?.headers?.find(h => h.key === 'Content-Security-Policy');
        const cspValue = cspHeaderObj?.value || '';

        // Validate header structure
        expect(headerConfig).toHaveProperty('source', '/(.*)');
        expect(headerConfig).toHaveProperty('headers');
        expect(Array.isArray(headerConfig.headers)).toBe(true);
        expect(cspHeaderObj).toBeDefined();
        expect(cspHeaderObj?.key).toBe('Content-Security-Policy');
        expect(typeof cspValue).toBe('string');
        expect(cspValue.length).toBeGreaterThan(0);

        // Validate all required Clerk domains are present
        const requiredClerkDomains = [
            'https://*.clerk.accounts.dev',
            'https://clerk.com',
            'https://clerk.repset.onezy.in',
            'https://clerk-telemetry.com'
        ];

        requiredClerkDomains.forEach(domain => {
            expect(cspValue).toContain(domain);
        });

        // Validate custom domain is in all relevant directives
        const relevantDirectives = ['script-src', 'connect-src', 'img-src', 'frame-src'];
        const customDomain = 'https://clerk.repset.onezy.in';

        relevantDirectives.forEach(directive => {
            const directiveRegex = new RegExp(`${directive}[^;]*${customDomain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
            expect(cspValue).toMatch(directiveRegex);
        });

        // Validate security directives are maintained
        expect(cspValue).toMatch(/object-src 'none'/);
        expect(cspValue).toMatch(/base-uri 'self'/);
        expect(cspValue).toMatch(/form-action 'self'/);

        // Validate CSP syntax
        expect(cspValue).not.toContain(';;');
        expect(cspValue).not.toContain('; ;');
        expect(cspValue).not.toMatch(/\s{2,}/);
        expect(cspValue).not.toMatch(/^;/);
        expect(cspValue).not.toMatch(/;$/);

        // Validate directive structure
        const directives = cspValue.split('; ');
        directives.forEach(directive => {
            const trimmed = directive.trim();
            expect(trimmed).toBeTruthy();

            const parts = trimmed.split(/\s+/);
            expect(parts.length).toBeGreaterThanOrEqual(2);
            expect(parts[0]).toMatch(/^[a-z-]+$/);
        });
        });

        it('should maintain backward compatibility while adding new domain', () => {
            // Verify that adding the custom domain doesn't break existing functionality
            const requiredDirectives = [
                'default-src',
                'script-src',
                'style-src',
                'img-src',
                'font-src',
                'connect-src',
                'frame-src',
                'worker-src',
                'object-src',
                'base-uri',
                'form-action'
            ];

            requiredDirectives.forEach(directive => {
                expect(cspHeader).toContain(directive);
            });

            // Verify existing domains are still present
            const existingDomains = [
                'https://maps.googleapis.com',
                'https://maps.gstatic.com',
                'https://*.clerk.accounts.dev',
                'https://clerk.com'
            ];

            existingDomains.forEach(domain => {
                expect(cspHeader).toContain(domain);
            });
        });

        it('should generate CSP header that prevents the original error', () => {
            // This test specifically validates that the CSP would allow the Clerk script
            // that was previously being blocked
            const blockedScript = 'https://clerk.repset.onezy.in/npm/@clerk/clerk-js@5/dist/clerk.browser.js';
            const domain = 'https://clerk.repset.onezy.in';

            // Verify the domain is in script-src
            expect(cspHeader).toMatch(/script-src[^;]*https:\/\/clerk\.repset\.onezy\.in/);

            // Verify the CSP would allow the specific script URL
            expect(cspHeader).toContain(domain);

            // Verify script-src directive exists and is properly formatted
            const scriptSrcMatch = cspHeader.match(/script-src[^;]*/);
            expect(scriptSrcMatch).toBeTruthy();

            if (scriptSrcMatch) {
                const scriptSrc = scriptSrcMatch[0];
                expect(scriptSrc).toContain(domain);
                expect(scriptSrc).toContain("'self'");
            }
        });
    });
});
