/**
 * Database Performance Diagnostic Script
 * Run with: npx tsx scripts/diagnose-db-performance.ts
 */

import * as dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

async function diagnosePerformance() {
    console.log('🔍 Database Performance Diagnostics\n');
    console.log('='.repeat(80));

    try {
        // Test 1: Connection latency
        console.log('\n📡 Test 1: Connection Latency');
        const connectionStart = Date.now();
        const client = await pool.connect();
        const connectionTime = Date.now() - connectionStart;
        console.log(`   Connection time: ${connectionTime}ms`);

        if (connectionTime > 500) {
            console.log('   ⚠️  WARNING: Connection is very slow (>500ms)');
            console.log('   💡 Consider using direct connection instead of pooler');
        } else if (connectionTime > 200) {
            console.log('   ⚠️  Connection is slow (>200ms)');
        } else {
            console.log('   ✅ Connection is fast');
        }

        // Test 2: Simple query latency
        console.log('\n📊 Test 2: Simple Query Latency');
        const simpleStart = Date.now();
        await client.query('SELECT 1');
        const simpleTime = Date.now() - simpleStart;
        console.log(`   Simple query time: ${simpleTime}ms`);

        if (simpleTime > 100) {
            console.log('   ⚠️  WARNING: Even simple queries are slow');
        } else {
            console.log('   ✅ Simple queries are fast');
        }

        // Test 3: User table query
        console.log('\n👤 Test 3: User Table Query');
        const userStart = Date.now();
        const userResult = await client.query('SELECT COUNT(*) FROM "User"');
        const userTime = Date.now() - userStart;
        console.log(`   User count query time: ${userTime}ms`);
        console.log(`   Total users: ${userResult.rows[0].count}`);

        // Test 4: Check indexes
        console.log('\n📑 Test 4: Index Analysis');
        const indexQuery = `
            SELECT 
                schemaname,
                tablename,
                indexname,
                indexdef
            FROM pg_indexes
            WHERE schemaname = 'public'
            AND tablename IN ('User', 'Gym', 'Payment', 'GymSubscription', 'Attendance')
            ORDER BY tablename, indexname;
        `;
        const indexResult = await client.query(indexQuery);
        console.log(`   Total indexes found: ${indexResult.rows.length}`);

        // Group by table
        const indexesByTable: Record<string, number> = {};
        indexResult.rows.forEach(row => {
            indexesByTable[row.tablename] = (indexesByTable[row.tablename] || 0) + 1;
        });

        console.log('\n   Indexes per table:');
        Object.entries(indexesByTable).forEach(([table, count]) => {
            console.log(`   - ${table}: ${count} indexes`);
        });

        // Test 5: Table sizes
        console.log('\n💾 Test 5: Table Sizes');
        const sizeQuery = `
            SELECT 
                tablename,
                pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size,
                pg_total_relation_size(schemaname||'.'||tablename) AS bytes
            FROM pg_tables
            WHERE schemaname = 'public'
            AND tablename IN ('User', 'Gym', 'Payment', 'GymSubscription', 'Attendance')
            ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
        `;
        const sizeResult = await client.query(sizeQuery);
        sizeResult.rows.forEach(row => {
            console.log(`   - ${row.tablename}: ${row.size}`);
        });

        // Test 6: Connection info
        console.log('\n🔗 Test 6: Connection Information');
        const connInfo = await client.query(`
            SELECT 
                inet_server_addr() as server_ip,
                inet_server_port() as server_port,
                version() as postgres_version
        `);
        console.log(`   Server: ${connInfo.rows[0].server_ip}:${connInfo.rows[0].server_port}`);
        console.log(`   Version: ${connInfo.rows[0].postgres_version.split(',')[0]}`);

        // Test 7: Active connections
        console.log('\n👥 Test 7: Active Connections');
        const activeConn = await client.query(`
            SELECT count(*) as active_connections
            FROM pg_stat_activity
            WHERE state = 'active';
        `);
        console.log(`   Active connections: ${activeConn.rows[0].active_connections}`);

        // Test 8: Slow query simulation
        console.log('\n🐌 Test 8: Complex Query Performance');
        const complexStart = Date.now();
        await client.query(`
            SELECT u.id, u.name, u.email
            FROM "User" u
            LEFT JOIN "AdminProfile" ap ON u.id = ap."userId"
            LEFT JOIN "MemberProfile" mp ON u.id = mp."userId"
            LIMIT 10;
        `);
        const complexTime = Date.now() - complexStart;
        console.log(`   Complex query time: ${complexTime}ms`);

        if (complexTime > 500) {
            console.log('   ⚠️  WARNING: Complex queries are very slow');
        } else if (complexTime > 200) {
            console.log('   ⚠️  Complex queries are slow');
        } else {
            console.log('   ✅ Complex queries are fast');
        }

        client.release();

        // Summary
        console.log('\n' + '='.repeat(80));
        console.log('📋 Summary & Recommendations\n');

        if (connectionTime > 500 || simpleTime > 100) {
            console.log('❌ CRITICAL: Database connection is extremely slow');
            console.log('\n   Immediate actions:');
            console.log('   1. Switch from pooler to direct connection');
            console.log('   2. Check if Neon project is in cold start (free tier)');
            console.log('   3. Verify server and database are in same region');
            console.log('   4. Consider upgrading Neon plan');
        } else if (connectionTime > 200 || complexTime > 200) {
            console.log('⚠️  WARNING: Database performance is suboptimal');
            console.log('\n   Recommended actions:');
            console.log('   1. Apply missing indexes');
            console.log('   2. Consider using direct connection');
            console.log('   3. Enable connection pooling');
        } else {
            console.log('✅ Database performance looks good');
            console.log('\n   Optional optimizations:');
            console.log('   1. Add Redis caching for frequently accessed data');
            console.log('   2. Monitor query performance over time');
        }

        console.log('\n' + '='.repeat(80));

    } catch (error) {
        console.error('❌ Error during diagnostics:', error);
    } finally {
        await pool.end();
    }
}

diagnosePerformance();
