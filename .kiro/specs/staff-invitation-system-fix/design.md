# Design Document

## Overview

This design addresses critical failures in the staff invitation system by implementing a robust data persistence layer, proper email delivery, and staff profile creation that mirrors the working member invitation flow. The solution focuses on fixing API integration, database operations, and ensuring proper temporary Clerk ID generation.

## Architecture

### Current Issues Analysis

1. **Data Persistence Failure**: Staff invitation data is not being saved to the database
2. **Email Delivery Failure**: Invitation emails are not being sent to staff members
3. **Profile Creation Failure**: Staff profiles are not being created with temporary Clerk IDs
4. **API Integration Issues**: Staff invitation API may not be properly implemented or connected
5. **Data Display Issues**: Staff list and profiles not showing complete information

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                Staff Invitation System Fix                  │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │  Frontend Modal │  │   API Layer     │  │   Database      │ │
│  │   (Fixed UI)    │  │  (Fixed tRPC)   │  │  (Fixed ORM)    │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐ │
│  │ Email Service   │  │ Profile Creator │  │ Clerk ID Mgmt   │ │
│  │   (Fixed)       │  │   (Fixed)       │  │   (Fixed)       │ │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Components and Interfaces

### 1. Staff Invitation API (Fixed)

**Current Issues:**
- API endpoint may not exist or be properly configured
- Data mapping between frontend and backend is incorrect
- Database operations are failing silently

**Design Solution:**
```typescript
// Fixed API endpoint structure
interface StaffInviteRequest {
  gymId: string;
  name: string;
  email: string;
  phone: string;
  roleType: StaffRoleType;
  department: string;
  startDate: string;
  employmentDetails: {
    baseSalary: number;
    salaryType: SalaryType;
    currency: string;
    workingHours: {
      regularHoursPerWeek: number;
      regularHoursPerDay: number;
      workDays: string[];
      startTime: string;
      endTime: string;
    };
    shiftPattern: {
      type: ShiftType;
      shifts: ShiftConfig[];
    };
    contractType: ContractType;
    probationPeriod: number;
    noticePeriod: number;
    annualLeaveEntitlement: number;
    sickLeaveEntitlement: number;
    benefits: string[];
  };
  invitedByAdminProfileId: string;
}

interface StaffInviteResponse {
  success: boolean;
  data: {
    id: string;
    token: string;
    staffProfileId: string;
    tempClerkId: string;
  };
  message: string;
}
```

### 2. Database Schema (Fixed)

**Staff Invites Table:**
```sql
CREATE TABLE staff_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES gyms(id),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  role_type VARCHAR(100) NOT NULL,
  department VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  employment_details JSONB NOT NULL,
  invited_by_admin_profile_id UUID NOT NULL,
  token VARCHAR(255) UNIQUE NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP DEFAULT (NOW() + INTERVAL '7 days')
);
```

**Staff Profiles Table (Enhanced):**
```sql
CREATE TABLE staff_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(255), -- Clerk user ID (null for temp profiles)
  temp_clerk_id VARCHAR(255), -- Temporary ID for pending invitations
  gym_id UUID NOT NULL REFERENCES gyms(id),
  employee_id VARCHAR(100) UNIQUE,
  role_type VARCHAR(100) NOT NULL,
  department VARCHAR(100) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  status VARCHAR(50) DEFAULT 'pending',
  employment_details JSONB NOT NULL,
  staff_invite_id UUID REFERENCES staff_invites(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 3. Temporary Clerk ID Generation (Fixed)

**Pattern Matching Member Invitations:**
```typescript
function generateTempClerkId(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  return `temp_clerk_${timestamp}_${random}`;
}

// Usage in staff profile creation
const tempClerkId = generateTempClerkId();
const staffProfile = await createStaffProfile({
  tempClerkId,
  gymId,
  roleType,
  department,
  employmentDetails,
  staffInviteId: invite.id,
  status: 'pending'
});
```

### 4. Email Service Integration (Fixed)

**Email Template and Delivery:**
```typescript
interface StaffInvitationEmail {
  to: string;
  subject: string;
  template: 'staff-invitation';
  data: {
    staffName: string;
    gymName: string;
    roleName: string;
    department: string;
    invitationLink: string;
    adminName: string;
    expiryDate: string;
  };
}

