# Deployment Guide

## CI/CD Setup Overview

This project uses **GitHub Actions** for CI (Continuous Integration) and **Vercel** for CD (Continuous Deployment).

### What's Already Configured:

✅ **GitHub Actions Workflow** (`.github/workflows/ci.yml`)
- Runs on `master` branch pushes and PRs
- Optimized with caching and smart change detection
- Performs: linting, type-checking, building
- Saves GitHub Actions minutes with optimizations

✅ **Vercel Configuration** (`vercel.json`)
- Optimized for Next.js deployment
- Configured for API routes and serverless functions

## Setup Steps

### 1. GitHub Actions (Already Done)
The workflow will automatically run when you push to `master` or create a PR.

### 2. Vercel Deployment Setup

#### Option A: Connect via Vercel Dashboard (Recommended)
1. Go to [vercel.com](https://vercel.com) and sign up/login
2. Click "New Project"
3. Import your GitHub repository `MAnishSingh13275/repset`
4. Vercel will auto-detect Next.js settings
5. Add environment variables (see below)
6. Deploy!

#### Option B: Vercel CLI
```bash
npm i -g vercel
vercel login
vercel --prod
```

### 3. Environment Variables in Vercel

Go to your Vercel project → Settings → Environment Variables and add:

**Required:**
- `DATABASE_URL` - Your production database URL
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` - Clerk publishable key
- `CLERK_SECRET_KEY` - Clerk secret key
- `CLERK_WEBHOOK_SECRET` - Clerk webhook secret

**Optional:**
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` - Google Maps API key
- `NODE_ENV` - Set to "production"

### 4. Database Setup
After first deployment, run migrations:
```bash
npx prisma migrate deploy
```

## How It Works

### Continuous Integration (GitHub Actions)
- **Triggers:** Push to `master`, PRs to `master`
- **Steps:** Install → Lint → Type-check → Build
- **Optimizations:** 
  - Caches npm dependencies
  - Skips builds for non-code changes
  - Cancels duplicate workflows
  - Uses `npm ci --prefer-offline --no-audit` for faster installs

### Continuous Deployment (Vercel)
- **Triggers:** Every push to `master` (after CI passes)
- **Process:** Auto-build → Deploy → Live URL
- **Features:**
  - Preview deployments for PRs
  - Automatic HTTPS & CDN
  - Serverless functions for API routes

## URLs After Deployment
- **Production:** `https://your-project-name.vercel.app`
- **Preview:** `https://your-project-name-git-branch.vercel.app` (for PRs)

## Monitoring
- **GitHub Actions:** Check the "Actions" tab in your repo
- **Vercel Deployments:** Check your Vercel dashboard

## Troubleshooting
- If CI fails, check GitHub Actions logs
- If deployment fails, check Vercel build logs
- Ensure all environment variables are set in Vercel
