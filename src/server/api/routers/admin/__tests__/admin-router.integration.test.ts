/**
 * Admin Router Integration Test
 * 
 * Verifies that the WhatsApp router is properly integrated into the admin router
 */

import { describe, expect, it } from 'vitest';
import { adminRouter } from '../index';

describe('Admin Router Integration', () => {
    it('should include the WhatsApp router', () => {
        expect(adminRouter._def.procedures.whatsapp).toBeDefined();
        expect(typeof adminRouter._def.procedures.whatsapp).toBe('object');
    });

    it('should have all expected admin routers', () => {
        const expectedRouters = [
            'test',
            'cleanupMaintenance',
            'inviteExpiration',
            'monitoring',
            'whatsapp'
        ];

        for (const routerName of expectedRouters) {
            expect(adminRouter._def.procedures[routerName]).toBeDefined();
        }
    });

    it('should have WhatsApp procedures accessible through admin router', () => {
        const whatsappProcedures = [
            'setupCredentials',
            'getCredentials',
            'getConnectionStatus',
            'disconnect',
            'sendMessage',
            'sendBulkMessage',
            'isReady',
            'clearCredentials',
            'getHealthStatus'
        ];

        const whatsappRouter = adminRouter._def.procedures.whatsapp;

        for (const procedure of whatsappProcedures) {
            expect(whatsappRouter._def.procedures[procedure]).toBeDefined();
        }
    });
});