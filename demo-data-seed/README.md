# Demo Data Seeding Guide

> Create realistic demo data for RepSet gym management platform

## Quick Start

```bash
# Seed Test Demo Gym (recommended for demos)
node demo-data-seed/run-demo-seed.js

# Seed specific gym by ID
node demo-data-seed/run-custom-seed.js
```

## What Gets Created

### Test Demo Gym Seed (Comprehensive)

**Members & Profiles:**
- 45+ realistic members with Indian names
- Complete profiles with Bhopal addresses
- Diverse fitness goals and demographics
- Progress tracking with body measurements
- Realistic attendance patterns

**Staff Management:**
- 12 staff members across roles
- Complete employment details with salaries
- 3 months of attendance records
- 6 months of payroll records
- Leave management with approvals

**Financial Data:**
- 6 membership plans (₹999 - ₹19,999)
- 100+ payment records (UPI, Cash, Card)
- Membership renewals with discounts
- Additional services (Personal Training, Nutrition)
- Professional invoices with GST
- Staff payroll with PF, TDS, insurance

**Classes & Activities:**
- 8 class categories (Yoga, HIIT, Strength, etc.)
- 2 weeks of scheduled classes
- Class enrollments and capacity management
- Equipment requirements

**Analytics Data:**
- Member engagement and retention metrics
- Financial reporting data
- Staff productivity analytics
- Class popularity data

### Expected Results

| Category | Count | Details |
|----------|-------|---------|
| Members | 45+ | With subscriptions and profiles |
| Staff | 12 | With employment and attendance |
| Plans | 6 | ₹999 to ₹19,999 |
| Payments | 100+ | Multiple payment methods |
| Attendance | 1000+ | 60 days of realistic patterns |
| Classes | 50+ | 2 weeks scheduled |
| Invoices | 30+ | Professional format with GST |
| Leave Requests | 40+ | Various types with status |

**Revenue Overview:**
- Total Revenue: ₹2,00,000 - ₹3,50,000
- Monthly Recurring: ₹60,000 - ₹1,00,000
- Staff Expenses: ₹2,50,000 - ₹4,00,000 (6 months)

## Custom Gym Seed

For seeding a specific gym ID:

**Edit `run-custom-seed.js`:**
```javascript
const GYM_ID = 'your-gym-id-here';
```

**Run:**
```bash
node demo-data-seed/run-custom-seed.js
```

**Creates:**
- 4 membership plans
- 8 staff members
- 25 gym members
- Subscriptions for all members
- Payment records
- 30 days of attendance data

## Customization

### Adjust Member Count

```javascript
// In realistic-demo-seed.js, line ~411
for (let i = 0; i < 45; i++) { // Change to desired number
```

### Adjust Staff Count

```javascript
// In realistic-demo-seed.js, line ~285
for (let i = 0; i < 12; i++) { // Change to desired number
```

### Modify Plan Prices

```javascript
// In realistic-demo-seed.js, modify membershipPlans array
{ name: 'Basic Monthly', price: 1499, ... } // Adjust prices
```

### Change Location Data

```javascript
// Update addresses array with your city/area
const addresses = [
  'Your City, Area 1',
  'Your City, Area 2',
  // ...
];
```

## Demo Presentation Tips

### Key Features to Highlight

1. **Real-time Dashboard** - Current active members, today's revenue
2. **Member Profiles** - Detailed information and progress tracking
3. **Financial Reports** - Revenue trends and payment analytics
4. **Staff Management** - Attendance tracking and payroll automation
5. **Class Scheduling** - Automated capacity management
6. **Mobile-Friendly** - Responsive design across devices

### Talking Points

- "Authentic Indian gym data" - Bhopal addresses, Indian names
- "Complete financial transparency" - Every transaction tracked
- "Automated HR operations" - Payroll calculated automatically
- "Member engagement insights" - Active members, attention needed
- "Scalable for any gym size" - 50 to 5000+ members

## Biometric IDs

All users (staff and members) automatically get biometric IDs:

**Format:** 13-digit timestamp-based number  
**Example:** `1735567890123`

**Implementation:**
```typescript
const generateBiometricId = () => {
  return Date.now() + faker.number.int({ min: 0, max: 999 });
};
```

**Benefits:**
- Unique identification per user
- Realistic timestamp format
- Automatic generation
- Database indexed for fast lookups
- Ready for biometric device integration

## Prerequisites

```bash
# Install dependencies
npm install @prisma/client @faker-js/faker

# Generate Prisma client
npx prisma generate

# Ensure database is running
# Check .env has correct DATABASE_URL
```

## Troubleshooting

### Database Connection Errors

```bash
# Check .env file
DATABASE_URL="postgresql://..."

# Ensure PostgreSQL is running
# Test connection
npx prisma db pull
```

### Faker.js Errors

```bash
npm install @faker-js/faker@latest
```

### Prisma Errors

```bash
npx prisma generate
npx prisma db push
```

### Gym Not Found

If seeding custom gym:
- Verify gym ID is correct
- Check gym exists in database
- Ensure database connection works

## Viewing Seeded Data

```bash
# Open Prisma Studio
npx prisma studio

# Navigate to:
# - User (members and staff)
# - MemberProfile
# - StaffProfile
# - Subscription
# - Payment
# - Attendance
```

## Files

- `realistic-demo-seed.js` - Main comprehensive seed
- `enhanced-financial-seed.js` - Additional financial data
- `custom-gym-seed.ts` - Specific gym seeding
- `run-demo-seed.js` - Runner for demo seed
- `run-custom-seed.js` - Runner for custom seed

## Pro Tips

1. **Run during client calls** - Generate fresh data live
2. **Customize names** - Add client's local area names
3. **Adjust dates** - Match client's business timeline
4. **Scale appropriately** - Adjust counts based on gym size
5. **Clear old data** - Reset database before re-seeding for clean demos

## Support

For issues:
1. Check console output for error messages
2. Verify all dependencies installed
3. Confirm database connection working
4. Ensure gym exists (for custom seed)
5. Check Prisma schema is up to date

---

**Ready to create impressive demo data! 🎉**
