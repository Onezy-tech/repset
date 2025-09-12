# Security Monitoring and Alerting System

This comprehensive security monitoring and alerting system provides real-time threat detection, automated alerting, and integration with external monitoring tools for the RBAC system.

## Overview

The system consists of several interconnected components that work together to provide comprehensive security monitoring:

1. **Real-time Security Event Stream** - Processes security events in real-time
2. **Automated Threat Detection** - Uses configurable rules to detect suspicious patterns
3. **Security Dashboard** - Provides comprehensive metrics and analytics
4. **Security Alerting Service** - Manages alert rules and notifications
5. **External Integrations** - Connects with external monitoring tools
6. **Integration Service** - Orchestrates all components

## Components

### 1. Security Event Stream (`securityEventStream.ts`)

Provides real-time event processing with:
- Event buffering and management
- Risk score calculation
- Event type classification (violations, threats, suspicious activity)
- Real-time event emission for listeners

**Key Features:**
- Singleton pattern for global access
- Configurable buffer size (default: 1000 events)
- Automatic risk score calculation
- Event type filtering and querying

### 2. Threat Detection Engine (`threatDetection.ts`)

Automated threat detection with configurable rules:
- Multiple failed access attempts detection
- Admin privilege escalation attempts
- Cross-gym unauthorized access
- Rapid successive requests (bot detection)
- Suspicious IP behavior patterns

**Key Features:**
- Pluggable rule system
- Confidence scoring (0-100)
- Historical context analysis
- Custom rule creation support

### 3. Security Dashboard (`securityDashboard.ts`)

Comprehensive security analytics and monitoring:
- Real-time metrics and statistics
- Alert management
- User and resource analytics
- Hourly activity patterns
- Risk score calculation

**Key Features:**
- Real-time dashboard metrics
- Gym-specific security metrics
- Alert lifecycle management
- Historical trend analysis

### 4. Security Alerting Service (`securityAlertingService.ts`)

Advanced alerting system with:
- Configurable alert rules
- Multiple notification channels
- Suspicious activity pattern detection
- Alert cooldown periods
- Rule testing capabilities

**Key Features:**
- Pattern-based alert conditions
- Multiple action types (email, webhook, log, external systems)
- Alert rule testing and validation
- Notification retry mechanisms

### 5. External Integrations (`externalIntegrations.ts`)

Integration with external monitoring tools:
- Datadog integration
- Splunk integration
- Elasticsearch integration
- New Relic integration
- PagerDuty integration
- Slack/Teams integration

**Key Features:**
- Multi-tool support
- Configurable retry logic
- Integration health monitoring
- Batch event processing

### 6. Security Monitoring Service (`securityMonitoringService.ts`)

Main orchestration service that:
- Initializes all components
- Processes security events
- Manages configuration
- Provides system status

**Key Features:**
- Centralized configuration
- Graceful startup/shutdown
- Health monitoring
- Performance optimization

### 7. Alerting Integration Service (`alertingIntegration.ts`)

Connects monitoring with alerting:
- Real-time event processing
- Batch processing for external tools
- Alert routing and distribution
- Integration status monitoring

**Key Features:**
- Event batching for performance
- Configurable alert routing
- External tool health monitoring
- Real-time and batch processing modes

## Usage Examples

### Basic Setup

```typescript
import { securityMonitoringService } from './securityMonitoringService';
import { alertingIntegrationService } from '../alerting/alertingIntegration';

// Initialize the system
await securityMonitoringService.initialize();
await alertingIntegrationService.initialize();
```

### Processing Security Events

```typescript
import { securityMonitoringService } from './securityMonitoringService';

const securityEvent = {
  id: 'event-123',
  userId: 'user-456',
  action: 'access_admin_panel',
  resource: 'admin_dashboard',
  result: 'DENIED',
  severity: 'HIGH',
  ipAddress: '192.168.1.100',
  userAgent: 'Mozilla/5.0...',
  timestamp: new Date()
};

await securityMonitoringService.processSecurityEvent(securityEvent);
```

### Getting Dashboard Metrics

```typescript
import { securityDashboard } from './securityDashboard';

// Get metrics for last 24 hours
const metrics = await securityDashboard.getDashboardMetrics(24);

console.log(`Total Events: ${metrics.overview.totalEvents}`);
console.log(`Security Violations: ${metrics.overview.securityViolations}`);
console.log(`Risk Score: ${metrics.overview.riskScore}/100`);
```

### Creating Custom Alert Rules

