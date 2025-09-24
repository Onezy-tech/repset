# RepSet Migration Flow Documentation

## Overview

RepSet's Data Migration System enables gym owners to seamlessly migrate their existing data from other gym management systems. The process involves AI-powered data analysis, automated mapping, and superadmin oversight to ensure accurate data transfer.

## Table of Contents

1. [Migration Workflow](#migration-workflow)
2. [Roles & Responsibilities](#roles--responsibilities)
3. [Technical Architecture](#technical-architecture)
4. [Database Schema](#database-schema)
5. [API Endpoints](#api-endpoints)
6. [File Processing](#file-processing)
7. [AI Integration](#ai-integration)
8. [Status Management](#status-management)
9. [Error Handling](#error-handling)
10. [Security & Validation](#security--validation)

## Migration Workflow

### Phase 1: Admin Request Submission

```mermaid
graph TD
    A[Admin Access Migration Page] --> B[Fill Migration Form]
    B --> C[Upload Data Files]
    C --> D[UploadThing Cloud Storage]
    D --> E[Submit Migration Request]
    E --> F[Request Stored in Database]
    F --> G[Notify Superadmin Team]
```

**Steps:**
1. **Form Submission** (`/admin/migration`)
   - Migration title and description
   - Previous software identification
   - Expected member/plan counts
   - Priority level (Low, Normal, High, Urgent)
   - Additional notes

2. **File Upload** (UploadThing Integration)
   - Drag & drop or browse files
   - Real-time upload progress
   - File validation and cloud storage
   - Supported formats: CSV, Excel, JSON, PDF, Images, ZIP

3. **Request Creation**
   - Database record creation
   - File metadata storage
   - Status: `PENDING`
   - Notification to superadmin

### Phase 2: Superadmin Review & AI Processing

```mermaid
graph TD
    A[Superadmin Dashboard] --> B[Review Migration Request]
    B --> C[Validate Files & Requirements]
    C --> D{Files Valid?}
    D -->|No| E[Request Clarification]
    D -->|Yes| F[Start AI Processing]
    F --> G[AI File Analysis]
    G --> H[Data Extraction & Mapping]
    H --> I[Generate Migration Plan]
    I --> J[Superadmin Review Plan]
```

**Steps:**
1. **Request Review** (`/superadmin/migrations`)
   - View all pending requests
   - Filter by priority, status, gym
   - Access uploaded files
   - Review request details

2. **AI Processing** (Automated)
   - File format detection
   - Data structure analysis
   - Content extraction
   - Schema mapping to RepSet format
   - Relationship identification

3. **Plan Generation**
   - Migration timeline estimation
   - Data mapping plan
   - Risk assessment
   - Required manual interventions

### Phase 3: Plan Approval & Execution

```mermaid
graph TD
    A[Superadmin Review Plan] --> B{Plan Approved?}
    B -->|No| C[Modify Plan]
    B -->|Yes| D[Schedule Migration]
    D --> E[Execute Data Migration]
    E --> F[Validate Migrated Data]
    F --> G[Notify Admin]
    G --> H[Migration Complete]
```

**Steps:**
1. **Plan Approval**
   - Review AI-generated plan
   - Adjust timeline if needed
   - Approve or request modifications

2. **Migration Execution**
   - Automated data import
   - Real-time progress tracking
   - Error logging and handling

3. **Validation & Completion**
   - Data integrity checks
   - Admin notification
   - Status update to `COMPLETED`

## Roles & Responsibilities

### Admin (Gym Owner/Manager)
- **Can Do:**
  - Submit migration requests
  - Upload data files
  - Track request status
  - View migration progress
  - Access migrated data

- **Cannot Do:**
  - Approve migration plans
  - Execute migrations
  - Access other gyms' requests
  - Modify AI analysis

### Superadmin (RepSet Team)
- **Can Do:**
  - Review all migration requests
  - Run AI analysis on files
  - Generate migration plans
  - Approve/reject requests
  - Execute migrations
  - Monitor system health

- **Cannot Do:**
  - Access gym data without permission
  - Skip validation processes

## Technical Architecture

### Frontend Components

```
src/
├── app/[gymId]/admin/migration/
│   ├── page.tsx                 # Main migration wizard
│   └── requests/
│       ├── page.tsx             # Requests list
│       └── [id]/page.tsx        # Request details
├── components/admin/migration/
│   ├── MigrationRequestForm.tsx # Step 1: Form
│   ├── FileUploadStep.tsx       # Step 2: Upload
│   └── RequestSubmissionStep.tsx # Step 3: Submit
└── components/admin/
    └── AdminLayout.tsx          # Layout wrapper
```

### Backend Services

```
src/
├── server/api/routers/
│   └── migration.ts             # tRPC router
├── lib/services/
│   ├── migration-ai.ts          # AI processing
│   ├── migration-seeder.ts      # Data seeding
│   └── migration-notifications.ts # Notifications
└── app/api/uploadthing/
    └── core.ts                  # File upload config
```

## Database Schema

### MigrationRequest

```sql
model MigrationRequest {
  id                    String                @id @default(cuid())
  requesterId           String                # Admin who requested
  gymId                 String?               # Target gym (optional)
  title                 String
  description           String?
  previousSoftwareName  String?
  expectedMemberCount   Int?
  expectedPlanCount     Int?
  additionalNotes       String?
  priority              MigrationPriority     @default(NORMAL)
  status                MigrationStatus       @default(PENDING)
  
  # AI Processing Data
  aiExtractedData       Json?                 # AI analysis results
  migrationPlan         Json?                 # Generated plan
  
  # Tracking Fields
  createdAt             DateTime              @default(now())
  updatedAt             DateTime              @updatedAt
  processedAt           DateTime?
  completedAt           DateTime?
  processedBy           String?               # Superadmin who processed
  
  # Relations
  requester             AdminProfile          @relation(fields: [requesterId], references: [id])
  gym                   Gym?                  @relation(fields: [gymId], references: [id])
  uploadedFiles         MigrationFile[]
  statusUpdates         MigrationStatusUpdate[]
  notifications         MigrationNotification[]
}
```

### MigrationFile

```sql
model MigrationFile {
  id                  String              @id @default(cuid())
  migrationRequestId  String
  originalFileName    String
  uploadedFileName    String
  fileUrl             String              # UploadThing URL
  fileType            MigrationFileType
  fileSizeBytes       BigInt
  mimeType            String
  description         String?
  
  # Content Flags
  containsMembers     Boolean             @default(false)
  containsPlans       Boolean             @default(false)
  containsPayments    Boolean             @default(false)
  containsClasses     Boolean             @default(false)
  
  uploadedAt          DateTime            @default(now())
  uploadedBy          String
  
  # Relations
  migrationRequest    MigrationRequest    @relation(fields: [migrationRequestId], references: [id])
  uploader            User                @relation(fields: [uploadedBy], references: [id])
}
```

### Enums

```sql
enum MigrationStatus {
  PENDING       # Submitted, awaiting review
  PROCESSING    # AI analyzing files
  REVIEWING     # Superadmin reviewing plan
  COMPLETED     # Migration finished
  FAILED        # Migration encountered errors
  CANCELLED     # Request cancelled
}

enum MigrationPriority {
  LOW           # 30+ days
  NORMAL        # 14-30 days
  HIGH          # 7-14 days
  URGENT        # Within 7 days
}

enum MigrationFileType {
  IMAGE         # Screenshots, photos
  PDF           # Documents, reports
  SPREADSHEET   # Excel, CSV files
  JSON          # JSON exports
  TEXT          # Plain text files
  DATABASE      # SQL dumps
  OTHER         # Other file types
}
```

## API Endpoints

### Admin Endpoints

```typescript
// Create migration request
migration.create: secureAdminProcedure
  .input(createMigrationRequestSchema)
  .mutation()

// Add files to request
migration.addFiles: secureAdminProcedure
  .input({ migrationRequestId, files })
  .mutation()

// Get admin's requests
migration.getMyRequests: secureAdminProcedure
  .input({ status?, page, limit })
  .query()

// Get single request details
migration.getById: secureAdminProcedure
  .input({ id })
  .query()
```

### Superadmin Endpoints

```typescript
// Get all requests (superadmin)
migration.getAllRequests: secureSuperAdminProcedure
  .input({ status?, priority?, page, limit })
  .query()

// Update request status
migration.updateStatus: secureSuperAdminProcedure
  .input({ migrationRequestId, status, reason?, notes? })
  .mutation()

// Process files with AI
migration.processWithAI: secureSuperAdminProcedure
  .input({ migrationRequestId })
  .mutation()

// Generate database seed
migration.generateSeed: secureSuperAdminProcedure
  .input({ migrationRequestId })
  .mutation()

// Get migration statistics
migration.getStats: secureSuperAdminProcedure
  .query()
```

## File Processing

### Upload Flow

1. **Client-side Validation**
   - File type checking
   - Size validation (50MB max per file)
   - Format verification

2. **UploadThing Upload**
   - Secure cloud storage
   - Progress tracking
   - Error handling

3. **Database Storage**
   - File metadata storage
   - URL preservation
   - Content flags initialization

### Supported File Types

| Type | Extensions | Max Size | Max Count | Purpose |
|------|------------|----------|-----------|---------|
| CSV | .csv | 32MB | 5 | Data exports |
| Excel | .xlsx, .xls | 32MB | 5 | Spreadsheets |
| JSON | .json | 16MB | 5 | Structured data |
| PDF | .pdf | 32MB | 10 | Documents |
| Images | .png, .jpg, .jpeg | 16MB | 20 | Screenshots |
| Text | .txt | 8MB | 10 | Plain text |
| Archives | .zip | 128MB | 2 | Compressed files |

### File Analysis

```typescript
interface FileAnalysis {
  fileType: MigrationFileType;
  estimatedRecords: number;
  detectedColumns: string[];
  dataQuality: 'HIGH' | 'MEDIUM' | 'LOW';
  containsMembers: boolean;
  containsPlans: boolean;
  containsPayments: boolean;
  containsClasses: boolean;
  suggestedMapping: ColumnMapping[];
}
```

## AI Integration

### Processing Pipeline

1. **File Analysis**
   ```typescript
   analyzeFiles(files: MigrationFile[]): Promise<FileAnalysis[]>
   ```

2. **Data Extraction**
   ```typescript
   extractData(file: MigrationFile): Promise<ExtractedData>
   ```

3. **Schema Mapping**
   ```typescript
   mapToRepSetSchema(data: ExtractedData): Promise<MappedData>
   ```

4. **Plan Generation**
   ```typescript
   generateMigrationPlan(mappedData: MappedData[]): Promise<MigrationPlan>
   ```

### AI Services

```typescript
class MigrationAIService {
  async processMigrationFiles(requestId: string): Promise<ProcessingResult>
  async analyzeFileStructure(file: MigrationFile): Promise<FileStructure>
  async extractMemberData(file: MigrationFile): Promise<Member[]>
  async extractPlanData(file: MigrationFile): Promise<Plan[]>
  async generateMigrationTimeline(data: ExtractedData): Promise<Timeline>
}
```

## Status Management

### Status Transitions

```mermaid
graph LR
    A[PENDING] --> B[PROCESSING]
    B --> C[REVIEWING]
    C --> D[COMPLETED]
    C --> E[FAILED]
    A --> F[CANCELLED]
    B --> F
    C --> F
```

### Status Updates

```typescript
interface StatusUpdate {
  migrationRequestId: string;
  fromStatus: MigrationStatus | null;
  toStatus: MigrationStatus;
  reason?: string;
  notes?: string;
  changedBy: string;
  changedAt: DateTime;
}
```

### Notifications

- **Admin Notifications:**
  - Request received confirmation
  - Status change updates
  - Migration completion notice

- **Superadmin Notifications:**
  - New request alerts
  - Processing failures
  - Review required notices

## Error Handling

### Common Errors

1. **File Upload Errors**
   - File too large
   - Invalid file type
   - Upload timeout
   - Storage failure

2. **Processing Errors**
   - Corrupt file data
   - Unsupported format
   - AI processing failure
   - Mapping conflicts

3. **Validation Errors**
   - Missing required data
   - Invalid data format
   - Schema mismatch
   - Relationship conflicts

### Error Recovery

```typescript
interface ErrorRecovery {
  errorType: 'UPLOAD' | 'PROCESSING' | 'VALIDATION';
  retryStrategy: 'AUTOMATIC' | 'MANUAL' | 'NONE';
  maxRetries: number;
  escalationPath: 'ADMIN' | 'SUPERADMIN' | 'SUPPORT';
}
```

## Security & Validation

### Access Control

- **Admin Access:** Own requests only
- **Superadmin Access:** All requests
- **File Access:** Authenticated users only
- **Upload Security:** Virus scanning, type validation

### Data Privacy

- **Encryption:** Files encrypted in transit and at rest
- **Access Logging:** All file access logged
- **Retention:** Files deleted after successful migration
- **Anonymization:** PII handling during processing

### Validation Rules

1. **File Validation**
   - Size limits enforced
   - Type restrictions
   - Content scanning

2. **Data Validation**
   - Required field checking
   - Format validation
   - Relationship integrity

3. **Business Logic Validation**
   - Member count limits
   - Plan configuration checks
   - Payment history validation

## Monitoring & Analytics

### Key Metrics

- **Request Volume:** Requests per day/week/month
- **Processing Time:** Average time per phase
- **Success Rate:** Completed vs failed requests
- **File Analysis:** File types and sizes
- **Error Rates:** By category and severity

### Dashboards

1. **Admin Dashboard**
   - Request status tracking
   - Migration progress
   - Data preview

2. **Superadmin Dashboard**
   - System overview
   - Performance metrics
   - Error monitoring
   - Resource utilization

## Best Practices

### For Admins

1. **File Preparation**
   - Clean data before upload
   - Use descriptive file names
   - Include all relevant data types

2. **Request Submission**
   - Provide accurate member counts
   - Set appropriate priority
   - Include detailed notes

### For Superadmins

1. **Request Review**
   - Verify file integrity
   - Validate business requirements
   - Check data quality

2. **Migration Execution**
   - Test on staging first
   - Monitor progress closely
   - Validate results thoroughly

## Conclusion

The RepSet Migration System provides a comprehensive, secure, and automated approach to data migration. With AI-powered analysis, robust error handling, and clear role separation, it ensures successful data transfer while maintaining data integrity and system security.

For technical support or questions about the migration process, contact the RepSet development team.