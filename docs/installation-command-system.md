# Installation Command System

The Installation Command System provides secure, automated bridge installation through cryptographically signed PowerShell commands.

## Overview

This system enables gym administrators to install the RepSet Bridge with a single PowerShell command that:
- Downloads the latest bridge executable
- Configures authentication automatically
- Sets up Windows service
- Starts the bridge service
- Verifies platform connection

## Architecture

### Components

1. **Installation Command Generator** - Creates secure, time-limited installation commands
2. **HMAC Signature System** - Prevents command tampering using cryptographic signatures
3. **Background Cleanup Jobs** - Automatically expires and cleans up old commands
4. **Installation Progress Logging** - Tracks installation steps and errors
5. **Bridge Configuration Manager** - Automatically configures bridge credentials

### Security Features

- **HMAC-SHA256 Signatures** - Prevents command tampering
- **Time-based Expiration** - Commands expire after 24 hours
- **Unique Nonces** - Prevents replay attacks
- **IP Address Tracking** - Logs installation source
- **Automatic Revocation** - Old commands are revoked when new ones are generated

## API Endpoints

### Generate Installation Command

```typescript
// Generate a new installation command
const result = await trpc.bridgeManagement.generateInstallationCommand.mutate({
  gymId: 'gym_123',
  options: {
    autoStart: true,
    enableTelemetry: true,
    enableAutoUpdates: true
  }
});

console.log(result.command.powershellCommand);
// Outputs: PowerShell command ready to copy and run
```

### Validate Installation Command (Internal)

```typescript
// Called by PowerShell installer to validate and use command
const result = await trpc.bridgeManagement.validateInstallationCommand.mutate({
  pairCode: 'ABCD1234',
  signature: 'abc123...',
  nonce: 'unique-nonce',
  gymId: 'gym_123',
  expiresAt: '2024-01-16T12:00:00Z',
  platformEndpoint: 'https://repset.onezy.in',
  ipAddress: '192.168.1.100',
  userAgent: 'PowerShell/7.0'
});

// Returns bridge configuration for installation
```

### Log Installation Progress (Internal)

```typescript
// Called by PowerShell installer to log progress
await trpc.bridgeManagement.logInstallationProgress.mutate({
  nonce: 'unique-nonce',
  step: 'DOWNLOAD',
  status: 'COMPLETED',
  message: 'Bridge executable downloaded successfully',
  systemInfo: {
    os: 'Windows 11',
    powershellVersion: '7.0',
    architecture: 'x64'
  }
});
```

### Get Installation Status

```typescript
// Check installation command status and logs
const status = await trpc.bridgeManagement.getInstallationCommandStatus.query({
  gymId: 'gym_123',
  commandId: 'cmd_123' // Optional - gets latest if not specified
});

console.log(status.commands[0].logs);
// Shows installation progress and any errors
```

### Revoke Installation Command

```typescript
// Revoke an active installation command
await trpc.bridgeManagement.revokeInstallationCommand.mutate({
  commandId: 'cmd_123'
});
```

## Database Schema

### InstallationCommand

```sql
CREATE TABLE installation_commands (
  id TEXT PRIMARY KEY,
  gym_id TEXT NOT NULL REFERENCES gyms(id),
  pair_code TEXT NOT NULL,
  platform_endpoint TEXT NOT NULL,
  signature TEXT NOT NULL,
  nonce TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, USED, EXPIRED, REVOKED
  expires_at TIMESTAMP NOT NULL,
  used_at TIMESTAMP,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### InstallationLog

```sql
CREATE TABLE installation_logs (
  id TEXT PRIMARY KEY,
  installation_command_id TEXT NOT NULL REFERENCES installation_commands(id),
  gym_id TEXT NOT NULL,
  step TEXT NOT NULL, -- VALIDATION, PREREQUISITES, DOWNLOAD, etc.
  status TEXT NOT NULL, -- STARTED, COMPLETED, FAILED
  message TEXT NOT NULL,
  error_details TEXT,
  system_info JSONB,
  timestamp TIMESTAMP DEFAULT NOW()
);
```

## Background Jobs

### Command Cleanup Job

Runs every hour to:
- Mark expired commands as `EXPIRED`
- Delete commands older than 30 days
- Clean up installation logs older than 90 days

### Statistics Collection

Runs every 15 minutes to collect metrics:
- Total commands by status
- Recent usage patterns
- Success/failure rates

## Environment Variables

```bash
# Required: Secret key for HMAC signature generation
INSTALLATION_COMMAND_SIGNING_SECRET=your-secret-key-here

