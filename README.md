# RepSet - Modern Gym Management Platform

A comprehensive, full-stack gym management platform built with Next.js, TypeScript, Prisma, tRPC, and Clerk authentication.

## 🏋️ Platform Overview

RepSet is a multi-tenant gym management system that allows gym owners to manage their facilities, members, staff, and operations through a modern web interface. The platform supports multiple gyms per admin and provides role-based access control for different user types.

## 🚀 Tech Stack

- **Frontend**: Next.js 15, React 18, TypeScript
- **Backend**: tRPC, Prisma ORM, PostgreSQL
- **Authentication**: Clerk
- **Payments**: Razorpay integration
- **File Storage**: UploadThing
- **Styling**: Tailwind CSS, Radix UI
- **Real-time**: Socket.io
- **Email**: Nodemailer
- **Charts**: Chart.js, Recharts
- **Maps**: Google Maps API

## 👥 User Roles & Access Levels

### 1. Super Admin (Platform Level)
- **Access**: Full platform management
- **Features**: Manage all gyms, users, subscriptions, and platform settings

### 2. Gym Admin/Owner
- **Access**: Gym-specific management
- **Features**: Manage gym settings, members, staff, and subscriptions

### 3. Staff
- **Access**: Day-to-day operations
- **Features**: Member management, attendance tracking, class management

### 4. Member
- **Access**: Personal fitness tracking
- **Features**: Profile management, progress tracking, membership details

## 🏢 Core Features

### Platform Management (Super Admin)
- **Dashboard**: Platform-wide analytics and metrics
- **Gym Management**: Approve, suspend, or manage all gyms
- **Subscription Management**: Monitor platform subscriptions and billing
- **Plan Management**: Create and manage platform pricing plans
- **Support System**: Handle platform-wide support tickets
- **Migration Tools**: Data migration and platform maintenance

### Gym Management (Admin/Owner)
- **Gym Profile**: Complete gym setup with images, amenities, and details
- **Multi-location Support**: Manage multiple gym locations
- **Operating Hours**: Configure working hours and timezone
- **Image Gallery**: Upload and manage gym photos
- **Status Management**: Track gym operational status

### Member Management
- **Member Profiles**: Comprehensive member information and health data
- **Membership Plans**: Create and manage subscription plans
- **Member Invitations**: Invite members via email with custom plans
- **Progress Tracking**: Body measurements and fitness goal tracking
- **Member Dashboard**: Personal fitness overview and statistics
- **Subscription Management**: Handle member subscriptions and renewals

### Staff Management
- **Staff Profiles**: Complete employee information and role assignments
- **Staff Invitations**: Invite staff members with role-based access
- **Attendance Tracking**: Monitor staff check-in/check-out times
- **Payroll Management**: Calculate and track staff payments
- **Role Definitions**: Create custom staff roles per gym
- **Leave Management**: Handle staff leave requests and approvals
- **Salary Tracking**: Monitor staff compensation and bonuses

### Financial Management
- **Payment Processing**: Razorpay integration for secure payments
- **Invoice Generation**: Automated PDF invoice generation
- **Payment History**: Complete transaction tracking
- **Financial Analytics**: Revenue reports and financial insights
- **Payment Methods**: Multiple payment option support
- **Subscription Billing**: Automated recurring billing

### Analytics & Reporting
- **Admin Dashboard**: Comprehensive gym performance metrics
- **Member Analytics**: Member growth and retention statistics
- **Financial Reports**: Revenue tracking and payment analytics
- **Attendance Reports**: Staff and member attendance insights
- **Subscription Analytics**: Plan performance and conversion rates

### Communication & Support
- **Support Ticket System**: Multi-level support (Platform, Gym, Member)
- **Email Notifications**: Automated email communications
- **Real-time Updates**: Socket.io for live notifications
- **WhatsApp Integration**: Unofficial WhatsApp API support
- **Notification System**: In-app notification management

