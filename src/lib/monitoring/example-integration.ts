/**
 * Example integration showing how to use the OpenAI monitoring system
 */

import { openaiLogger } from './openai-logger';
import { openaiMetricsAggregator } from './openai-metrics-aggregator';
import { openaiUsageTracker } from './openai-usage-tracker';

/**
 * Example function demonstrating monitoring integration
 */
export function demonstrateMonitoring() {
    console.log('=== OpenAI Monitoring System Demo ===\n');

    // 1. Record some sample usage events
    console.log('1. Recording sample usage events...');

    // Successful request
    openaiUsageTracker.recordUsage({
        requestId: 'demo-req-1',
        userId: 'demo-user',
        model: 'gpt-3.5-turbo',
        success: true,
        responseTime: 1500,
        tokensUsed: {
            promptTokens: 150,
            completionTokens: 75,
            totalTokens: 225,
        },
        fromCache: false,
        rateLimited: false,
    });

    // Cached request
    openaiUsageTracker.recordUsage({
        requestId: 'demo-req-2',
        userId: 'demo-user',
        model: 'gpt-3.5-turbo',
        success: true,
        responseTime: 50,
        tokensUsed: {
            promptTokens: 100,
            completionTokens: 50,
            totalTokens: 150,
        },
        fromCache: true,
        rateLimited: false,
    });

    // Failed request
    openaiUsageTracker.recordUsage({
        requestId: 'demo-req-3',
        userId: 'demo-user',
        model: 'gpt-4',
        success: false,
        responseTime: 30000,
        tokensUsed: {
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
        },
        fromCache: false,
        rateLimited: true,
        errorType: 'rate_limit',
    });

    // 2. Get usage metrics
    console.log('\n2. Current usage metrics:');
    const metrics = openaiUsageTracker.getUsageMetrics();
    console.log(`- Total requests: ${metrics.totalRequests}`);
    console.log(`- Successful requests: ${metrics.successfulRequests}`);
    console.log(`- Failed requests: ${metrics.failedRequests}`);
    console.log(`- Cache hits: ${metrics.cacheHits}`);
    console.log(`- Total tokens used: ${metrics.totalTokensUsed}`);
    console.log(`- Estimated total cost: $${metrics.estimatedTotalCost.toFixed(4)}`);
    console.log(`- Average response time: ${metrics.averageResponseTime.toFixed(0)}ms`);
    console.log(`- Rate limit hits: ${metrics.rateLimitHits}`);

    // 3. Show model usage breakdown
    console.log('\n3. Model usage breakdown:');
    Object.entries(metrics.modelUsage).forEach(([model, usage]) => {
        console.log(`- ${model}:`);
        console.log(`  - Requests: ${usage.requests}`);
        console.log(`  - Tokens: ${usage.tokens}`);
        console.log(`  - Cost: $${usage.cost.toFixed(4)}`);
    });

    // 4. Get performance summary
    console.log('\n4. Performance summary:');
    const summary = openaiUsageTracker.getPerformanceSummary();
    console.log(`- Error rate: ${summary.currentStatus.errorRate.toFixed(1)}%`);
    console.log(`- Average response time: ${summary.currentStatus.averageResponseTime.toFixed(0)}ms`);
    console.log(`- Estimated hourly cost: $${summary.currentStatus.estimatedHourlyCost.toFixed(4)}`);

    // 5. Show recent errors
    console.log('\n5. Recent errors:');
    const errors = openaiUsageTracker.getRecentErrors(5);
    errors.forEach((error, index) => {
        console.log(`- Error ${index + 1}:`);
        console.log(`  - Request ID: ${error.requestId}`);
        console.log(`  - Model: ${error.model}`);
        console.log(`  - Error type: ${error.errorType || 'unknown'}`);
        console.log(`  - Response time: ${error.responseTime}ms`);
        console.log(`  - Rate limited: ${error.rateLimited}`);
    });

    // 6. Demonstrate cost calculation
    console.log('\n6. Cost calculation examples:');
    const gpt35Cost = openaiUsageTracker.calculateCost('gpt-3.5-turbo', {
        promptTokens: 1000,
        completionTokens: 500,
        totalTokens: 1500,
    });
    console.log(`- GPT-3.5-turbo (1000 prompt + 500 completion tokens): $${gpt35Cost.toFixed(4)}`);

    const gpt4Cost = openaiUsageTracker.calculateCost('gpt-4', {
        promptTokens: 1000,
        completionTokens: 500,
        totalTokens: 1500,
    });
    console.log(`- GPT-4 (1000 prompt + 500 completion tokens): $${gpt4Cost.toFixed(4)}`);

    // 7. Show cost breakdown
    console.log('\n7. Cost breakdown example:');
    const costBreakdown = openaiUsageTracker.getCostBreakdown('gpt-3.5-turbo', {
        promptTokens: 1000,
        completionTokens: 500,
        totalTokens: 1500,
    });
    console.log(`- Model: ${costBreakdown.model}`);
    console.log(`- Prompt tokens: ${costBreakdown.promptTokens} ($${costBreakdown.promptCost.toFixed(4)})`);
    console.log(`- Completion tokens: ${costBreakdown.completionTokens} ($${costBreakdown.completionCost.toFixed(4)})`);
    console.log(`- Total cost: $${costBreakdown.totalCost.toFixed(4)}`);

    // 8. Demonstrate logging (without sensitive data)
    console.log('\n8. Logging examples:');
    openaiLogger.logRequestDetails(
        'demo-req-detailed',
        'gpt-3.5-turbo',
        [
            { role: 'system', content: 'You are a helpful assistant.' },
            { role: 'user', content: 'Hello, how are you?' },
        ],
        {
            temperature: 0.7,
            maxTokens: 150,
            userId: 'demo-user',
        }
    );

    openaiLogger.logTokenUsage(
        'demo-req-tokens',
        'gpt-3.5-turbo',
        { promptTokens: 25, completionTokens: 15, totalTokens: 40 },
        0.00008
    );

    // 9. Generate aggregated metrics
    console.log('\n9. Aggregated metrics example:');
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    const aggregatedMetrics = openaiMetricsAggregator.generateAggregatedMetrics({
        start: oneHourAgo,
        end: now,
        duration: '1h',
    });

    console.log(`- Period: ${aggregatedMetrics.period.duration}`);
    console.log(`- Total requests: ${aggregatedMetrics.usage.totalRequests}`);
    console.log(`- Request trend: ${aggregatedMetrics.trends.requestTrend}`);
    console.log(`- Cost trend: ${aggregatedMetrics.trends.costTrend}`);
    console.log(`- Alerts: ${aggregatedMetrics.alerts.length}`);
    console.log(`- Recommendations: ${aggregatedMetrics.recommendations.length}`);

    if (aggregatedMetrics.alerts.length > 0) {
        console.log('\n   Active alerts:');
        aggregatedMetrics.alerts.forEach((alert, index) => {
            console.log(`   - Alert ${index + 1}: ${alert.message} (${alert.severity})`);
        });
    }

    if (aggregatedMetrics.recommendations.length > 0) {
        console.log('\n   Recommendations:');
        aggregatedMetrics.recommendations.forEach((rec, index) => {
            console.log(`   - Recommendation ${index + 1}: ${rec.message}`);
            console.log(`     Impact: ${rec.estimatedImpact}`);
        });
    }

    console.log('\n=== Demo Complete ===');
}

// Export for use in other parts of the application
export {
    openaiLogger,
    openaiMetricsAggregator, openaiUsageTracker
};
