#!/usr/bin/env node

/**
 * Test script for Custom ExerciseDB API connection
 * Run with: node scripts/test-exercise-api.js
 */

require('dotenv').config();

async function testExerciseApiConnection() {
    const baseUrl = process.env.EXERCISE_API_BASE_URL || 'https://onezy-exercisedb.vercel.app/api/v1';
    
    console.log('🔍 Testing Custom ExerciseDB API connection...');
    console.log(`📋 Using API base URL: ${baseUrl}`);

    const endpoints = [
        { name: 'Exercises (first 5)', url: `${baseUrl}/exercises?limit=5` },
        { name: 'Exercises (with pagination)', url: `${baseUrl}/exercises?limit=3&offset=10` },
        { name: 'Exercise by ID', url: `${baseUrl}/exercises/VPPtusI` },
    ];

    for (const endpoint of endpoints) {
        try {
            console.log(`\n🧪 Testing ${endpoint.name}...`);
            
            const response = await fetch(endpoint.url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            if (!response.ok) {
                if (response.status === 404) {
                    console.error(`❌ ${endpoint.name}: Not Found - Check the endpoint URL`);
                } else if (response.status === 429) {
                    console.error(`❌ ${endpoint.name}: Rate limit exceeded`);
                } else if (response.status >= 500) {
                    console.error(`❌ ${endpoint.name}: Server error - ${response.status}`);
                } else {
                    console.error(`❌ ${endpoint.name}: HTTP ${response.status} - ${response.statusText}`);
                }
                continue;
            }

            const data = await response.json();
            
            if (data.success) {
                if (Array.isArray(data.data)) {
                    console.log(`✅ ${endpoint.name}: Success! Got ${data.data.length} items`);
                    if (data.data.length > 0) {
                        console.log(`   Sample: ${JSON.stringify(data.data[0], null, 2).substring(0, 150)}...`);
                    }
                } else if (data.data) {
                    console.log(`✅ ${endpoint.name}: Success! Got single item`);
                    console.log(`   Data: ${JSON.stringify(data.data, null, 2).substring(0, 150)}...`);
                } else {
                    console.log(`✅ ${endpoint.name}: Success! Response:`, data);
                }
                
                if (data.metadata) {
                    console.log(`   Metadata: Total exercises: ${data.metadata.totalExercises}, Pages: ${data.metadata.totalPages}`);
                }
            } else {
                console.error(`❌ ${endpoint.name}: API returned success: false -`, data.message || 'Unknown error');
            }

        } catch (error) {
            console.error(`❌ ${endpoint.name}: Network error -`, error.message);
        }
    }

    console.log('\n🎉 API connection test completed!');
    console.log('\nIf all tests passed, your custom ExerciseDB API is working correctly.');
    console.log('You can now restart your development server and the exercise features should work.');
}

// Run the test
testExerciseApiConnection().catch(console.error);