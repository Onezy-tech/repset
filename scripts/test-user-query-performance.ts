/**
 * Test script to verify User.findUnique query performance
 * Run with: npm run test:user-query
 */

import { PrismaPg } from "@prisma/adapter-pg";
import * as dotenv from "dotenv";
import { Pool } from "pg";
import { PrismaClient } from "../src/lib/prisma/generated/client";

// Load environment variables
dotenv.config();

// Create PostgreSQL connection pool
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

// Create Prisma adapter
const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({
    adapter,
    log: [
        {
            emit: 'event',
            level: 'query',
        },
    ],
});

interface QueryLog {
    query: string;
    duration: number;
    params: string;
}

const queryLogs: QueryLog[] = [];

// Listen to query events
prisma.$on('query' as never, (e: any) => {
    queryLogs.push({
        query: e.query,
        duration: e.duration,
        params: e.params,
    });
});

async function testUserQueryPerformance() {
    console.log('🔍 Testing User.findUnique query performance...\n');

    try {
        // Get a sample clerkId from the database
        const sampleUser = await prisma.user.findFirst({
            select: { clerkId: true, email: true },
        });

        if (!sampleUser) {
            console.log('❌ No users found in database. Please seed data first.');
            return;
        }

        console.log(`📊 Testing with user: ${sampleUser.email}\n`);

        // Test 1: Cold query (no cache)
        console.log('Test 1: Cold query (first execution)');
        const start1 = performance.now();
        const result1 = await prisma.user.findUnique({
            where: { clerkId: sampleUser.clerkId },
            select: {
                id: true,
                clerkId: true,
                platformRoles: true,
                name: true,
                email: true,
            },
        });
        const duration1 = performance.now() - start1;
        console.log(`⏱️  Duration: ${duration1.toFixed(2)}ms`);
        console.log(`${duration1 < 50 ? '✅ GREEN' : duration1 < 200 ? '🟡 YELLOW' : '🔴 RED'}\n`);

        // Test 2: Warm query (should use query cache)
        console.log('Test 2: Warm query (second execution)');
        const start2 = performance.now();
        const result2 = await prisma.user.findUnique({
            where: { clerkId: sampleUser.clerkId },
            select: {
                id: true,
                clerkId: true,
                platformRoles: true,
                name: true,
                email: true,
            },
        });
        const duration2 = performance.now() - start2;
        console.log(`⏱️  Duration: ${duration2.toFixed(2)}ms`);
        console.log(`${duration2 < 50 ? '✅ GREEN' : duration2 < 200 ? '🟡 YELLOW' : '🔴 RED'}\n`);

        // Test 3: Multiple sequential queries
        console.log('Test 3: 10 sequential queries');
        const durations: number[] = [];
        for (let i = 0; i < 10; i++) {
            const start = performance.now();
            await prisma.user.findUnique({
                where: { clerkId: sampleUser.clerkId },
                select: {
                    id: true,
                    clerkId: true,
                    platformRoles: true,
                    name: true,
                    email: true,
                },
            });
            durations.push(performance.now() - start);
        }
        const avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
        const maxDuration = Math.max(...durations);
        const minDuration = Math.min(...durations);
        console.log(`⏱️  Average: ${avgDuration.toFixed(2)}ms`);
        console.log(`⏱️  Min: ${minDuration.toFixed(2)}ms`);
        console.log(`⏱️  Max: ${maxDuration.toFixed(2)}ms`);
        console.log(`${avgDuration < 50 ? '✅ GREEN' : avgDuration < 200 ? '🟡 YELLOW' : '🔴 RED'}\n`);

        // Test 4: Query by email (also has index)
        console.log('Test 4: Query by email (for comparison)');
        const start4 = performance.now();
        const result4 = await prisma.user.findUnique({
            where: { email: sampleUser.email },
            select: {
                id: true,
                clerkId: true,
                platformRoles: true,
                name: true,
                email: true,
            },
        });
        const duration4 = performance.now() - start4;
        console.log(`⏱️  Duration: ${duration4.toFixed(2)}ms`);
        console.log(`${duration4 < 50 ? '✅ GREEN' : duration4 < 200 ? '🟡 YELLOW' : '🔴 RED'}\n`);

        // Summary
        console.log('📈 Summary:');
        console.log('─'.repeat(50));
        console.log(`Cold query:        ${duration1.toFixed(2)}ms`);
        console.log(`Warm query:        ${duration2.toFixed(2)}ms`);
        console.log(`Average (10x):     ${avgDuration.toFixed(2)}ms`);
        console.log(`Email query:       ${duration4.toFixed(2)}ms`);
        console.log('─'.repeat(50));

        // Performance rating
        const overallAvg = (duration1 + duration2 + avgDuration + duration4) / 4;
        console.log(`\n🎯 Overall Performance: ${overallAvg.toFixed(2)}ms`);
        if (overallAvg < 50) {
            console.log('✅ EXCELLENT - Queries are fast and optimized!');
        } else if (overallAvg < 200) {
            console.log('🟡 GOOD - Queries are acceptable but could be improved');
        } else {
            console.log('🔴 POOR - Queries need optimization!');
            console.log('\n💡 Recommendations:');
            console.log('   1. Run: psql -f scripts/optimize-user-queries.sql');
            console.log('   2. Check database connection latency');
            console.log('   3. Verify indexes are being used: EXPLAIN ANALYZE');
            console.log('   4. Consider connection pooling optimization');
        }

        // Show query logs if available
        if (queryLogs.length > 0) {
            console.log('\n📝 Database Query Logs:');
            console.log('─'.repeat(50));
            queryLogs.slice(0, 3).forEach((log, i) => {
                console.log(`Query ${i + 1}: ${log.duration}ms`);
                console.log(`SQL: ${log.query.substring(0, 100)}...`);
            });
        }
    } catch (error) {
        console.error('❌ Error testing query performance:', error);
    } finally {
        await prisma.$disconnect();
        await pool.end();
    }
}

// Run the test
testUserQueryPerformance();
