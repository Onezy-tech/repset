#!/usr/bin/env node

/**
 * Test Redis connection and cache functionality
 */

require('dotenv').config();

async function testRedisConnection() {
    console.log('Testing Redis connection...');
    
    // Check if we should use Upstash Redis
    if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
        console.log('Using Upstash Redis via REST API');
        const { Redis } = require('@upstash/redis');
        
        const client = new Redis({
            url: process.env.UPSTASH_REDIS_REST_URL,
            token: process.env.UPSTASH_REDIS_REST_TOKEN,
        });

        try {
            // Test ping
            const pong = await client.ping();
            if (pong === 'PONG') {
                console.log('✓ Upstash Redis ping test passed');
            } else {
                console.error('✗ Upstash Redis ping test failed');
            }
            
            // Test basic operations
            await client.setex('test:key', 60, 'test:value');
            const value = await client.get('test:key');
            
            if (value === 'test:value') {
                console.log('✓ Upstash Redis read/write test passed');
            } else {
                console.error('✗ Upstash Redis read/write test failed');
            }
            
            // Cleanup
            await client.del('test:key');
            console.log('✓ Test cleanup completed');
            
        } catch (error) {
            console.error('✗ Upstash Redis connection test failed:', error.message);
        }
    } else {
        console.log('Using standard Redis client');
        const { createClient } = require('redis');
        
        const client = createClient({
            url: process.env.REDIS_URL || 'redis://localhost:6379',
            socket: {
                reconnectStrategy: (retries) => Math.min(retries * 50, 500)
            }
        });

        client.on('error', (err) => {
            console.error('Redis Client Error:', err);
        });

        client.on('connect', () => {
            console.log('✓ Redis Client Connected');
        });

        client.on('disconnect', () => {
            console.log('Redis Client Disconnected');
        });

        try {
            await client.connect();
            
            // Test basic operations
            await client.set('test:key', 'test:value', { EX: 60 });
            const value = await client.get('test:key');
            
            if (value === 'test:value') {
                console.log('✓ Redis read/write test passed');
            } else {
                console.error('✗ Redis read/write test failed');
            }
            
            // Test ping
            const pong = await client.ping();
            if (pong === 'PONG') {
                console.log('✓ Redis ping test passed');
            } else {
                console.error('✗ Redis ping test failed');
            }
            
            // Cleanup
            await client.del('test:key');
            console.log('✓ Test cleanup completed');
            
        } catch (error) {
            console.error('✗ Redis connection test failed:', error.message);
        } finally {
            try {
                await client.disconnect();
                console.log('✓ Redis client disconnected cleanly');
            } catch (error) {
                console.error('Error disconnecting Redis client:', error.message);
            }
        }
    }
}

// Run the test
testRedisConnection().catch(console.error);