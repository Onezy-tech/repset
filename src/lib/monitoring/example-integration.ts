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
    // 1. Record some sample usage events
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
    const metrics = openaiUsageTracker.getUsageMetrics();
    console.log(`Total requests: ${metrics.totalRequests}`);
    console.log(`Average response time: ${metrics.averageResponseTime}ms`);
    // 3. Show model usage breakdown
    Object.entries(metrics.modelUsage).forEach(([model, usage]) => {
        console.log(`Model ${model}: ${usage.requests} requests, ${usage.tokens} tokens`);
    });

    // 4. Get performance summary
    const summary = openaiUsageTracker.getPerformanceSummary();
    console.log(`Cache hit rate: ${(summary.currentStatus.errorRate * 100).toFixed(2)}%`);
    console.log(`Average response time: ${summary.currentStatus.averageResponseTime}ms`);
    console.log(`Success rate: ${(100 - summary.currentStatus.errorRate).toFixed(2)}%`);

    // 5. Show recent errors
    const errors = openaiUsageTracker.getRecentErrors(5);
    errors.forEach((error, index) => {
        console.log(`Error ${index + 1}: ${error.errorType} - ${error.timestamp}`);
    });

    // 6. Demonstrate cost calculation
    const gpt35Cost = openaiUsageTracker.calculateCost('gpt-3.5-turbo', {
        promptTokens: 1000,
        completionTokens: 500,
        totalTokens: 1500,
    });
    console.log(`GPT-3.5 Turbo cost: $${gpt35Cost.toFixed(4)}`);

    const gpt4Cost = openaiUsageTracker.calculateCost('gpt-4', {
        promptTokens: 1000,
        completionTokens: 500,
        totalTokens: 1500,
    });
    console.log(`GPT-4 cost: $${gpt4Cost.toFixed(4)}`);

    // 7. Show cost breakdown
    const costBreakdown = openaiUsageTracker.getCostBreakdown('gpt-3.5-turbo', {
        promptTokens: 1000,
        completionTokens: 500,
        totalTokens: 1500,
    });
    console.log(`Prompt cost: $${costBreakdown.promptCost.toFixed(4)}`);
    console.log(`Completion cost: $${costBreakdown.completionCost.toFixed(4)}`);
    console.log(`Total cost: $${costBreakdown.totalCost.toFixed(4)}`);

    // 8. Demonstrate logging (without sensitive data)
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
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    const aggregatedMetrics = openaiMetricsAggregator.generateAggregatedMetrics({
        start: oneHourAgo,
        end: now,
        duration: '1h',
    });

    if (aggregatedMetrics.alerts.length > 0) {
        console.log('\n=== Alerts ===');
        aggregatedMetrics.alerts.forEach((alert, index) => {
            console.log(`Alert ${index + 1}: ${alert.type} - ${alert.message}`);
        });
    }

    if (aggregatedMetrics.recommendations.length > 0) {
        console.log('\n=== Recommendations ===');
        aggregatedMetrics.recommendations.forEach((rec, index) => {
            console.log(`${index + 1}. ${rec.message}`);
        });
    }

    console.log('\n=== Monitoring demonstration completed ===');
}

// Export for use in other parts of the application
export {
    openaiLogger,
    openaiMetricsAggregator, openaiUsageTracker
};
