/**
 * WhatsApp tRPC Router Integration Test
 * 
 * Simple integration test to verify the router is properly configured
 */

import { describe, expect, it } from 'vitest';
import { whatsappRouter } from '../whatsapp';

describe('WhatsApp tRPC Router Integration', () => {
    it('should export a valid tRPC router', () => {
        expect(whatsappRouter).toBeDefined();
        expect(typeof whatsappRouter).toBe('object');
    });

    it('should have all required procedures', () => {
        const procedures = [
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

        for (const procedure of procedures) {
            expect(whatsappRouter._def.procedures[procedure]).toBeDefined();
        }
    });

    it('should have proper procedure types', () => {
        // Mutations
        const mutations = ['setupCredentials', 'disconnect', 'sendMessage', 'sendBulkMessage', 'clearCredentials'];
        for (const mutation of mutations) {
            expect(whatsappRouter._def.procedures[mutation]._def.type).toBe('mutation');
        }

        // Queries  
        const queries = ['getCredentials', 'getConnectionStatus', 'isReady', 'getHealthStatus'];
        for (const query of queries) {
            expect(whatsappRouter._def.procedures[query]._def.type).toBe('query');
        }
    });
});