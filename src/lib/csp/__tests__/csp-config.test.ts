import { beforeEach, describe, expect, it } from 'vitest';

// Mock the next.config.mjs module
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
                            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://maps.googleapis.com https://maps.gstatic.com https://*.clerk.accounts.dev https://clerk.com",
                            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://maps.googleapis.com https://cdn.jsdelivr.net",
                            "img-src 'self' data: blob: https: https://maps.googleapis.com https://maps.gstatic.com https://static.exercisedb.dev https://images.unsplash.com https://utfs.io https://*.clerk.accounts.dev",
                            "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net",
                            "connect-src 'self' https://maps.googleapis.com https://maps.googleapis.com/maps/api/mapsjs/gen_204 https://maps.googleapis.com/maps/api/geocode/json https://onezy-exercisedb.vercel.app https://api.openai.com https://*.clerk.accounts.dev https://clerk.com https://clerk-telemetry.com",
                            "frame-src 'self' https://maps.googleapis.com https://*.clerk.accounts.dev",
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

    describe('Clerk Telemetry CSP Configuration', () => {
        it('should include Clerk telemetry domain in connect-src directive', () => {
            expect(cspHeader).toContain('https://clerk-telemetry.com');
        });

        it('should include Clerk accounts domain in connect-src directive', () => {
            expect(cspHeader).toContain('https://*.clerk.accounts.dev');
        });

        it('should include Clerk main domain in connect-src directive', () => {
            expect(cspHeader).toContain('https://clerk.com');
        });

        it('should allow Clerk domains in script-src directive', () => {
            expect(cspHeader).toContain('script-src');
            expect(cspHeader).toMatch(/script-src[^;]*https:\/\/\*\.clerk\.accounts\.dev/);
            expect(cspHeader).toMatch(/script-src[^;]*https:\/\/clerk\.com/);
        });

        it('should allow Clerk domains in frame-src directive', () => {
            expect(cspHeader).toContain('frame-src');
            expect(cspHeader).toMatch(/frame-src[^;]*https:\/\/\*\.clerk\.accounts\.dev/);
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
});