### Measurement & Progress Tracking
- **Body Measurements**: Track weight, body fat, and other metrics
- **Progress Charts**: Visual progress tracking with charts
- **Goal Setting**: Set and monitor fitness goals
- **Measurement History**: Historical data with trend analysis

## 📱 Pages & Routes

### Public Pages
- **Home** (`/`) - Landing page with platform overview
- **About** (`/about`) - Platform information
- **Features** (`/features`) - Feature showcase
- **Pricing** (`/pricing`) - Platform pricing plans
- **Contact** (`/contact`) - Contact form
- **Explore** (`/explore`) - Discover gyms

### Authentication
- **Sign In** (`/sign-in`) - User authentication
- **Sign Up** (`/sign-up`) - User registration

### Super Admin Panel (`/superadmin`)
- **Dashboard** - Platform overview and metrics
- **Gyms Management** - All gym administration
- **Subscriptions** - Platform subscription management
- **Plans** - Pricing plan configuration
- **Support** - Platform support tickets
- **Migrations** - Data migration tools

### Gym Admin Panel (`/[gymId]/admin`)
- **Dashboard** - Gym overview and analytics
- **Management**:
  - **Gyms** - Gym profile and settings
  - **Members** - Member management
  - **Staff** - Staff administration
  - **Plans** - Membership plan management
  - **Classes** - Class scheduling (structure ready)
  - **Equipment** - Equipment management (structure ready)
- **Invites**:
  - **Members** - Send member invitations
  - **Staff** - Send staff invitations
- **Tracking**:
  - **Attendance** - Member and staff attendance
  - **Workouts** - Workout tracking (structure ready)
  - **Diets** - Diet management (structure ready)
- **Reports**:
  - **Analytics** - Detailed gym analytics
  - **Reviews** - Member feedback (structure ready)
  - **Settings** - Report configurations
- **Subscription** - Gym subscription management
- **Support** - Gym-specific support tickets
- **Migration** - Gym data migration tools

### Staff Panel (`/[gymId]/staff`)
- **Dashboard** - Staff overview and tasks
- **Members** - Member management interface
- **Attendance** - Attendance tracking
- **Classes** - Class management
- **Schedule** - Staff scheduling
- **Profile** - Staff profile management
- **Salary** - Salary and payment tracking
- **Support** - Staff support tickets

### Member Panel (`/[gymId]/member/me`)
- **Dashboard** - Personal fitness overview
- **Profile** - Personal information management
- **Membership** - Subscription and plan details
- **Measurements** - Body measurement tracking
- **Progress** - Fitness progress visualization
- **Workouts** - Workout tracking (structure ready)
- **Nutrition** - Diet and nutrition (structure ready)
- **Support** - Member support tickets

## 🔧 API Endpoints (tRPC Routers)

### Core Routers
- **gym**: Complete gym management operations
- **platform**: Platform subscription and billing
- **user**: User profile and authentication
- **memberProfile**: Member-specific operations
- **admin**: Gym admin operations
- **superAdmin**: Platform admin operations

### Specialized Routers
- **simpleSupport**: Support ticket system
- **email**: Email communication
- **google**: Google Maps integration
- **openai**: AI integration capabilities
- **workout**: Workout tracking system
- **migration**: Data migration tools
- **subscriptionGymMonitoring**: Subscription monitoring
- **edgeCaseRecovery**: Error recovery tools

## 🔐 Security Features

- **Role-based Access Control**: Granular permissions per user type
- **Authentication Middleware**: Clerk integration with custom middleware
- **Security Audit Logs**: Track security-related events
- **Permission Decorators**: Method-level permission enforcement
- **CSP Monitoring**: Content Security Policy violation tracking
- **Error Handling**: Comprehensive error management

## 💳 Payment Integration

- **Razorpay Integration**: Secure payment processing
- **Subscription Management**: Automated recurring billing
- **Invoice Generation**: PDF invoice creation
- **Payment Methods**: Multiple payment options
- **Trial Management**: Free trial handling
- **Payment Tracking**: Complete transaction history