async function sendStaffInvitationEmail(
  invite: StaffInvite,
  gym: Gym,
  admin: AdminProfile
): Promise<boolean> {
  try {
    const invitationLink = `${process.env.NEXT_PUBLIC_APP_URL}/invitations/accept/${invite.id}`;
    
    await emailService.send({
      to: invite.email,
      subject: `Staff Invitation - ${gym.name}`,
      template: 'staff-invitation',
      data: {
        staffName: invite.name,
        gymName: gym.name,
        roleName: STAFF_ROLE_LABELS[invite.roleType],
        department: invite.department,
        invitationLink,
        adminName: admin.name,
        expiryDate: invite.expiresAt.toLocaleDateString()
      }
    });
    
    return true;
  } catch (error) {
    console.error('Failed to send staff invitation email:', error);
    return false;
  }
}
```

### 5. Staff Profile Creation Service (Fixed)

**Complete Profile Creation Flow:**
```typescript
async function createStaffInvitation(data: StaffInviteRequest) {
  const transaction = await db.transaction();
  
  try {
    // 1. Create staff invitation record
    const invite = await transaction.staffInvites.create({
      data: {
        ...data,
        token: generateInvitationToken(),
        status: 'pending',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
      }
    });

    // 2. Generate temporary Clerk ID
    const tempClerkId = generateTempClerkId();

    // 3. Create staff profile with temp ID
    const staffProfile = await transaction.staffProfiles.create({
      data: {
        tempClerkId,
        gymId: data.gymId,
        employeeId: generateEmployeeId(data.gymId),
        roleType: data.roleType,
        department: data.department,
        startDate: new Date(data.startDate),
        status: 'pending',
        employmentDetails: data.employmentDetails,
        staffInviteId: invite.id
      }
    });

    // 4. Send invitation email
    const gym = await getGymById(data.gymId);
    const admin = await getAdminProfile(data.invitedByAdminProfileId);
    const emailSent = await sendStaffInvitationEmail(invite, gym, admin);

    // 5. Update invitation status based on email delivery
    await transaction.staffInvites.update({
      where: { id: invite.id },
      data: { 
        status: emailSent ? 'sent' : 'pending',
        emailSentAt: emailSent ? new Date() : null
      }
    });

    await transaction.commit();

    return {
      success: true,
      data: {
        id: invite.id,
        token: invite.token,
        staffProfileId: staffProfile.id,
        tempClerkId: staffProfile.tempClerkId
      }
    };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}
```

### 6. Staff List Data Fetching (Fixed)

**Enhanced Staff Query:**
```typescript
async function getStaffList(gymId: string) {
  const staff = await db.staffProfiles.findMany({
    where: { gymId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true
        }
      },
      staffInvite: {
        select: {
          status: true,
          createdAt: true,
          expiresAt: true
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  return staff.map(profile => ({
    id: profile.id,
    name: profile.user?.name || profile.staffInvite?.name || 'Unknown',
    email: profile.user?.email || profile.staffInvite?.email || 'Unknown',
    role: profile.roleType,
    department: profile.department,
    status: profile.status,
    workingHours: profile.employmentDetails.workingHours,
    contractType: profile.employmentDetails.contractType,
    startDate: profile.startDate,
    isTemporary: !!profile.tempClerkId,
    invitationStatus: profile.staffInvite?.status
  }));
}
```

### 7. Invitation Acceptance Flow (Fixed)

**Mirroring Member Acceptance:**
```typescript
async function acceptStaffInvitation(inviteId: string, clerkUserId: string) {
  const transaction = await db.transaction();
  
  try {
    // 1. Validate invitation
    const invite = await transaction.staffInvites.findUnique({
      where: { id: inviteId },
      include: { staffProfile: true }
    });

    if (!invite || invite.status !== 'sent' || invite.expiresAt < new Date()) {
      throw new Error('Invalid or expired invitation');
    }

    // 2. Update staff profile with real Clerk ID
    await transaction.staffProfiles.update({
      where: { id: invite.staffProfile.id },
      data: {
        userId: clerkUserId,
        tempClerkId: null, // Remove temporary ID
        status: 'active',
        activatedAt: new Date()
      }
    });

    // 3. Update invitation status
    await transaction.staffInvites.update({
      where: { id: inviteId },
      data: {
        status: 'accepted',
        acceptedAt: new Date()
      }
    });

    // 4. Create user permissions and roles
    await assignStaffPermissions(clerkUserId, invite.gymId, invite.roleType);

    await transaction.commit();

    return { success: true };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}
```

## Error Handling

### Database Transaction Safety
- All operations wrapped in transactions
- Proper rollback on failures
- Detailed error logging
- Graceful error recovery

### API Error Responses
```typescript
interface APIError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

// Example error responses
const errors = {
  VALIDATION_FAILED: {
    code: 'VALIDATION_FAILED',
    message: 'Form data validation failed'
  },
  EMAIL_DELIVERY_FAILED: {
    code: 'EMAIL_DELIVERY_FAILED',
    message: 'Failed to send invitation email'
  },
  DATABASE_ERROR: {
    code: 'DATABASE_ERROR',
    message: 'Database operation failed'
  }
};
```

## Testing Strategy

### Unit Tests
- API endpoint functionality
- Database operations
- Email service integration
- Temporary ID generation
- Data validation

### Integration Tests
- Complete invitation flow
- Email delivery verification
- Database consistency
- Error handling scenarios

### End-to-End Tests
- Full user journey from invitation to acceptance
- Staff profile creation and activation
- Data persistence verification
- Email notification delivery

## Implementation Notes

### Priority Order
1. Fix database schema and operations
2. Implement proper API endpoints
3. Fix temporary Clerk ID generation
4. Implement email service
5. Update frontend integration
6. Test complete flow

### Migration Strategy
- Create missing database tables
- Update existing staff profiles
- Implement backward compatibility
- Gradual rollout with monitoring