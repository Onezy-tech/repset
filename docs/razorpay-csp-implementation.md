# Razorpay CSP Implementation Guide

This document provides a comprehensive guide to the Content Security Policy (CSP) implementation for Razorpay integration in the Repset platform.

## Overview

The CSP implementation ensures secure loading of Razorpay scripts while maintaining strict security policies. It includes:

- **Secure Script Loading**: CSP-compliant script loading with integrity checks
- **Fallback Handling**: Multiple script sources with automatic fallback
- **Violation Monitoring**: Real-time CSP violation detection and reporting
- **Error Recovery**: Comprehensive error handling and retry mechanisms

## Architecture

### Components

1. **RazorpayCSPHandler** (`src/lib/csp/razorpay-csp-handler.ts`)
   - Core CSP handling logic
   - Script loading with integrity checks
   - Fallback URL management
   - CSP violation detection

2. **useRazorpayCSP Hook** (`src/hooks/useRazorpayCSP.ts`)
   - React integration for CSP handler
   - State management for loading states
   - Error handling and retry logic

3. **CSP Violation Handler** (`src/lib/csp/csp-violation-handler.ts`)
   - Violation event processing
   - Razorpay-specific violation detection
   - Monitoring and statistics

4. **API Endpoints**
   - `/api/csp-violation`: Receives CSP violation reports
   - `/api/csp-monitoring`: Provides violation statistics

## CSP Configuration

### Next.js Configuration

The CSP headers are configured in `next.config.mjs`:

```javascript
{
  key: 'Content-Security-Policy',
  value: [
    "default-src 'self'",
    // Enhanced script-src for Razorpay
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://checkout.razorpay.com https://cdn.razorpay.com https://js.razorpay.com",
    // Enhanced connect-src for Razorpay API calls
    "connect-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://lumberjack.razorpay.com https://analytics.razorpay.com",
    // Enhanced frame-src for checkout iframe and 3DS
    "frame-src 'self' https://checkout.razorpay.com https://api.razorpay.com https://3ds.razorpay.com https://bank-redirects.razorpay.com",
    // Other directives...
    "report-uri /api/csp-violation"
  ].join('; ')
}
```

### Required Domains

#### Script Sources
- `https://checkout.razorpay.com` - Primary checkout script
- `https://cdn.razorpay.com` - CDN resources
- `https://js.razorpay.com` - Alternative script source

#### Connect Sources
- `https://api.razorpay.com` - API endpoints
- `https://checkout.razorpay.com` - Checkout API
- `https://lumberjack.razorpay.com` - Analytics
- `https://analytics.razorpay.com` - Additional analytics

#### Frame Sources
- `https://checkout.razorpay.com` - Checkout iframe
- `https://3ds.razorpay.com` - 3D Secure authentication
- `https://bank-redirects.razorpay.com` - Bank redirects

## Usage

### Basic Usage

```typescript
import { useRazorpayCSP } from '@/hooks/useRazorpayCSP';

function PaymentComponent() {
  const {
    isLoaded,
    isLoading,
    error,
    status,
    retry
  } = useRazorpayCSP({
    autoLoad: true,
    onLoad: (success) => {
      if (success) {
        console.log('Razorpay loaded successfully');
      }
    },
    onError: (error) => {
      console.error('Razorpay loading failed:', error);
    },
    onCSPViolation: (violation) => {
      console.error('CSP violation:', violation);
    }
  });

  if (isLoading) return <div>Loading payment system...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!isLoaded) return <div>Payment system unavailable</div>;

  return <div>Payment system ready</div>;
}
```

### Advanced Usage

```typescript
import { razorpayCSPHandler } from '@/lib/csp/razorpay-csp-handler';

// Manual script loading
const success = await razorpayCSPHandler.loadRazorpayScript();

// Get detailed status
const status = razorpayCSPHandler.getStatus();
console.log('CSP Status:', status);

// Run CSP tests
const testResults = await razorpayCSPHandler.testCSPConfiguration();
console.log('CSP Test Results:', testResults);

// Get recommendations
const recommendations = razorpayCSPHandler.getCSPRecommendations();
console.log('CSP Recommendations:', recommendations);
```

## Features

### 1. Secure Script Loading

- **Multiple Sources**: Tries multiple Razorpay script URLs
- **Integrity Checks**: Supports SRI (Subresource Integrity) hashes
- **Timeout Handling**: Configurable timeout for script loading
- **Cleanup**: Removes existing scripts before loading new ones

### 2. Fallback Handling

- **Primary/Fallback URLs**: Automatic fallback to alternative sources
- **Retry Logic**: Exponential backoff for failed attempts
- **Error Classification**: Distinguishes between different error types

### 3. CSP Violation Detection

- **Real-time Monitoring**: Listens for CSP violation events
- **Razorpay-specific Detection**: Identifies Razorpay-related violations
- **Automatic Reporting**: Sends violations to monitoring endpoint
- **User Notifications**: Provides user-friendly error messages

### 4. Status Tracking

```typescript
interface RazorpayCSPStatus {
  scriptLoaded: boolean;        // Script successfully loaded
  cspCompliant: boolean;        // No CSP violations detected
  integrityVerified: boolean;   // Script integrity verified
  fallbackUsed: boolean;        // Fallback URL was used
  errors: string[];             // Error messages
  warnings: string[];           // Warning messages
  loadTime?: number;            // Script load time in ms
}
```

### 5. Testing and Monitoring

- **CSP Configuration Test**: Validates CSP setup
- **Script Loading Test**: Tests actual script loading
- **Violation Monitoring**: Tracks and reports violations
- **Performance Metrics**: Measures load times and success rates

