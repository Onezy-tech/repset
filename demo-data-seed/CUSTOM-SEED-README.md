# Custom Gym Seed Script

This seed script creates realistic demo data for a specific gym ID.

## Gym ID
**cmjqx6lr9000304jwphge4igd**

## What Gets Created

### 1. Membership Plans (4 plans)
- Basic Monthly (₹1,499 / 30 days)
- Premium Monthly (₹2,499 / 30 days)
- Quarterly Plan (₹5,999 / 90 days)
- Annual VIP (₹19,999 / 365 days)

### 2. Staff Members (8 staff)
- Personal Trainers
- Yoga Instructors
- Nutritionist
- Front Desk Staff
- Gym Manager

Each staff member includes:
- Realistic Indian names
- Phone numbers
- Email addresses
- Employee IDs
- Salary information
- Department assignments
- Role assignments

### 3. Gym Members (25 members)
- Diverse member profiles with Indian names
- Realistic Bhopal addresses
- Age range: 18-55 years
- Gender distribution
- Emergency contacts
- Fitness goals and preferences
- Workout time preferences
- Available days for workout

### 4. Subscriptions
- Each member gets a subscription to one of the plans
- Mix of active and expired subscriptions
- Auto-renewal settings (60% enabled)
- Realistic start and end dates

### 5. Payments
- Payment records for all subscriptions
- Multiple payment methods (Cash, UPI, Card, Bank Transfer)
- 20% of payments include discounts
- Discount reasons (First Time Member, Student Discount, Referral Bonus)
- Receipt numbers generated

### 6. Attendance Records
- Last 30 days of attendance data
- 50% attendance rate for active members
- Respects member's preferred workout times
- Respects member's available days
- Realistic check-in and check-out times
- Workout duration: 45-120 minutes

## How to Run

### Prerequisites
Make sure you have:
- Node.js installed
- Database connection configured
- Prisma client generated

### Run the Seed

```bash
# From the project root
npx tsx deme-data-seed/custom-gym-seed.ts
```

Or add to package.json scripts:

```json
"seed:custom-gym": "npx tsx deme-data-seed/custom-gym-seed.ts"
```

Then run:

```bash
npm run seed:custom-gym
```

## Expected Output

The script will:
1. ✅ Verify the gym exists
2. 💳 Create membership plans
3. 👥 Create staff members (with progress indicators)
4. 👤 Create gym members (with progress indicators)
5. 📊 Create attendance records
6. 📈 Display a summary with:
   - Total staff count
   - Total member count
   - Active subscriptions
   - Total revenue
   - Total payments
   - Attendance records

## Summary Statistics

After running, you'll see something like:

```
🎯 GYM SUMMARY:
┌─ 🏢 Gym: [Your Gym Name]
├─ 🆔 Gym ID: cmjqx6lr9000304jwphge4igd
├─ 👥 Staff Members: 8
├─ 👤 Gym Members: 25
├─ ✅ Active Subscriptions: ~20
├─ 💳 Membership Plans: 4
├─ 💰 Total Revenue: ₹[Amount]
├─ 📊 Total Payments: 25
└─ 📅 Attendance Records: ~200-300
```

## Data Characteristics

### Realistic Features
- Indian names (male and female)
- Bhopal-based addresses
- Indian phone numbers (10 digits)
- Realistic occupations
- Age-appropriate fitness goals
- Proper date ranges and timelines

### Randomization
- Gender distribution
- Plan selection
- Payment methods
- Discount application
- Attendance patterns
- Workout times

## Troubleshooting

### Gym Not Found
If you see "Gym with ID not found", verify:
- The gym ID is correct
- The gym exists in your database
- Database connection is working

### No Admin Profile Warning
If you see "No admin profile found", it means:
- Payments will be created without recordedByAdminId
- This is not critical for demo data
- The seed will still complete successfully

### Duplicate Errors
If you run the seed multiple times:
- Plans will be upserted (updated if exists)
- New users will be created each time
- Consider clearing data before re-running

## Customization

To modify the seed data, edit `custom-gym-seed.ts`:

- Change number of staff: Line ~180 (`for (let i = 0; i < 8; i++)`)
- Change number of members: Line ~240 (`for (let i = 0; i < 25; i++)`)
- Modify plans: Lines ~110-130
- Adjust attendance rate: Line ~360 (`if (Math.random() < 0.5)`)
- Change date ranges: Various `createDateInRange()` calls

## Notes

- All emails are unique with timestamps
- All clerk IDs are unique
- Phone numbers are randomly generated
- Addresses are Bhopal-based
- Dates are realistic and chronological
- Subscriptions respect plan durations
- Attendance respects subscription dates

## Support

For issues or questions, check:
1. Database connection
2. Prisma schema is up to date
3. All dependencies are installed
4. Gym ID is correct
