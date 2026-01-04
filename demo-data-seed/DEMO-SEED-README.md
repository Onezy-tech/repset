# 🏋️ Test Demo Gym - Comprehensive Seed Data

This repository contains professional seed data files to populate your **Test Demo Gym** with realistic, comprehensive data perfect for client demonstrations and pitches.

## 📋 What Gets Created

### 👥 **Members & Profiles**
- **45+ realistic gym members** with authentic Indian names
- Complete member profiles with Bhopal addresses
- Diverse fitness goals, occupations, and demographics
- **Progress tracking** with body measurements over time
- Realistic **attendance patterns** based on member preferences

### 👔 **Staff Management**
- **12 diverse staff members** across different roles
- Complete employment details with salaries and benefits
- **3 months of attendance records** with realistic patterns
- **6 months of payroll records** with deductions and bonuses
- **Leave management** with approval workflows

### 💰 **Financial Data**
- Comprehensive **membership plans** (Basic, Premium, VIP, Student)
- **Payment records** with various payment methods (UPI, Cash, Card)
- **Membership renewals** with discount applications
- **Additional services** (Personal Training, Nutrition, etc.)
- **Professional invoices** with GST calculations
- **Staff payroll** with PF, TDS, and insurance deductions

### 🏃 **Classes & Activities**
- **8 class categories** (Yoga, HIIT, Strength Training, etc.)
- **2 weeks of scheduled classes** with realistic timing
- Class enrollments and capacity management
- Equipment requirements and difficulty levels

### 📊 **Analytics Ready Data**
- **Member engagement metrics** and retention data
- **Financial reporting** with revenue and expense tracking
- **Staff productivity** and attendance analytics
- **Class popularity** and scheduling optimization data

## 🚀 Quick Start

### Prerequisites
```bash
# Ensure you have the required dependencies
npm install @prisma/client @faker-js/faker

# Make sure Prisma is properly set up
npx prisma generate
```

### Option 1: Run Everything (Recommended)
```bash
# Run the master script that executes everything in sequence
node run-demo-seed.js
```

### Option 2: Run Individual Scripts
```bash
# Step 1: Create core member and staff data
node realistic-demo-seed.js

# Step 2: Add financial and HR data
node enhanced-financial-seed.js
```

## 📊 Expected Results

After running the seed scripts, your **Test Demo Gym** will have:

| Category | Count | Details |
|----------|-------|---------|
| 👥 **Members** | 45+ | With subscriptions, payments, and profiles |
| 👔 **Staff** | 12 | With employment details and attendance |
| 💳 **Plans** | 6 | From ₹999 to ₹19,999 with varied benefits |
| 💰 **Payments** | 100+ | Including renewals and additional services |
| 📊 **Attendance** | 1000+ | Realistic patterns over 60 days |
| 🏃 **Classes** | 50+ | Scheduled across 2 weeks |
| 📄 **Invoices** | 30+ | Professional format with GST |
| 🏖️ **Leave Requests** | 40+ | Various types with approval status |

### Revenue Overview
- **Expected Total Revenue**: ₹2,00,000 - ₹3,50,000
- **Monthly Recurring Revenue**: ₹60,000 - ₹1,00,000
- **Staff Expenses**: ₹2,50,000 - ₹4,00,000 (6 months)

## 🎯 Perfect for Client Demos

### Key Demo Scenarios

1. **🏢 Multi-Location Management**
   - Show how Test Demo Gym operates efficiently
   - Demonstrate centralized admin control

2. **📈 Member Growth & Retention**
   - Display member onboarding trends
   - Show engagement and attendance patterns

3. **💼 Staff & HR Management**
   - Payroll automation and accuracy
   - Leave management and approval workflows

4. **💰 Financial Analytics**
   - Revenue tracking and forecasting
   - Expense management and profitability

5. **🏃 Class & Schedule Management**
   - Optimize class timing and capacity
   - Track instructor performance

## 🔧 Customization

### Modify Data for Your Needs

**Change Member Count:**
```javascript
// In realistic-demo-seed.js, line ~411
for (let i = 0; i < 45; i++) { // Change 45 to desired number
```

**Adjust Staff Size:**
```javascript
// In realistic-demo-seed.js, line ~285
for (let i = 0; i < 12; i++) { // Change 12 to desired number
```

**Update Financial Ranges:**
```javascript
// In realistic-demo-seed.js, modify membershipPlans array
{ name: 'Basic Monthly', price: 1499, ... } // Adjust prices
```

## 📱 Demo Presentation Tips

### Highlight These Features
1. **Real-time Dashboard** - Show current active members, today's revenue
2. **Member Profiles** - Demonstrate detailed member information and progress
3. **Financial Reports** - Display revenue trends and payment analytics  
4. **Staff Management** - Show attendance tracking and payroll automation
5. **Class Scheduling** - Highlight automated capacity management
6. **Mobile-Friendly** - Show responsive design across devices

### Key Talking Points
- **"Look at this authentic Indian gym data"** - Bhopal addresses, Indian names
- **"Complete financial transparency"** - Every transaction tracked
- **"Automated HR operations"** - Payroll calculated automatically
- **"Member engagement insights"** - See who's active, who needs attention
- **"Scalable for any gym size"** - From 50 to 5000+ members

## 🛠️ Troubleshooting

### Common Issues

**Database Connection Errors:**
```bash
# Check your .env file has correct DATABASE_URL
# Ensure PostgreSQL is running
```

**Faker.js Errors:**
```bash
npm install @faker-js/faker@latest
```

**Prisma Errors:**
```bash
npx prisma generate
npx prisma db push
```

## 🌟 Pro Tips

1. **Run during client calls** - Generate fresh data live to show platform capabilities
2. **Customize names** - Add client's local area names for better connection
3. **Adjust dates** - Modify date ranges to match client's business timeline
4. **Scale appropriately** - Adjust member/staff counts based on client's gym size

## 📞 Support

If you encounter any issues or need customization:
- Check the console output for detailed error messages
- Ensure all dependencies are properly installed
- Verify your database connection is working
- Make sure your Test Demo Gym exists in the database

---

**🎉 Your comprehensive gym management platform demo is now ready to impress clients!**