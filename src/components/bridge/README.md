# Bridge Installation Command Management Interface

This directory contains the components for managing bridge installation commands, providing administrators with comprehensive tools to monitor, troubleshoot, and analyze bridge installations.

## Components

### InstallationCommandManager
The main interface component that provides:
- **Active Command Monitoring**: View all active, used, expired, and revoked installation commands
- **Command Status Tracking**: Real-time status updates and usage statistics
- **Command Revocation**: Ability to revoke active commands for security
- **Installation Progress**: View detailed installation logs and progress
- **Analytics Integration**: Access to installation analytics and performance metrics
- **Troubleshooting Tools**: Built-in troubleshooter for common installation issues

### InstallationCommandDetails
A detailed modal view for individual installation commands featuring:
- **Command Information**: Complete command metadata and status
- **Installation Logs**: Detailed step-by-step installation progress
- **System Information**: Detected system requirements and configuration
- **Error Analysis**: Detailed error information and context
- **Real-time Updates**: Live progress tracking during installation

### InstallationTroubleshooter
A comprehensive troubleshooting interface that provides:
- **Common Issues Database**: Pre-defined solutions for frequent problems
- **Symptom-based Search**: Find solutions by searching symptoms
- **Step-by-step Solutions**: Detailed remediation steps with commands
- **System Diagnostics**: Automated checks for common issues
- **Resource Links**: Direct links to documentation and support tools

### InstallationAnalyticsDashboard
Analytics and performance monitoring dashboard featuring:
- **Success Rate Tracking**: Installation success/failure statistics
- **Performance Metrics**: Average installation times and bottlenecks
- **Error Analysis**: Common error patterns and frequency
- **System Analytics**: OS, PowerShell version, and architecture statistics
- **Trend Analysis**: Historical installation performance data

## Features

### Command Management
- Generate secure, time-limited installation commands
- Monitor command usage and status in real-time
- Revoke commands for security purposes
- Track command execution details (IP, user agent, timing)

### Installation Monitoring
- Real-time installation progress tracking
- Detailed logging of each installation step
- Error capture and analysis
- System requirement validation

### Analytics & Reporting
- Installation success rate metrics
- Performance benchmarking
- Error pattern analysis
- System compatibility statistics

### Troubleshooting
- Common issue identification and resolution
- Automated diagnostic checks
- Step-by-step remediation guides
- Resource and documentation links

## Usage

### Basic Usage
```tsx
import { InstallationCommandManager } from '@/components/bridge/InstallationCommandManager';

function BridgeManagementPage({ gymId }: { gymId: string }) {
  return <InstallationCommandManager gymId={gymId} />;
}
```

### Individual Components
```tsx
import { InstallationTroubleshooter } from '@/components/bridge/InstallationTroubleshooter';
import { InstallationAnalyticsDashboard } from '@/components/bridge/InstallationAnalyticsDashboard';

// Use troubleshooter standalone
<InstallationTroubleshooter gymId={gymId} />

// Use analytics dashboard standalone
<InstallationAnalyticsDashboard gymId={gymId} timeRange="7d" />
```

## API Integration

The components integrate with the following tRPC endpoints:

- `bridgeManagement.getInstallationCommandStatus` - Fetch command status and logs
- `bridgeManagement.revokeInstallationCommand` - Revoke active commands
- `bridgeManagement.getInstallationAnalytics` - Fetch analytics data
- `bridgeManagement.getInstallationPerformanceMetrics` - Fetch performance data

## Database Models

The interface relies on these Prisma models:

- `InstallationCommand` - Command metadata and status
- `InstallationLog` - Step-by-step installation logs
- `InstallationTelemetry` - Analytics and telemetry data
- `InstallationProgress` - Real-time progress tracking
- `InstallationMetrics` - Performance metrics

## Security Features

- **Command Expiration**: All commands have time-based expiration
- **Signature Validation**: HMAC signatures prevent tampering
- **IP Tracking**: Monitor command execution location
- **Revocation Support**: Immediate command invalidation
- **Audit Logging**: Complete audit trail of all actions

## Performance Considerations

- **Lazy Loading**: Components load data on-demand
- **Real-time Updates**: Efficient polling for live data
- **Pagination**: Large datasets are paginated
- **Caching**: Appropriate caching for analytics data
- **Error Boundaries**: Graceful error handling

## Testing

The components include comprehensive test coverage:

```bash
# Run component tests
npm test -- InstallationCommandManager

# Run integration tests
npm test -- bridge/installation
```

## Troubleshooting

### Common Issues

1. **Commands not loading**: Check user permissions and gym access
2. **Real-time updates not working**: Verify WebSocket connection
3. **Analytics data missing**: Ensure telemetry is enabled
4. **Performance issues**: Check database indexes and query optimization

### Debug Mode

Enable debug logging by setting:
```env
DEBUG_INSTALLATION_COMMANDS=true
```

## Contributing

When adding new features:

1. Update the corresponding API endpoints
2. Add database migrations if needed
3. Include comprehensive tests
4. Update documentation
5. Follow the existing component patterns

## Related Documentation

- [Bridge Installation Guide](../../../docs/bridge-installation.md)
- [API Documentation](../../../docs/api/bridge-management.md)
- [Database Schema](../../../docs/database/bridge-models.md)
- [Security Guidelines](../../../docs/security/installation-commands.md)