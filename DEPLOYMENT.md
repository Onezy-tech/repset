# Deployment Guide

This guide covers deploying Repset to various platforms and environments.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Vercel Deployment](#vercel-deployment)
- [Docker Deployment](#docker-deployment)
- [Manual Deployment](#manual-deployment)
- [Post-Deployment](#post-deployment)
- [Troubleshooting](#troubleshooting)

## Prerequisites

Before deploying, ensure you have:

- Node.js 18.0 or higher
- PostgreSQL database (local or cloud)
- Clerk account for authentication
- UploadThing account for file uploads
- Domain name (optional but recommended)

## Environment Variables

### Required Variables

Create a `.env` file with the following variables:

```env
# Database
DATABASE_URL="postgresql://username:password@host:port/database"

# Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_live_..."
CLERK_SECRET_KEY="sk_live_..."
CLERK_WEBHOOK_SECRET="whsec_..."

# Application
NEXT_PUBLIC_APP_URL="https://your-domain.com"
NEXTAUTH_URL="https://your-domain.com"
NEXTAUTH_SECRET="your-secure-secret"
```

### Optional Variables

```env
# Google Maps
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="your-api-key"

# File Uploads
UPLOADTHING_SECRET="sk_live_..."
UPLOADTHING_APP_ID="your-app-id"

# Email
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"

# Payments
RAZORPAY_KEY_ID="rzp_live_..."
RAZORPAY_KEY_SECRET="your-secret"

# Analytics
NEXT_PUBLIC_GA_MEASUREMENT_ID="G-XXXXXXXXXX"
```

## Database Setup

### Cloud Database (Recommended)

#### Neon (Recommended)
1. Create account at [neon.tech](https://neon.tech)
2. Create a new project
3. Copy the connection string
4. Add to `DATABASE_URL` in your environment

#### Supabase
1. Create account at [supabase.com](https://supabase.com)
2. Create a new project
3. Go to Settings > Database
4. Copy the connection string
5. Add to `DATABASE_URL` in your environment

#### Railway
1. Create account at [railway.app](https://railway.app)
2. Create a PostgreSQL service
3. Copy the connection string
4. Add to `DATABASE_URL` in your environment

### Local Database

```bash
# Install PostgreSQL
# macOS
brew install postgresql
brew services start postgresql

# Ubuntu/Debian
sudo apt update
sudo apt install postgresql postgresql-contrib

# Create database
createdb repset_db

# Set DATABASE_URL
DATABASE_URL="postgresql://username:password@localhost:5432/repset_db"
```

## Vercel Deployment

### Automatic Deployment (Recommended)

1. **Connect Repository**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository

2. **Configure Build Settings**
   ```
   Framework Preset: Next.js
   Build Command: npm run build
   Output Directory: .next
   Install Command: npm install
   ```

3. **Environment Variables**
   - Add all required environment variables
   - Use production values (not development)

4. **Deploy**
   - Click "Deploy"
   - Wait for build to complete

### Manual Deployment

```bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Deploy
vercel --prod

# Set environment variables
vercel env add DATABASE_URL
vercel env add NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
# ... add all other variables
```

### Custom Domain

1. Go to your project dashboard
2. Click "Settings" > "Domains"
3. Add your custom domain
4. Configure DNS records as instructed

## Docker Deployment

### Using Docker Compose

1. **Create docker-compose.yml**
   ```yaml
   version: '3.8'
   services:
     app:
       build: .
       ports:
         - "3000:3000"
       environment:
         - DATABASE_URL=${DATABASE_URL}
         - NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}
         - CLERK_SECRET_KEY=${CLERK_SECRET_KEY}
       depends_on:
         - db
     
     db:
       image: postgres:15
       environment:
         - POSTGRES_DB=repset
         - POSTGRES_USER=postgres
         - POSTGRES_PASSWORD=password
       volumes:
         - postgres_data:/var/lib/postgresql/data
       ports:
         - "5432:5432"
   
   volumes:
     postgres_data:
   ```

2. **Deploy**
   ```bash
   docker-compose up -d
   ```

### Using Docker

```bash
# Build image
docker build -t repset .

# Run container
docker run -p 3000:3000 \
  -e DATABASE_URL="your-database-url" \
  -e NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="your-key" \
  -e CLERK_SECRET_KEY="your-secret" \
  repset
```

## Manual Deployment

### VPS/Server Deployment

1. **Server Setup**
   ```bash
   # Update system
   sudo apt update && sudo apt upgrade -y
   
   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   
   # Install PM2
   sudo npm install -g pm2
   
   # Install Nginx
   sudo apt install nginx
   ```

2. **Application Setup**
   ```bash
   # Clone repository
   git clone https://github.com/your-username/repset.git
   cd repset
   
   # Install dependencies
   npm install
   
   # Build application
   npm run build
   
   # Start with PM2
   pm2 start npm --name "repset" -- start
   pm2 save
   pm2 startup
   ```

3. **Nginx Configuration**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       
       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

4. **SSL Certificate**
   ```bash
   # Install Certbot
   sudo apt install certbot python3-certbot-nginx
   
   # Get certificate
   sudo certbot --nginx -d your-domain.com
   ```

## Post-Deployment

### Database Migration

```bash
# Run migrations
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate

# Seed database (optional)
npx prisma db seed
```

### Health Checks

1. **Application Health**
   - Visit your deployed URL
   - Check all major features work
   - Test authentication flow
   - Verify database connections

2. **Performance Monitoring**
   - Set up monitoring (Vercel Analytics, etc.)
   - Monitor response times
   - Check error rates
   - Monitor database performance

### Security Checklist

- [ ] HTTPS enabled
- [ ] Environment variables secured
- [ ] Database access restricted
- [ ] CORS configured properly
- [ ] Rate limiting implemented
- [ ] Security headers configured

## Troubleshooting

### Common Issues

#### Build Failures

```bash
# Clear cache and reinstall
rm -rf .next node_modules package-lock.json
npm install
npm run build
```

#### Database Connection Issues

1. Check DATABASE_URL format
2. Verify database is accessible
3. Check firewall settings
4. Verify SSL requirements

#### Authentication Issues

1. Verify Clerk configuration
2. Check webhook endpoints
3. Verify environment variables
4. Check CORS settings

#### Performance Issues

1. Enable caching
2. Optimize images
3. Use CDN for static assets
4. Monitor database queries

### Logs and Debugging

```bash
# Vercel logs
vercel logs

# PM2 logs
pm2 logs repset

# Docker logs
docker logs container-name
```

### Getting Help

- Check [GitHub Issues](https://github.com/MAnishSingh13275/repset/issues)
- Review [Next.js deployment docs](https://nextjs.org/docs/deployment)
- Check [Vercel documentation](https://vercel.com/docs)
- Contact support team

## Maintenance

### Regular Tasks

- Monitor application performance
- Update dependencies regularly
- Backup database regularly
- Review security logs
- Update SSL certificates

### Updates

```bash
# Pull latest changes
git pull origin main

# Install new dependencies
npm install

# Run migrations
npx prisma migrate deploy

# Rebuild and restart
npm run build
pm2 restart repset
```

---

For additional help or questions, please refer to our [Contributing Guide](./CONTRIBUTING.md) or create an issue on GitHub.