## 📊 Monitoring & Analytics

- **Cron Jobs**: Automated maintenance tasks
- **Subscription Monitoring**: Track subscription health
- **Trial Expiry Management**: Automated trial handling
- **Gym Status Sync**: Keep gym statuses updated
- **Cleanup Maintenance**: Automated data cleanup
- **Performance Monitoring**: System health tracking

## 🚀 Deployment & Infrastructure

- **Docker Support**: Containerized deployment
- **Vercel Integration**: Optimized for Vercel deployment
- **Environment Configuration**: Comprehensive environment setup
- **Database Migrations**: Prisma migration system
- **Build Optimization**: Bundle analysis and optimization
- **PWA Support**: Progressive Web App capabilities

## 📱 Mobile & Responsive

- **Responsive Design**: Mobile-first approach
- **Touch Optimized**: Mobile gesture support
- **Offline Capabilities**: PWA offline functionality
- **Push Notifications**: Real-time notifications

## 🔄 Real-time Features

- **Socket.io Integration**: Real-time updates
- **Live Notifications**: Instant notification delivery
- **Real-time Analytics**: Live dashboard updates
- **Attendance Tracking**: Real-time check-in/out

## 📈 Business Intelligence

- **Dashboard Analytics**: Comprehensive business metrics
- **Financial Reporting**: Revenue and payment analytics
- **Member Insights**: Member behavior and retention
- **Staff Performance**: Staff productivity tracking
- **Subscription Analytics**: Plan performance metrics

## 🎯 Key Differentiators

1. **Multi-tenant Architecture**: Support for multiple gyms per admin
2. **Comprehensive Role Management**: Granular permission system
3. **Integrated Payment Processing**: Seamless Razorpay integration
4. **Real-time Capabilities**: Live updates and notifications
5. **Scalable Infrastructure**: Built for growth and performance
6. **Modern Tech Stack**: Latest technologies and best practices
7. **Mobile-first Design**: Optimized for all devices
8. **Extensive Analytics**: Data-driven insights and reporting

## 🛠️ Development Features

- **TypeScript**: Full type safety
- **ESLint & Prettier**: Code quality and formatting
- **Vitest**: Modern testing framework
- **Hot Reload**: Fast development experience
- **Bundle Analysis**: Performance optimization tools
- **Environment Validation**: Runtime environment checking

## 📚 Documentation

- **[DOCUMENTATION.md](./DOCUMENTATION.md)** - Complete guide (setup, development, architecture, deployment)
- **[MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md)** - Database migration best practices
- **[MIGRATION_QUICK_REFERENCE.md](./MIGRATION_QUICK_REFERENCE.md)** - Quick migration commands
- **[demo-data-seed/README.md](./demo-data-seed/README.md)** - Demo data seeding

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env

# Run database migrations (recommended)
npm run db:migrate

# OR for quick prototyping only
npx prisma db push

# Start development server
npm run dev
```

Visit `http://localhost:3000`

## 🗄️ Database Migrations

**Important:** This project uses Prisma Migrate for safe, version-controlled schema changes.

✅ **Migration system is fully configured!** See [MIGRATION_SETUP_COMPLETE.md](./MIGRATION_SETUP_COMPLETE.md) for details.

### Development
```bash
# Create and apply migration
npm run db:migrate

# Check migration status
npm run db:migrate:status
```

### Production/Deployment
Migrations are automatically applied during deployment:
- **Vercel**: Runs during build
- **Docker**: Runs on container start
- **Manual**: `npm run db:migrate:deploy`

## 📚 Documentation

- **[Complete Documentation](./docs/DOCUMENTATION.md)** - Full platform documentation
- **[Deployment Guide](./docs/DEPLOYMENT.md)** - Production deployment instructions
- **[Scripts Reference](./scripts/README.md)** - Utility scripts documentation

---

**RepSet** provides a complete gym management solution with modern architecture, comprehensive features, and scalable infrastructure. The platform is designed to handle everything from small local gyms to large multi-location fitness chains.
