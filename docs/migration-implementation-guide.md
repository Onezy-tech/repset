# Migration System Implementation Guide

## Quick Start

This guide provides step-by-step instructions for implementing and extending the RepSet Migration System.

## Table of Contents

1. [Setup & Configuration](#setup--configuration)
2. [Database Setup](#database-setup)
3. [File Upload Configuration](#file-upload-configuration)
4. [Frontend Components](#frontend-components)
5. [Backend Services](#backend-services)
6. [Testing](#testing)
7. [Deployment](#deployment)
8. [Troubleshooting](#troubleshooting)

## Setup & Configuration

### 1. Install Dependencies

```bash
# Core dependencies (already in package.json)
npm install @uploadthing/react uploadthing
npm install @trpc/client @trpc/server @trpc/react-query
npm install sonner # For notifications
npm install framer-motion # For animations
```

### 2. Environment Variables

Add to `.env.local`:

```bash
# UploadThing Configuration
UPLOADTHING_SECRET=your_uploadthing_secret
UPLOADTHING_APP_ID=your_uploadthing_app_id

# AI Processing (if using OpenAI)
OPENAI_API_KEY=your_openai_api_key

# Notification Settings
SMTP_HOST=your_smtp_host
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password
```

## Database Setup

### 1. Prisma Schema Updates

Ensure your `schema.prisma` includes:

```prisma
// Migration Models
model MigrationRequest {
  id                    String                @id @default(cuid())
  requesterId           String
  gymId                 String?
  title                 String
  description           String?
  previousSoftwareName  String?
  expectedMemberCount   Int?
  expectedPlanCount     Int?
  additionalNotes       String?
  priority              MigrationPriority     @default(NORMAL)
  status                MigrationStatus       @default(PENDING)
  
  aiExtractedData       Json?
  migrationPlan         Json?
  
  createdAt             DateTime              @default(now())
  updatedAt             DateTime              @updatedAt
  processedAt           DateTime?
  completedAt           DateTime?
  processedBy           String?
  
  requester             AdminProfile          @relation(fields: [requesterId], references: [id])
  gym                   Gym?                  @relation(fields: [gymId], references: [id])
  uploadedFiles         MigrationFile[]
  statusUpdates         MigrationStatusUpdate[]
  notifications         MigrationNotification[]
  
  @@index([status])
  @@index([priority])
  @@index([createdAt])
}

model MigrationFile {
  id                  String              @id @default(cuid())
  migrationRequestId  String
  originalFileName    String
  uploadedFileName    String
  fileUrl             String
  fileType            MigrationFileType
  fileSizeBytes       BigInt
  mimeType            String
  description         String?
  
  containsMembers     Boolean             @default(false)
  containsPlans       Boolean             @default(false)
  containsPayments    Boolean             @default(false)
  containsClasses     Boolean             @default(false)
  
  uploadedAt          DateTime            @default(now())
  uploadedBy          String
  
  migrationRequest    MigrationRequest    @relation(fields: [migrationRequestId], references: [id], onDelete: Cascade)
  uploader            User                @relation(fields: [uploadedBy], references: [id])
  
  @@index([migrationRequestId])
  @@index([fileType])
}

model MigrationStatusUpdate {
  id                  String              @id @default(cuid())
  migrationRequestId  String
  fromStatus          MigrationStatus?
  toStatus            MigrationStatus
  reason              String?
  notes               String?
  changedBy           String
  changedAt           DateTime            @default(now())
  
  migrationRequest    MigrationRequest    @relation(fields: [migrationRequestId], references: [id], onDelete: Cascade)
  changer             User                @relation(fields: [changedBy], references: [id])
  
  @@index([migrationRequestId])
  @@index([changedAt])
}

model MigrationNotification {
  id                  String              @id @default(cuid())
  migrationRequestId  String
  recipientId         String
  type                NotificationType
  title               String
  message             String
  isRead              Boolean             @default(false)
  createdAt           DateTime            @default(now())
  
  migrationRequest    MigrationRequest    @relation(fields: [migrationRequestId], references: [id], onDelete: Cascade)
  recipient           User                @relation(fields: [recipientId], references: [id])
  
  @@index([recipientId, isRead])
  @@index([createdAt])
}

// Enums
enum MigrationStatus {
  PENDING
  PROCESSING
  REVIEWING
  COMPLETED
  FAILED
  CANCELLED
}

enum MigrationPriority {
  LOW
  NORMAL
  HIGH
  URGENT
}

enum MigrationFileType {
  IMAGE
  PDF
  SPREADSHEET
  JSON
  TEXT
  DATABASE
  OTHER
}

enum NotificationType {
  STATUS_CHANGE
  NEW_REQUEST
  MIGRATION_COMPLETE
  ERROR_OCCURRED
}
```

### 2. Database Migration

```bash
# Generate migration
npx prisma migrate dev --name add_migration_system

# Push to database
npx prisma db push

# Generate client
npx prisma generate
```

## File Upload Configuration

### 1. UploadThing Core Configuration

File: `src/app/api/uploadthing/core.ts`

```typescript
import { auth } from "@clerk/nextjs/server";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

const f = createUploadthing();

export const ourFileRouter = {
  // Migration files endpoint
  migrationFiles: f({
    image: { maxFileSize: "16MB", maxFileCount: 20 },
    pdf: { maxFileSize: "32MB", maxFileCount: 10 },
    "text/csv": { maxFileSize: "32MB", maxFileCount: 5 },
    "application/vnd.ms-excel": { maxFileSize: "32MB", maxFileCount: 5 },
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { 
      maxFileSize: "32MB", 
      maxFileCount: 5 
    },
    "application/json": { maxFileSize: "16MB", maxFileCount: 5 },
    "text/plain": { maxFileSize: "8MB", maxFileCount: 10 },
    "application/zip": { maxFileSize: "128MB", maxFileCount: 2 }
  })
    .middleware(async ({ req }) => {
      const { userId } = await auth();
      
      if (!userId) {
        throw new UploadThingError("Unauthorized - Please sign in");
      }
      
      return { userId };
    })
    .onUploadComplete(async ({ metadata, file }) => {
      console.log("Migration file upload complete:", {
        userId: metadata.userId,
        fileName: file.name,
        fileSize: file.size,
        fileUrl: file.url
      });
      
      return { 
        uploadedBy: metadata.userId,
        url: file.url,
        name: file.name,
        size: file.size,
        type: file.type
      };
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
```

### 2. UploadThing Route Handler

File: `src/app/api/uploadthing/route.ts`

```typescript
import { createRouteHandler } from "uploadthing/next";
import { ourFileRouter } from "./core";

export const { GET, POST } = createRouteHandler({
  router: ourFileRouter,
});
```

### 3. UploadThing Client Configuration

File: `src/lib/uploadthing.ts`

```typescript
import {
  generateUploadButton,
  generateUploadDropzone,
  generateReactHelpers,
} from "@uploadthing/react";
 
import type { OurFileRouter } from "@/app/api/uploadthing/core";
 
export const UploadButton = generateUploadButton<OurFileRouter>();
export const UploadDropzone = generateUploadDropzone<OurFileRouter>();

const { useUploadThing, uploadFiles } = generateReactHelpers<OurFileRouter>();

export { useUploadThing, uploadFiles };
```

## Frontend Components

### 1. Admin Migration Layout

File: `src/components/admin/AdminLayout.tsx`

```typescript
'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Sidebar from './dashboard/Sidebar';
import TopBar from './dashboard/TopBar';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkScreenSize = () => {
      setIsMobile(window.innerWidth < 1024);
      if (window.innerWidth >= 1024) {
        setSidebarOpen(false);
      }
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  return (
    <div className="min-h-screen bg-gray-950">
      <Sidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)}
        isMobile={isMobile}
      />

      {isMobile && sidebarOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className={`transition-all duration-300 ${isMobile ? 'lg:ml-0' : 'lg:ml-72'}`}>
        <TopBar 
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
          isMobile={isMobile}
        />

        <main className="px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
```

### 2. File Upload Component

File: `src/components/admin/migration/FileUploadStep.tsx`

Key features implemented:
- ✅ UploadThing integration
- ✅ Drag & drop functionality  
- ✅ File validation
- ✅ Upload progress indicators
- ✅ Error handling
- ✅ File management (add/remove)

### 3. Migration Request Form

File: `src/components/admin/migration/MigrationRequestForm.tsx`

Key features implemented:
- ✅ Form validation
- ✅ Software selection dropdown
- ✅ Priority level selection
- ✅ Member/plan count inputs
- ✅ Text areas with character limits

## Backend Services

### 1. Migration tRPC Router

File: `src/server/api/routers/migration.ts`

Key endpoints implemented:
- ✅ `migration.create` - Create migration request
- ✅ `migration.addFiles` - Add files to request
- ✅ `migration.getMyRequests` - Get admin's requests
- ✅ `migration.getById` - Get single request details
- ✅ `migration.updateStatus` - Update request status (superadmin)
- ✅ `migration.getAllRequests` - Get all requests (superadmin)

### 2. AI Processing Service

File: `src/lib/services/migration-ai.ts`

```typescript
export class MigrationAIService {
  async processMigrationFiles(requestId: string): Promise<ProcessingResult> {
    try {
      const request = await db.migrationRequest.findUnique({
        where: { id: requestId },
        include: { uploadedFiles: true }
      });

      if (!request) {
        return { success: false, error: 'Migration request not found' };
      }

      const analysisResults = await Promise.all(
        request.uploadedFiles.map(file => this.analyzeFile(file))
      );

      const extractedData = await this.extractDataFromFiles(request.uploadedFiles);
      const migrationPlan = await this.generateMigrationPlan(extractedData);

      // Update request with AI results
      await db.migrationRequest.update({
        where: { id: requestId },
        data: {
          aiExtractedData: extractedData,
          migrationPlan: migrationPlan,
          status: 'REVIEWING'
        }
      });

      return { 
        success: true, 
        data: { analysisResults, extractedData, migrationPlan } 
      };
    } catch (error) {
      console.error('AI processing failed:', error);
      return { success: false, error: error.message };
    }
  }

  private async analyzeFile(file: MigrationFile): Promise<FileAnalysis> {
    // Implement file analysis logic
    // - Detect file structure
    // - Identify data types
    // - Estimate record counts
    // - Quality assessment
  }

  private async extractDataFromFiles(files: MigrationFile[]): Promise<ExtractedData> {
    // Implement data extraction logic
    // - Parse different file formats
    // - Normalize data structures
    // - Identify relationships
    // - Clean and validate data
  }

  private async generateMigrationPlan(data: ExtractedData): Promise<MigrationPlan> {
    // Implement plan generation logic
    // - Create migration timeline
    // - Map data relationships
    // - Identify potential issues
    // - Generate step-by-step plan
  }
}
```

### 3. Notification Service

File: `src/lib/services/migration-notifications.ts`

```typescript
export class MigrationNotificationService {
  async sendStatusChangeNotification(
    requestId: string, 
    fromStatus: MigrationStatus | null, 
    toStatus: MigrationStatus,
    reason?: string
  ): Promise<void> {
    const request = await db.migrationRequest.findUnique({
      where: { id: requestId },
      include: { requester: { include: { user: true } } }
    });

    if (!request) return;

    const notification = await db.migrationNotification.create({
      data: {
        migrationRequestId: requestId,
        recipientId: request.requester.userId,
        type: 'STATUS_CHANGE',
        title: `Migration Status Updated`,
        message: `Your migration request "${request.title}" status changed to ${toStatus.toLowerCase()}${reason ? `: ${reason}` : ''}.`
      }
    });

    // Send email notification
    await this.sendEmailNotification(request.requester.user.email, notification);
  }

  async notifySuperAdminsNewRequest(requestId: string): Promise<void> {
    // Implementation for notifying superadmins of new requests
  }

  private async sendEmailNotification(email: string, notification: any): Promise<void> {
    // Implementation for sending email notifications
  }
}
```

## Testing

### 1. Unit Tests

Create test files in `__tests__/` directory:

```typescript
// __tests__/migration.test.ts
import { describe, it, expect } from '@jest/globals';
import { MigrationAIService } from '@/lib/services/migration-ai';

describe('Migration AI Service', () => {
  it('should analyze CSV files correctly', async () => {
    const aiService = new MigrationAIService();
    // Test implementation
  });

  it('should extract member data from Excel files', async () => {
    // Test implementation
  });
});
```

### 2. Integration Tests

```typescript
// __tests__/migration-api.test.ts
import { createMocks } from 'node-mocks-http';
import { migration } from '@/server/api/routers/migration';

describe('Migration API', () => {
  it('should create migration request', async () => {
    // Test API endpoints
  });

  it('should upload files successfully', async () => {
    // Test file upload flow
  });
});
```

### 3. E2E Tests

```typescript
// cypress/e2e/migration.cy.ts
describe('Migration Flow', () => {
  it('completes full migration process', () => {
    cy.visit('/admin/migration');
    cy.fillMigrationForm();
    cy.uploadFiles();
    cy.submitRequest();
    cy.verifyRequestCreated();
  });
});
```

## Deployment

### 1. Environment Setup

```bash
# Production environment variables
UPLOADTHING_SECRET=prod_secret
UPLOADTHING_APP_ID=prod_app_id
OPENAI_API_KEY=prod_openai_key
DATABASE_URL=prod_database_url
```

### 2. Database Migration

```bash
# Run migrations in production
npx prisma migrate deploy

# Seed initial data if needed
npx prisma db seed
```

### 3. Build & Deploy

```bash
# Build application
npm run build

# Deploy to your platform (Vercel, Railway, etc.)
npm run deploy
```

## Troubleshooting

### Common Issues

1. **File Upload Fails**
   ```bash
   # Check UploadThing configuration
   # Verify file size limits
   # Check network connectivity
   ```

2. **Database Connection Issues**
   ```bash
   # Verify DATABASE_URL
   # Check Prisma client generation
   npx prisma generate
   ```

3. **AI Processing Errors**
   ```bash
   # Check API keys
   # Verify file format support
   # Review error logs
   ```

### Debug Commands

```bash
# Check migration status
npx prisma studio

# View logs
npm run logs

# Reset database (development only)
npx prisma migrate reset
```

### Performance Optimization

1. **Database Indexing**
   - Index frequently queried fields
   - Use compound indexes for complex queries

2. **File Processing**
   - Implement file chunking for large files
   - Use background jobs for AI processing

3. **Caching**
   - Cache migration plans
   - Use CDN for file uploads

## Support & Maintenance

### Monitoring

- Set up error tracking (Sentry)
- Monitor file upload success rates
- Track migration completion times
- Alert on system failures

### Logging

```typescript
// Add structured logging
import { logger } from '@/lib/logger';

logger.info('Migration request created', {
  requestId: request.id,
  gymId: request.gymId,
  fileCount: request.uploadedFiles.length
});
```

### Backup & Recovery

- Regular database backups
- UploadThing file retention policies
- Migration plan archival

For additional support, refer to the main [Migration Flow Documentation](./migration-flow.md) or contact the development team.