```typescript
import { securityAlertingService } from '../alerting/securityAlertingService';

securityAlertingService.addAlertRule({
  id: 'custom_rule',
  name: 'Custom Security Rule',
  description: 'Detects specific security patterns',
  enabled: true,
  conditions: [
    {
      type: 'PATTERN_MATCH',
      operator: 'EQUALS',
      value: 'CRITICAL',
      field: 'severity'
    }
  ],
  actions: [
    {
      type: 'EMAIL',
      enabled: true,
      config: {
        recipients: ['security@company.com'],
        subject: 'Critical Security Alert'
      }
    }
  ],
  cooldownPeriod: 15,
  priority: 'CRITICAL',
  createdAt: new Date(),
  updatedAt: new Date()
});
```

### Configuring External Integrations

```typescript
import { externalMonitoringIntegrations } from '../alerting/externalIntegrations';

// Configure Slack integration
externalMonitoringIntegrations.configureIntegration('SLACK', {
  type: 'SLACK',
  enabled: true,
  webhookUrl: process.env.SLACK_WEBHOOK_URL,
  channel: '#security-alerts',
  retryAttempts: 3,
  timeout: 5000
});
```

## Configuration

### Environment Variables

```bash
# External integrations
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
DATADOG_API_KEY=your_datadog_api_key
PAGERDUTY_API_KEY=your_pagerduty_api_key
SECURITY_WEBHOOK_URL=https://your-security-webhook.com

# Monitoring settings
SECURITY_MONITORING_ENABLED=true
THREAT_DETECTION_ENABLED=true
EXTERNAL_INTEGRATIONS_ENABLED=true
```

### Default Configuration

```typescript
const defaultConfig = {
  enableRealTimeMonitoring: true,
  enableThreatDetection: true,
  enableAutomaticAlerting: true,
  threatDetectionRules: [
    'multiple_failed_attempts',
    'admin_escalation_attempt',
    'cross_gym_access',
    'rapid_requests',
    'suspicious_ip'
  ],
  alertThresholds: {
    criticalEventThreshold: 5,
    highRiskScoreThreshold: 80,
    violationRateThreshold: 0.3
  },
  retentionPeriod: 90 // days
};
```

## Testing

The system includes comprehensive test suites:

- `securityEventStream.test.ts` - Tests event stream functionality
- `threatDetection.test.ts` - Tests threat detection rules
- `securityAlertingService.test.ts` - Tests alerting system

Run tests with:
```bash
npm test src/server/services/security/monitoring/__tests__/
```

## Performance Considerations

### Event Processing
- Events are processed asynchronously to avoid blocking main application flow
- Configurable batch processing for external integrations
- Event buffer management to prevent memory issues

### Caching
- Dashboard metrics are cached for performance
- Threat detection context is optimized for frequent access
- Alert cooldowns prevent spam

### Scalability
- Singleton pattern ensures single instance per process
- Event batching reduces external API calls
- Configurable timeouts and retry logic

## Security Considerations

### Data Protection
- Sensitive information is sanitized before logging
- PII is not included in external integrations
- Audit trails are maintained for all security events

### Access Control
- Dashboard access requires appropriate permissions
- Alert configuration requires admin privileges
- External integration keys are securely stored

### Monitoring
- System health is continuously monitored
- Failed integrations are logged and alerted
- Performance metrics are tracked

## Troubleshooting

### Common Issues

1. **External Integration Failures**
   - Check API keys and endpoints
   - Verify network connectivity
   - Review integration logs

2. **High Memory Usage**
   - Adjust event buffer sizes
   - Increase batch processing frequency
   - Monitor event volume

3. **Performance Issues**
   - Enable caching
   - Optimize threat detection rules
   - Adjust processing intervals

### Debugging

Enable debug logging:
```typescript
// Set log level to debug
console.log('Debug mode enabled for security monitoring');
```

Check system status:
```typescript
const status = await securityMonitoringService.getSecurityStatus();
console.log('System Status:', status);
```

## Requirements Satisfied

This implementation satisfies the following requirements:

- **Requirement 5.1**: Comprehensive audit logging for all permission checks
- **Requirement 5.4**: Automated threat detection and suspicious activity monitoring
- **Requirement 5.5**: Integration with external security monitoring tools

The system provides:
- Real-time security event processing
- Automated threat detection algorithms
- Security dashboard for administrators
- Alert rules for suspicious activity patterns
- Notification system for security violations
- Integration with external security monitoring tools

## Future Enhancements

Potential improvements include:
- Machine learning-based threat detection
- Advanced correlation analysis
- Custom dashboard widgets
- Mobile app notifications
- Integration with more external tools
- Advanced analytics and reporting