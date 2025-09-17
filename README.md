# 🏋️‍♂️ Repset - Gym Management Platform

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-14.2.30-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-6.12.0-2D3748?style=for-the-badge&logo=prisma)
![Clerk](https://img.shields.io/badge/Clerk-Auth-6C47FF?style=for-the-badge)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4.17-38B2AC?style=for-the-badge&logo=tailwind-css)

**A modern, full-stack gym management platform built with Next.js 14**

[🚀 Live Demo](https://repset-rust.vercel.app) • [📖 Documentation](./DEPLOYMENT.md) • [🐛 Report Bug](https://github.com/MAnishSingh13275/repset/issues)

</div>

## ✨ Features

### 🏪 **Gym Management**
- **Multi-gym Platform** - Manage multiple gym locations from a single dashboard
- **Membership Plans** - Create and manage flexible membership subscriptions
- **Advanced RBAC** - Comprehensive role-based access control with platform and gym-level permissions
- **Staff Management** - Secure staff invitation system with granular permissions
- **Equipment Tracking** - Monitor gym equipment and amenities
- **IoT Integration** - Bridge device support for automated attendance (fingerprint, RFID, face recognition)

### 👥 **Member Experience**
- **Member Profiles** - Comprehensive member management with secure access control
- **Class Booking** - Schedule and manage fitness classes with real-time updates
- **Progress Tracking** - Body measurements and fitness progress monitoring with enhanced analytics
- **Workout Routines** - AI-enhanced personalized workout plans and exercise library
- **Real-time Chat** - WebSocket-powered communication with trainers and support
- **Seamless Access** - Biometric and RFID-based gym entry

### 🎯 **Admin Dashboard**
- **Analytics & Reports** - Detailed insights into gym performance with real-time metrics
- **Automated Attendance** - IoT device integration for seamless member check-ins
- **Payment Management** - Integrated payment processing with real-time status updates
- **AI-Powered Support** - OpenAI integration for intelligent customer support with streaming responses
- **Security Monitoring** - Comprehensive audit logging and threat detection
- **Performance Optimization** - Multi-level caching and bulk operation support

### 🗺️ **Location Features**
- **Google Maps Integration** - Find gyms with interactive maps
- **Address Autocomplete** - Smart location search and validation
- **Multi-location Support** - Manage gyms across different locations

## 🛠️ Tech Stack

### **Frontend**
- **[Next.js 14](https://nextjs.org/)** - React framework with App Router
- **[TypeScript](https://typescriptlang.org/)** - Type-safe development
- **[Tailwind CSS](https://tailwindcss.com/)** - Utility-first CSS framework
- **[Radix UI](https://radix-ui.com/)** - Accessible component primitives
- **[Framer Motion](https://framer.com/motion/)** - Animation library

### **Backend**
- **[tRPC](https://trpc.io/)** - End-to-end typesafe APIs
- **[Prisma](https://prisma.io/)** - Next-generation ORM
- **[PostgreSQL](https://postgresql.org/)** - Robust relational database
- **[Zod](https://zod.dev/)** - TypeScript-first schema validation

### **Authentication & Security**
- **[Clerk](https://clerk.com/)** - Complete authentication solution
- **RBAC System** - Role-based access control with platform and gym-level permissions
- **Security Monitoring** - Comprehensive audit logging and threat detection
- **Permission Caching** - Optimized permission validation with performance caching

### **Real-time & Integration**
- **WebSocket** - Real-time communication for chat and live updates
- **OpenAI API** - AI integration with streaming support and automatic fallback
- **Bridge/IoT Integration** - Hardware device support for attendance automation
- **[Google Maps API](https://developers.google.com/maps)** - Location services
- **[React Query](https://tanstack.com/query)** - Server state management

### **Development & Deployment**
- **[GitHub Actions](https://github.com/features/actions)** - CI/CD pipeline
- **[Vercel](https://vercel.com/)** - Deployment platform
- **[ESLint](https://eslint.org/)** - Code linting
- **[Prettier](https://prettier.io/)** - Code formatting

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18.0 or higher
- **npm** or **yarn**
- **PostgreSQL** database
- **Git**

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/MAnishSingh13275/repset.git
   cd repset
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Fill in your environment variables:
   ```env
   # Database
   DATABASE_URL="postgresql://username:password@localhost:5432/repset"
   
   # Clerk Authentication
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
   CLERK_SECRET_KEY="sk_test_..."
   CLERK_WEBHOOK_SECRET="whsec_..."
   
   # OpenAI Integration (Optional)
   OPENAI_API_KEY="sk-..."
   OPENAI_BASE_URL="https://api.openai.com/v1"
   OPENAI_TIMEOUT="30000"
   OPENAI_MAX_RETRIES="3"
   
   # Google Maps (Optional)
   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="your_google_maps_api_key"
   
   # Security & Monitoring (Optional)
   ENABLE_SECURITY_MONITORING="true"
   ENABLE_PERFORMANCE_MONITORING="true"
   ```

4. **Set up the database**
   ```bash
   # Generate Prisma client
   npx prisma generate
   
   # Run database migrations
   npx prisma migrate dev
   
   # (Optional) Seed the database
   npx prisma db seed
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📁 Project Structure

```
repset/
├── src/
│   ├── app/                    # Next.js 14 App Router
│   │   ├── (main)/            # Main public pages
│   │   ├── [gymId]/           # Multi-tenant gym pages
│   │   ├── api/               # API routes & webhooks
│   │   │   ├── v1/            # Bridge/IoT integration
│   │   │   ├── realtime/      # WebSocket endpoints
│   │   │   └── cron/          # Scheduled tasks
│   │   └── superadmin/        # Platform administration
│   ├── components/            # Reusable UI components
│   │   ├── admin/             # RBAC admin components
│   │   ├── auth/              # Access control components
│   │   ├── common/            # Error boundaries & fallbacks
│   │   ├── gym/               # IoT device management
│   │   └── ui/                # Base UI components
│   ├── server/                # Server-side code
│   │   ├── api/               # tRPC routers
│   │   ├── services/          # Business logic layer
│   │   │   ├── permission/    # RBAC service
│   │   │   ├── security/      # Security monitoring
│   │   │   └── cache/         # Performance caching
│   │   └── middleware/        # Security middleware
│   ├── lib/                   # Utility functions
│   │   ├── monitoring/        # Error & performance tracking
│   │   ├── services/          # External integrations
│   │   └── errors/            # Error handling system
│   ├── hooks/                 # Custom React hooks
│   ├── types/                 # TypeScript type definitions
│   │   ├── permissions.ts     # RBAC types
│   │   └── security.ts        # Security audit types
│   └── db/                    # Database configuration
├── prisma/                    # Database schema and migrations
├── docs/                      # Architecture & integration docs
├── public/                    # Static assets
├── .github/                   # GitHub Actions workflows
└── config files              # Configuration files
```

## 🔧 Available Scripts

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint

# Database
npx prisma studio    # Open Prisma Studio
npx prisma migrate   # Run database migrations
npx prisma generate  # Generate Prisma client

# Deployment
vercel --prod        # Deploy to Vercel
```

## 🚀 Deployment

This project is configured for deployment on **Vercel** with **GitHub Actions** for CI/CD.

### Automatic Deployment

1. **Push to main branch** - Triggers automatic deployment
2. **Pull requests** - Creates preview deployments
3. **Environment variables** - Configure in Vercel dashboard

### Manual Deployment

```bash
# Using Vercel CLI
npm i -g vercel
vercel login
vercel --prod
```

For detailed deployment instructions, see [DEPLOYMENT.md](./DEPLOYMENT.md).

## 🏗️ Database Schema

The project uses a comprehensive database schema with the following main entities:

- **Users** - Authentication and user profiles
- **Gyms** - Gym locations and details
- **Members** - Gym membership management
- **Classes** - Fitness class scheduling
- **Payments** - Subscription and payment tracking
- **Workouts** - Exercise routines and tracking

## 🎨 UI Components

Built with **Radix UI** primitives and styled with **Tailwind CSS**:

- **Forms** - React Hook Form with Zod validation
- **Tables** - Virtualized tables for large datasets
- **Charts** - Interactive charts with Chart.js
- **Maps** - Google Maps integration
- **Animations** - Smooth animations with Framer Motion

## 🔐 Authentication & Security

### Authentication (Clerk)
- **Social Login** - Google, GitHub, Discord
- **Email/Password** - Traditional authentication
- **Organization Management** - Multi-tenant support
- **Webhooks** - Real-time user event handling

### Role-Based Access Control (RBAC)
- **Platform Roles**: SUPERADMIN → ADMIN → USER
- **Gym Roles**: ADMIN → STAFF → MEMBER (per gym)
- **Permission Caching** - Optimized validation with sub-millisecond response
- **Bulk Operations** - Efficient permission checking for multiple resources
- **Security Auditing** - Comprehensive logging of all security events

### Security Features
- **Real-time Monitoring** - Threat detection and automated alerts
- **Row-level Security** - Database-level access control
- **Rate Limiting** - DDoS protection with intelligent throttling
- **Audit Trails** - Complete security event history
- **Circuit Breakers** - Service protection and automatic recovery

## 📊 Features Overview

### For Gym Owners
- 📈 **Analytics Dashboard** - Revenue, member growth, attendance
- 👥 **Member Management** - Profiles, subscriptions, communication
- 🏃‍♂️ **Class Scheduling** - Manage instructors, capacity, bookings
- 💳 **Payment Processing** - Automated billing and subscription management

### For Gym Members
- 📱 **Mobile-Friendly** - Responsive design for all devices
- 🎯 **Goal Tracking** - Set and monitor fitness objectives
- 📅 **Class Booking** - Reserve spots in fitness classes
- 📊 **Progress Reports** - Track workouts and measurements

### For Platform Admins
- 🏢 **Multi-Gym Management** - Oversee multiple gym locations with centralized control
- 🤖 **AI-Powered Support** - Handle customer inquiries with OpenAI integration
- 🔐 **Security Dashboard** - Monitor platform security with real-time threat detection
- 📋 **Compliance & Auditing** - Comprehensive audit trails and compliance reporting
- 🔧 **Advanced RBAC** - Granular user roles and permission management
- 📈 **Performance Analytics** - Platform-wide performance monitoring and optimization

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](./CONTRIBUTING.md) for details.

### Development Workflow

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feature/amazing-feature`)
3. **Commit** your changes (`git commit -m 'Add amazing feature'`)
4. **Push** to the branch (`git push origin feature/amazing-feature`)
5. **Open** a Pull Request

### Code Style

- **ESLint** - Follow the configured linting rules
- **Prettier** - Use for consistent code formatting
- **TypeScript** - Maintain type safety
- **Conventional Commits** - Use conventional commit messages

## 🐛 Bug Reports & Feature Requests

- **Bug Reports** - [Create an issue](https://github.com/MAnishSingh13275/repset/issues/new?template=bug_report.md)
- **Feature Requests** - [Request a feature](https://github.com/MAnishSingh13275/repset/issues/new?template=feature_request.md)
- **Security Issues** - Email: security@repset.com

## 📄 License

This project is licensed under the **MIT License** - see the [LICENSE](./LICENSE) file for details.

## 🙏 Acknowledgments

- **Next.js Team** - For the amazing React framework
- **Prisma Team** - For the excellent ORM
- **Clerk Team** - For seamless authentication
- **Vercel** - For the deployment platform
- **Open Source Community** - For all the fantastic libraries

## 📞 Support & Contact

- **Documentation** - [Deployment Guide](./DEPLOYMENT.md)
- **GitHub Issues** - [Report bugs or request features](https://github.com/MAnishSingh13275/repset/issues)
- **Email** - [support@repset.com](mailto:support@repset.com)
- **Developer** - [@MAnishSingh13275](https://github.com/MAnishSingh13275)

---

<div align="center">

**Made with ❤️ by [MAnishSingh13275](https://github.com/MAnishSingh13275)**

⭐ **Star this repo if you find it helpful!**

</div>
