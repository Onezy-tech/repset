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
- **Staff Management** - Role-based access control for gym staff
- **Equipment Tracking** - Monitor gym equipment and amenities

### 👥 **Member Experience**
- **Member Profiles** - Comprehensive member management system
- **Class Booking** - Schedule and manage fitness classes
- **Progress Tracking** - Body measurements and fitness progress monitoring
- **Workout Routines** - Personalized workout plans and exercise library

### 🎯 **Admin Dashboard**
- **Analytics & Reports** - Detailed insights into gym performance
- **Attendance Tracking** - Monitor member check-ins and class attendance
- **Payment Management** - Integrated payment processing and subscription management
- **Support System** - Built-in ticketing system for customer support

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

### **Authentication & Services**
- **[Clerk](https://clerk.com/)** - Complete authentication solution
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
   
   # Google Maps (Optional)
   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY="your_google_maps_api_key"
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
│   │   ├── admin/             # Admin dashboard
│   │   ├── api/               # API routes
│   │   └── gym/               # Gym-specific pages
│   ├── components/            # Reusable UI components
│   │   ├── admin/             # Admin-specific components
│   │   ├── main/              # Public-facing components
│   │   ├── register/          # Registration components
│   │   └── ui/                # Base UI components
│   ├── server/                # Server-side code
│   │   ├── api/               # tRPC routers
│   │   └── services/          # Business logic
│   ├── lib/                   # Utility functions
│   ├── hooks/                 # Custom React hooks
│   ├── types/                 # TypeScript type definitions
│   └── db/                    # Database configuration
├── prisma/                    # Database schema and migrations
├── public/                    # Static assets
├── .github/                   # GitHub Actions workflows
└── docs/                      # Documentation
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

## 🔐 Authentication

Powered by **Clerk** for secure authentication:

- **Social Login** - Google, GitHub, Discord
- **Email/Password** - Traditional authentication
- **Organization Management** - Multi-tenant support
- **Webhooks** - Real-time user event handling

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
- 🏢 **Multi-Gym Management** - Oversee multiple gym locations
- 🎫 **Support System** - Handle customer inquiries
- 📋 **Compliance** - Ensure platform-wide standards
- 🔧 **System Administration** - User roles and permissions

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
