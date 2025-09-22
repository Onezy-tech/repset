# Development Environment Setup Guide

This guide provides comprehensive instructions for setting up the development environment for the Repset application, with specific focus on Redis and payment configuration.

## Prerequisites

- Node.js 18+ and npm/yarn
- PostgreSQL database
- Git

## Quick Start

1. **Clone and Install**
   ```bash
   git clone <repository-url>
   cd repset
   npm install
   ```

2. **Environment Configuration**
   ```bash
   cp .env.example .env
   ```

3. **Configure Required Services** (see detailed sections below)

4. **Start Development Server**
   ```bash
   npm run dev
   ```

## Environment Configuration

### Required Environment Variables

The application validates environment variables on startup. Here are the critical configurations:

#### Database Configuration (Required)
```bash
# PostgreSQL connection string
DATABASE_URL="postgresql://username:password@localhost:5432/repset_db"
```

#### Authentication Configuration (Required)
```bash
# Clerk Authentication - Get from https://clerk.com
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_your_publishable_key_here"
CLERK_SECRET_KEY="sk_test_your_secret_key_here"
CLERK_WEBHOOK_SECRET="whsec_your_webhook_secret_here"

# NextAuth Configuration
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your_nextauth_secret_here"
```

#### Redis Configuration (Recommended)

Choose one of the following Redis setup options:

**Option 1: Local Redis**
```bash
# Install Redis locally
# macOS: brew install redis
# Ubuntu: sudo apt install redis-server
# Windows: Use Docker or WSL

REDIS_HOST="localhost"
REDIS_PORT="6379"
REDIS_PASSWORD=""  # Leave empty for local development
```

**Option 2: Redis URL**
```bash
REDIS_URL="redis://localhost:6379"
```

**Option 3: Upstash Redis (Cloud)**
```bash
# Get from https://upstash.com
UPSTASH_REDIS_REST_URL="https://your-redis-url.upstash.io"
UPSTASH_REDIS_REST_TOKEN="your_upstash_token"
```

#### Payment Configuration (Optional)
```bash
# Enable payments
NEXT_PUBLIC_ENABLE_PAYMENTS="true"

# Razorpay Configuration - Get from https://dashboard.razorpay.com
RAZORPAY_KEY_ID="rzp_test_your_key_id"
RAZORPAY_KEY_SECRET="your_razorpay_secret"
RAZORPAY_WEBHOOK_SECRET="your_webhook_secret"
```

#### Application Configuration
```bash
NODE_ENV="development"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_APP_NAME="Repset"
```

## Detailed Setup Instructions

### 1. Database Setup

1. **Install PostgreSQL**
   - macOS: `brew install postgresql`
   - Ubuntu: `sudo apt install postgresql postgresql-contrib`
   - Windows: Download from https://www.postgresql.org/download/

2. **Create Database**
   ```sql
   createdb repset_db
   ```

3. **Configure DATABASE_URL**
   ```bash
   DATABASE_URL="postgresql://username:password@localhost:5432/repset_db"
   ```

4. **Run Migrations**
   ```bash
   npx prisma migrate dev
   ```

### 2. Redis Setup

#### Option A: Local Redis Installation

1. **Install Redis**
   ```bash
   # macOS
   brew install redis
   brew services start redis
   
   # Ubuntu
   sudo apt install redis-server
   sudo systemctl start redis-server
   
   # Windows (using Docker)
   docker run -d -p 6379:6379 redis:alpine
   ```

2. **Configure Environment**
   ```bash
   REDIS_HOST="localhost"
   REDIS_PORT="6379"
   ```

3. **Test Connection**
   ```bash
   redis-cli ping
   # Should return: PONG
   ```

#### Option B: Upstash Redis (Recommended for beginners)

1. **Create Upstash Account**
   - Go to https://upstash.com
   - Sign up for free account
   - Create a new Redis database

2. **Get Connection Details**
   - Copy REST URL and Token from dashboard
   - Add to environment variables:
   ```bash
   UPSTASH_REDIS_REST_URL="https://your-redis-url.upstash.io"
   UPSTASH_REDIS_REST_TOKEN="your_upstash_token"
   ```

### 3. Authentication Setup (Clerk)

1. **Create Clerk Account**
   - Go to https://clerk.com
   - Sign up and create new application

2. **Configure Clerk**
   - Copy publishable key and secret key
   - Set up webhook endpoint (optional for development)

3. **Environment Configuration**
   ```bash
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
   CLERK_SECRET_KEY="sk_test_..."
   CLERK_WEBHOOK_SECRET="whsec_..."  # Optional
   ```

### 4. Payment Setup (Razorpay)

1. **Create Razorpay Account**
   - Go to https://dashboard.razorpay.com
   - Sign up and complete verification

