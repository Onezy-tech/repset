# RepSet - Complete Documentation

> **Modern Gym Management Platform** - Full-stack multi-tenant system built with Next.js, TypeScript, Prisma, and tRPC

## Quick Navigation

- [Getting Started](#getting-started) - Setup and installation
- [Architecture](#architecture) - System design and structure
- [Features](#features) - Core functionality
- [Development](#development) - Daily workflows
- [Deployment](#deployment) - Production setup
- [Demo Data](#demo-data) - Seeding test data

---

## Getting Started

### Prerequisites

```bash
Node.js 18+
PostgreSQL 14+
npm or yarn
```

### Installation

```bash
# Clone and install
git clone <repository-url>
cd repset
npm install

# Environment setup
cp .env.example .env
# Edit .env with your database and API keys

# Database setup
npx prisma generate
npx prisma db push

# Start development
npm run dev
```

Visit `http://localhost:3000`

### Mobile Setup (iOS/Android)

**iOS:**
```bash
npm run build
npx cap sync ios
npx cap open ios
```

**Android:**
```bash
npm install @capacitor/android
npx cap add android
npm run build
npx cap sync android
npx cap run android
```

---

## Architecture

### Tech Stack

**Frontend:** Next.js 15, React 18, TypeScript, Tailwind CSS, Radix UI  
**Backend:** tRPC, Prisma ORM, PostgreSQL  
**Auth:** Clerk  
**Payments:** Razorpay  
**Storage:** UploadThing  
**Real-time:** Socket.io  
**Email:** Nodemailer

### System Design

```
┌─────────────────────────────────────────┐
│           Client (Next.js)              │
│  ┌──────────┐  ┌──────────┐            │
│  │  Pages   │  │Components│            │
│  └────┬─────┘  └────┬─────┘            │
│       │             │                   │
│       └─────┬───────┘                   │
│             │                           │
│      ┌──────▼──────┐                    │
│      │  tRPC Client│                    │
│      └──────┬──────┘                    │
└─────────────┼────────────────────────────┘
              │
┌─────────────▼────────────────────────────┐
│         Server (API Routes)              │
│      ┌──────────────┐                    │
│      │ tRPC Routers │                    │
│      └──────┬───────┘                    │
│             │                            │
│      ┌──────▼───────┐                    │
│      │Prisma Client │                    │
│      └──────┬───────┘                    │
└─────────────┼──────────────────────────────┘
              │
┌─────────────▼────────────────────────────┐
│         PostgreSQL Database              │
└──────────────────────────────────────────┘
```

### User Roles

1. **Super Admin** - Platform management, all gyms access
2. **Gym Admin/Owner** - Gym-specific management
3. **Staff** - Day-to-day operations
4. **Member** - Personal fitness tracking

---

## Features

### Core Modules

**Gym Management**
- Multi-location support
- Profile and settings
- Operating hours and timezone
- Image gallery
- Status management

**Member Management**
- Comprehensive profiles with health data
- Membership plans and subscriptions
- Invitations via email
- Progress tracking (measurements, goals)
- Attendance tracking

**Staff Management**
- Employee profiles and roles
- Attendance and payroll
- Leave management
- Salary tracking
- Performance monitoring

**Financial System**
- Razorpay payment integration
- Automated invoice generation (PDF)
- Payment history and analytics
- Subscription billing
- Outstanding balance tracking

**Analytics & Reporting**
- Admin dashboard with metrics
- Member growth and retention
- Revenue and payment analytics
- Attendance insights
- Subscription performance

**Communication**
- Multi-level support tickets
- Email notifications
- Real-time updates (Socket.io)
- WhatsApp integration (unofficial API)
- In-app notifications

### Key Routes

**Public:** `/`, `/about`, `/features`, `/pricing`, `/contact`, `/explore`  
**Auth:** `/sign-in`, `/sign-up`  
**Super Admin:** `/superadmin/*`  
**Gym Admin:** `/[gymId]/admin/*`  
**Staff:** `/[gymId]/staff/*`  
**Member:** `/[gymId]/member/me/*`

---

## Development

### Common Commands

```bash
# Development
npm run dev              # Start dev server
npm run build            # Production build
npm run start            # Start production server

# Database
npx prisma generate      # Generate Prisma client
npx prisma db push       # Push schema changes
npx prisma studio        # Open database GUI
npx prisma migrate dev   # Create migration

# Mobile
npx cap sync            # Sync web assets
npx cap open ios        # Open iOS in Xcode
npx cap open android    # Open Android in Studio
npx cap run android     # Run on Android device

# Testing
npm run test            # Run tests
npm run lint            # Lint code
npm run format          # Format with Prettier
```

### Project Structure

```
repset/
├── src/
│   ├── app/                 # Next.js app directory
│   │   ├── (main)/         # Main layout routes
│   │   ├── [gymId]/        # Gym-specific routes
│   │   └── api/            # API routes
│   ├── components/         # React components
│   ├── server/            # tRPC routers and services
│   │   ├── api/           # API routers
│   │   └── services/      # Business logic
│   ├── lib/               # Utilities and helpers
│   └── types/             # TypeScript types
├── prisma/
│   └── schema.prisma      # Database schema
├── public/                # Static assets
└── demo-data-seed/        # Seed scripts
```

### Environment Variables

Required in `.env`:

```bash
# Database
DATABASE_URL="postgresql://..."

# Clerk Auth
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_..."
CLERK_SECRET_KEY="sk_..."

# Razorpay
RAZORPAY_KEY_ID="rzp_..."
RAZORPAY_KEY_SECRET="..."

# UploadThing
UPLOADTHING_SECRET="sk_..."
UPLOADTHING_APP_ID="..."

# Email
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="..."
SMTP_PASS="..."

# Google Maps (optional)
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="..."
```

### Mobile Development

**Safe Area Support:**
The app handles device notches, dynamic islands, and cutouts automatically using CSS environment variables:

```css
/* Automatically applied */
padding-top: env(safe-area-inset-top);
padding-bottom: env(safe-area-inset-bottom);
```

**Supported Devices:**
- iPhone 13-17 (all models) with Dynamic Island
- Android 8.0+ with notch/punch-hole support
- All tablets and responsive sizes

---

## Deployment

### Production Checklist

**Pre-deployment:**
- [ ] Environment variables configured
- [ ] Database migrations applied
- [ ] Build succeeds locally
- [ ] Tests passing
- [ ] Security audit complete

**Vercel Deployment:**
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

**Docker Deployment:**
```bash
# Build image
docker build -t repset .

# Run container
docker run -p 3000:3000 repset
```

**Database:**
- Use connection pooling (PgBouncer recommended)
- Enable SSL for production
- Regular backups configured
- Monitor query performance

**Monitoring:**
- Set up error tracking (Sentry)
- Configure uptime monitoring
- Enable performance monitoring
- Set up log aggregation

---

## Demo Data

### Quick Seed

Create realistic demo data for testing and presentations:

```bash
# Seed Test Demo Gym with comprehensive data
node demo-data-seed/run-demo-seed.js

# Or seed a specific gym
node demo-data-seed/run-custom-seed.js
```

### What Gets Created

**Test Demo Gym Seed:**
- 45+ members with realistic profiles
- 12 staff members across roles
- 6 membership plans
- 100+ payment records
- 1000+ attendance records
- 50+ scheduled classes
- 30+ invoices with GST
- 40+ leave requests

**Financial Overview:**
- Total Revenue: ₹2,00,000 - ₹3,50,000
- Monthly Recurring: ₹60,000 - ₹1,00,000
- Staff Expenses: ₹2,50,000 - ₹4,00,000 (6 months)

### Customization

Edit seed files to adjust:
- Member/staff count
- Plan prices and durations
- Attendance patterns
- Date ranges
- Location data (currently Bhopal-based)

---

## API Reference

### tRPC Routers

**Core:**
- `gym` - Gym CRUD operations
- `platform` - Platform subscriptions
- `user` - User management
- `memberProfile` - Member operations
- `admin` - Admin operations
- `superAdmin` - Platform admin

**Specialized:**
- `simpleSupport` - Support tickets
- `email` - Email communications
- `workout` - Workout tracking
- `migration` - Data migrations
- `subscriptionGymMonitoring` - Subscription health

### Example Usage

```typescript
// Client-side tRPC call
import { api } from "~/trpc/react";

const { data: gyms } = api.gym.getAll.useQuery();

// Server-side
import { api } from "~/trpc/server";

const gyms = await api.gym.getAll();
```

---

## Troubleshooting

### Common Issues

**Database Connection:**
```bash
# Check connection
npx prisma db pull

# Reset if needed
npx prisma migrate reset
```

**Build Errors:**
```bash
# Clear cache
rm -rf .next
npm run build
```

**Mobile Issues:**
```bash
# iOS: Clean build
npx cap sync ios
# In Xcode: Product > Clean Build Folder

# Android: Clean
cd android && ./gradlew clean
npx cap sync android
```

**Type Errors:**
```bash
# Regenerate Prisma types
npx prisma generate

# Check TypeScript
npx tsc --noEmit
```

---

## Security

**Implemented:**
- Role-based access control (RBAC)
- Clerk authentication with middleware
- Security audit logs
- Permission decorators
- CSP monitoring
- Input validation and sanitization

**Best Practices:**
- Never commit `.env` files
- Use environment variables for secrets
- Enable HTTPS in production
- Regular dependency updates
- SQL injection prevention (Prisma)
- XSS protection (React)

---

## Performance

**Optimizations:**
- Server-side rendering (SSR)
- Static generation where possible
- Image optimization (Next.js Image)
- Code splitting
- Database query optimization
- Connection pooling
- Caching strategies

**Monitoring:**
- Bundle analysis: `npm run analyze`
- Lighthouse scores
- Core Web Vitals
- Database query performance

---

## Support & Resources

**Documentation:**
- [Next.js Docs](https://nextjs.org/docs)
- [Prisma Docs](https://www.prisma.io/docs)
- [tRPC Docs](https://trpc.io/docs)
- [Clerk Docs](https://clerk.com/docs)
- [Capacitor Docs](https://capacitorjs.com/docs)

**Project Files:**
- `README.md` - Project overview
- `DOCUMENTATION.md` - This file
- `demo-data-seed/` - Seed documentation

---

## License

See LICENSE file for details.

---

**Last Updated:** January 2026  
**Version:** 1.0  
**Status:** Production Ready ✅