# Optional: Enable background jobs in development
ENABLE_INSTALLATION_COMMAND_JOBS=true

# Platform URL for bridge configuration
NEXTAUTH_URL=https://your-platform.com
```

## PowerShell Integration

The generated PowerShell command:

1. **Downloads** the installer script from GitHub
2. **Validates** the command signature and expiration
3. **Logs** each installation step to the platform
4. **Downloads** the latest bridge executable
5. **Configures** bridge with embedded credentials
6. **Installs** Windows service
7. **Starts** the service and verifies connection

### Example Generated Command

```powershell
# RepSet Bridge Automated Installation Command
# Generated: 2024-01-15T12:00:00.000Z
# Expires: 2024-01-16T12:00:00.000Z
# Gym ID: gym_123

# Run this command in PowerShell as Administrator
Invoke-Expression "& {$(Invoke-RestMethod 'https://raw.githubusercontent.com/MAnishSingh13275/repset_bridge/main/simple-repset-installer.ps1')} -PairCode 'ABCD1234' -Signature 'abc123...' -Nonce 'unique-nonce' -GymId 'gym_123' -ExpiresAt '2024-01-16T12:00:00.000Z' -PlatformEndpoint 'https://repset.onezy.in'"
```

## Error Handling

### Common Errors

1. **Expired Command** - Command is older than 24 hours
2. **Invalid Signature** - Command has been tampered with
3. **Command Not Found** - Command doesn't exist or already used
4. **Access Denied** - User doesn't have gym admin access
5. **Missing Prerequisites** - PowerShell version or admin rights

### Error Recovery

- Commands can be regenerated if expired
- Installation logs help diagnose failures
- Rollback functionality for failed installations
- Automatic retry with exponential backoff

## Monitoring

### Metrics Tracked

- Installation success/failure rates
- Average installation time
- Common failure points
- Geographic distribution of installations
- PowerShell version compatibility

### Alerts

- High failure rates
- Unusual installation patterns
- Security violations (invalid signatures)
- System resource issues

## Security Considerations

### Threat Mitigation

1. **Command Tampering** - HMAC signatures prevent modification
2. **Replay Attacks** - Unique nonces prevent reuse
3. **Time-based Attacks** - Commands expire automatically
4. **Unauthorized Access** - Gym access validation required
5. **Man-in-the-Middle** - HTTPS-only communication

### Best Practices

- Rotate signing secrets regularly
- Monitor for suspicious installation patterns
- Log all security events
- Use least-privilege service accounts
- Validate all input parameters

## Testing

### Unit Tests

```bash
npm test src/lib/__tests__/installation-command-utils.test.ts
npm test src/server/cron/__tests__/installation-command-cleanup.test.ts
```

### Integration Tests

```bash
npm test src/__tests__/integration/installation-command-integration.test.ts
```

### Manual Testing

1. Generate installation command in admin UI
2. Copy and run PowerShell command as admin
3. Verify bridge installation and service startup
4. Check installation logs in platform
5. Confirm bridge connection and functionality

## Troubleshooting

### Common Issues

1. **PowerShell Execution Policy** - Run `Set-ExecutionPolicy RemoteSigned`
2. **Admin Rights** - Must run PowerShell as Administrator
3. **Network Connectivity** - Check firewall and proxy settings
4. **Antivirus Interference** - Whitelist bridge executable
5. **Service Startup Failures** - Check Windows Event Log

### Debug Information

Installation logs include:
- System information (OS, PowerShell version, architecture)
- Network configuration
- Error details with stack traces
- Performance metrics
- Security validation results

## Future Enhancements

- Support for Linux/macOS installations
- GUI installer option
- Bulk installation for multiple gyms
- Advanced configuration templates
- Integration with configuration management tools
- Automated update mechanisms
- Enhanced monitoring and alerting