2. **Get Test Keys**
   - Navigate to Settings > API Keys
   - Generate test keys (they start with `rzp_test_`)

3. **Configure Environment**
   ```bash
   NEXT_PUBLIC_ENABLE_PAYMENTS="true"
   RAZORPAY_KEY_ID="rzp_test_your_key_id"
   RAZORPAY_KEY_SECRET="your_secret_key"
   RAZORPAY_WEBHOOK_SECRET="your_webhook_secret"
   ```

## Validation and Troubleshooting

### Startup Validation

The application automatically validates your configuration on startup. You'll see:

- ✅ **Success**: Service configured correctly
- ⚠️ **Warning**: Service works but has configuration issues
- ❌ **Error**: Service configuration is invalid

### Common Issues and Solutions

#### Redis Connection Issues

**Problem**: "Redis is not defined" or connection failures

**Solutions**:
1. **Check Redis is running**
   ```bash
   redis-cli ping
   ```

2. **Verify environment variables**
   ```bash
   echo $REDIS_HOST
   echo $REDIS_PORT
   ```

3. **Use fallback mode** (application continues without Redis)
   - Remove Redis environment variables
   - Application will use database queries instead of caching

#### Payment Configuration Issues

**Problem**: CSP violations blocking Razorpay scripts

**Solutions**:
1. **Check CSP configuration** in `next.config.mjs`
2. **Verify Razorpay domains are allowed**:
   - `https://checkout.razorpay.com`
   - `https://api.razorpay.com`

**Problem**: Invalid Razorpay keys

**Solutions**:
1. **Verify key format**:
   - Key ID should start with `rzp_test_` or `rzp_live_`
   - Secret should be the corresponding secret key

2. **Check key permissions** in Razorpay dashboard

#### Database Connection Issues

**Problem**: Database connection failures

**Solutions**:
1. **Check PostgreSQL is running**
   ```bash
   pg_isready
   ```

2. **Verify DATABASE_URL format**
   ```bash
   postgresql://username:password@host:port/database
   ```

3. **Test connection**
   ```bash
   npx prisma db pull
   ```

### Environment Validation Commands

You can manually validate your environment:

```bash
# Check all environment variables
npm run validate:env

# Check specific services
npm run validate:redis
npm run validate:payments
```

## Development Workflow

### 1. Daily Development

```bash
# Start development server
npm run dev

# Run with environment validation
npm run dev:validate

# Check configuration health
npm run health:check
```

### 2. Testing Configuration

```bash
# Test Redis connection
npm run test:redis

# Test payment integration
npm run test:payments

# Run full integration tests
npm run test:integration
```

### 3. Debugging

```bash
# Enable debug logging
DEBUG=* npm run dev

# Check service health
curl http://localhost:3000/api/health

# View configuration status
curl http://localhost:3000/api/config/status
```

## Production Considerations

### Environment Differences

| Service | Development | Production |
|---------|-------------|------------|
| Redis | Local/Upstash | Upstash/AWS ElastiCache |
| Razorpay | Test keys (`rzp_test_`) | Live keys (`rzp_live_`) |
| Database | Local PostgreSQL | Managed PostgreSQL |
| Clerk | Test environment | Production environment |

### Security Checklist

- [ ] Use live Razorpay keys in production
- [ ] Configure webhook secrets for all services
- [ ] Use secure Redis authentication
- [ ] Set proper CSP headers
- [ ] Enable HTTPS for all external services

## Getting Help

### Configuration Validation

The application provides detailed validation messages on startup. Look for:

1. **Environment validation results** in console logs
2. **Setup instructions** for missing configuration
3. **Health check endpoints** for service status

### Common Commands

```bash
# View current configuration
npm run config:show

# Validate environment
npm run validate:all

# Reset development environment
npm run dev:reset

# Generate new environment template
npm run env:template
```

### Support Resources

- **Documentation**: Check `docs/` directory for specific guides
- **Health Endpoints**: `/api/health` for service status
- **Configuration API**: `/api/config` for current settings
- **Logs**: Check console output for detailed error messages

## Minimal Setup for Quick Start

If you want to get started quickly with minimal configuration:

```bash
# Required only
DATABASE_URL="postgresql://username:password@localhost:5432/repset_db"
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
CLERK_SECRET_KEY="sk_test_..."

# Optional (enables full functionality)
REDIS_URL="redis://localhost:6379"
NEXT_PUBLIC_ENABLE_PAYMENTS="false"  # Disable payments initially
```

This minimal setup will:
- ✅ Allow user authentication
- ✅ Enable core application features
- ⚠️ Run without Redis caching (slower but functional)
- ⚠️ Disable payment processing

You can add Redis and payment configuration later as needed.