## Testing

### Unit Tests

Run the CSP handler unit tests:

```bash
npm run test src/__tests__/lib/csp/razorpay-csp-handler.test.ts
```

### Integration Tests

Test the complete CSP configuration:

```bash
# Test against local development server
npm run test:csp:dev

# Test against production URL
TEST_URL=https://your-domain.com npm run test:csp
```

### Manual Testing

1. **Development Panel**: Use the CSP testing panel in development mode
2. **Browser Console**: Check for CSP violations in browser console
3. **Network Tab**: Verify script loading from correct sources
4. **Payment Flow**: Test complete payment flow with strict CSP

## Troubleshooting

### Common Issues

#### 1. Script Loading Failures

**Symptoms**: Payment form shows "Loading payment system..." indefinitely

**Solutions**:
- Check CSP configuration includes all Razorpay domains
- Verify network connectivity to Razorpay servers
- Check browser console for CSP violations
- Use CSP testing panel to diagnose issues

#### 2. CSP Violations

**Symptoms**: Console errors about blocked resources

**Solutions**:
- Review CSP policy for missing domains
- Check violation reports in `/api/csp-monitoring`
- Update CSP configuration based on violation reports
- Test with CSP testing script

#### 3. Payment Failures

**Symptoms**: Razorpay checkout doesn't open or fails

**Solutions**:
- Ensure `frame-src` includes Razorpay domains
- Check `connect-src` for API endpoints
- Verify `form-action` allows Razorpay submissions
- Test with relaxed CSP temporarily

### Debug Tools

#### 1. CSP Testing Panel (Development)

Available in development mode, provides:
- Real-time CSP status
- Script loading tests
- Violation monitoring
- Quick recommendations

#### 2. CSP Monitoring API

```bash
# Get violation statistics
curl http://localhost:3000/api/csp-monitoring

# Get detailed report
curl http://localhost:3000/api/csp-monitoring?action=report

# Reset statistics (development only)
curl http://localhost:3000/api/csp-monitoring?action=reset
```

#### 3. Browser DevTools

- **Console**: Check for CSP violation messages
- **Network**: Verify script loading from correct sources
- **Security**: Review CSP policy and violations
- **Application**: Check for service worker issues

## Security Considerations

### 1. CSP Policy Strictness

- **Minimize 'unsafe-inline'**: Use nonces where possible
- **Avoid 'unsafe-eval'**: Required for some Razorpay features
- **Regular Updates**: Keep CSP policy updated with Razorpay changes
- **Monitoring**: Continuously monitor for new violations

### 2. Script Integrity

- **SRI Hashes**: Use Subresource Integrity when available
- **HTTPS Only**: Ensure all Razorpay resources use HTTPS
- **Domain Validation**: Verify script sources are legitimate
- **Regular Audits**: Review and update integrity hashes

### 3. Violation Handling

- **Secure Reporting**: Protect violation reporting endpoint
- **Rate Limiting**: Prevent violation report spam
- **Data Privacy**: Don't log sensitive information
- **Alert Thresholds**: Set up alerts for unusual violation patterns

## Performance Optimization

### 1. Script Loading

- **Preload**: Consider preloading Razorpay scripts
- **Caching**: Leverage browser caching for scripts
- **Compression**: Ensure scripts are compressed
- **CDN**: Use Razorpay's CDN for better performance

### 2. Error Handling

- **Fast Fallback**: Quick fallback to alternative sources
- **Timeout Optimization**: Balance timeout vs user experience
- **Retry Logic**: Exponential backoff for retries
- **User Feedback**: Provide immediate feedback on errors

### 3. Monitoring

- **Lightweight Tracking**: Minimize monitoring overhead
- **Batch Reporting**: Batch violation reports
- **Efficient Storage**: Optimize violation data storage
- **Regular Cleanup**: Clean up old violation data

## Maintenance

### Regular Tasks

1. **Update CSP Policy**: Review and update based on violation reports
2. **Test Configuration**: Run CSP tests regularly
3. **Monitor Violations**: Review violation statistics weekly
4. **Update Dependencies**: Keep CSP handler dependencies updated
5. **Security Audit**: Regular security review of CSP implementation

### Razorpay Updates

When Razorpay updates their integration:

1. **Review Documentation**: Check for new domains or requirements
2. **Update CSP Policy**: Add new domains to CSP configuration
3. **Test Integration**: Run comprehensive tests
4. **Monitor Violations**: Watch for new violation patterns
5. **Update Fallbacks**: Update fallback URLs if needed

## Best Practices

1. **Start Strict**: Begin with strict CSP and relax as needed
2. **Monitor Continuously**: Set up continuous violation monitoring
3. **Test Regularly**: Run CSP tests in CI/CD pipeline
4. **Document Changes**: Document all CSP policy changes
5. **User Experience**: Balance security with user experience
6. **Fallback Strategy**: Always have fallback mechanisms
7. **Error Reporting**: Provide clear error messages to users
8. **Performance Impact**: Monitor CSP impact on performance

## Resources

- [Content Security Policy (CSP) - MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP)
- [Razorpay Integration Guide](https://razorpay.com/docs/payments/payment-gateway/web-integration/)
- [CSP Evaluator](https://csp-evaluator.withgoogle.com/)
- [Report URI](https://report-uri.com/)

## Support

For issues related to CSP implementation:

1. Check this documentation
2. Review violation reports in monitoring API
3. Use CSP testing panel for diagnosis
4. Check browser console for detailed errors
5. Contact development team with specific error details