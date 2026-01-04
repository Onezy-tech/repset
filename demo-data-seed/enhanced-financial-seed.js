const { PrismaClient } = require('@prisma/client');
const { faker } = require('@faker-js/faker');

const prisma = new PrismaClient();

// Your existing data IDs from the data folder
const ADMIN_USER_ID = 'cmgnr6g6w0000mh0uib65eq59';
const ADMIN_PROFILE_ID = 'cmgnr9hw60002mh0uwtvxp5wu';
const DEMO_GYM_ID = 'cmgnr9hzr0004mh0uh4h5ssdt'; // Test Demo Gym ID

// Utility functions
const createDateInRange = (startDate, endDate) => {
  return new Date(startDate.getTime() + Math.random() * (endDate.getTime() - startDate.getTime()));
};

const generateReceiptNumber = () => {
  return `RCP${faker.string.numeric(8)}`;
};

// Generate payroll for staff members
async function generateStaffPayroll() {
  console.log('💰 Creating staff payroll records...');
  
  // Get all active staff members for the demo gym
  const staffMembers = await prisma.staffProfile.findMany({
    where: {
      status: 'ACTIVE',
      user: {
        userRoles: {
          some: {
            gymId: DEMO_GYM_ID,
            role: 'STAFF'
          }
        }
      }
    },
    include: {
      user: true
    }
  });

  // Generate payroll for the last 6 months
  const payrollRecords = [];
  
  for (const staff of staffMembers) {
    // Get salary from employment details or default salary field
    const employmentDetails = staff.employmentDetails || {};
    const baseSalary = employmentDetails.baseSalary || staff.salary || 25000;
    
    for (let month = 0; month < 6; month++) {
      const payPeriodStart = new Date();
      payPeriodStart.setMonth(payPeriodStart.getMonth() - month - 1);
      payPeriodStart.setDate(1); // First day of month
      
      const payPeriodEnd = new Date(payPeriodStart);
      payPeriodEnd.setMonth(payPeriodEnd.getMonth() + 1);
      payPeriodEnd.setDate(0); // Last day of month
      
      const payDate = new Date(payPeriodEnd);
      payDate.setDate(payDate.getDate() + faker.number.int({ min: 1, max: 5 })); // Pay within 5 days of month end
      
      // Calculate payroll components
      const overtimeHours = faker.number.int({ min: 0, max: 20 });
      const overtimePay = overtimeHours * (baseSalary / 160) * 1.5; // Assuming 160 hours/month regular
      
      const bonuses = faker.datatype.boolean(0.3) ? faker.number.int({ min: 500, max: 3000 }) : 0; // 30% chance of bonus
      const leavePayments = faker.datatype.boolean(0.2) ? faker.number.int({ min: 1000, max: 5000 }) : 0; // 20% chance of leave pay
      
      const grossPay = baseSalary + overtimePay + bonuses + leavePayments;
      
      // Deductions
      const deductions = [];
      const pfDeduction = grossPay * 0.12; // 12% PF
      const taxDeduction = grossPay > 30000 ? grossPay * 0.05 : 0; // 5% tax if salary > 30k
      const insuranceDeduction = faker.datatype.boolean(0.5) ? 500 : 0; // 50% have insurance
      
      deductions.push(
        { type: 'PF', amount: pfDeduction, description: 'Provident Fund' },
        { type: 'TDS', amount: taxDeduction, description: 'Tax Deducted at Source' }
      );
      
      if (insuranceDeduction > 0) {
        deductions.push({ type: 'Insurance', amount: insuranceDeduction, description: 'Health Insurance Premium' });
      }
      
      const totalDeductions = deductions.reduce((sum, ded) => sum + ded.amount, 0);
      const netPay = grossPay - totalDeductions;
      
      const payrollRecord = await prisma.staffPayroll.create({
        data: {
          staffId: staff.id,
          gymId: DEMO_GYM_ID,
          payPeriodStart: payPeriodStart,
          payPeriodEnd: payPeriodEnd,
          payDate: payDate,
          basePay: baseSalary,
          overtimePay: overtimePay,
          leavePayments: leavePayments,
          bonuses: bonuses,
          grossPay: grossPay,
          deductions: deductions,
          totalDeductions: totalDeductions,
          netPay: netPay,
          status: faker.helpers.arrayElement(['PAID', 'PAID', 'PAID', 'APPROVED']), // 75% paid
          calculatedBy: ADMIN_USER_ID,
          approvedBy: ADMIN_USER_ID,
          notes: bonuses > 0 ? 'Performance bonus included' : null,
          createdAt: payDate,
          updatedAt: payDate
        }
      });
      
      payrollRecords.push(payrollRecord);
    }
  }
  
  console.log(`✅ Created ${payrollRecords.length} payroll records for ${staffMembers.length} staff members`);
  return payrollRecords;
}

// Generate additional payment records
async function generateAdditionalPayments() {
  console.log('💳 Creating additional payment records...');
  
  // Get all gym members
  const members = await prisma.user.findMany({
    where: {
      userRoles: {
        some: {
          gymId: DEMO_GYM_ID,
          role: 'MEMBER'
        }
      }
    },
    include: {
      memberProfile: {
        include: {
          gymSubscriptions: {
            include: {
              plan: true
            }
          }
        }
      }
    }
  });
  
  const gymPlans = await prisma.gymPlan.findMany({
    where: { gymId: DEMO_GYM_ID }
  });
  
  const additionalPayments = [];
  
  // Generate additional services payments (Personal Training, etc.)
  for (const member of members.slice(0, 15)) { // 15 members bought additional services
    const numServices = faker.number.int({ min: 1, max: 3 });
    
    for (let i = 0; i < numServices; i++) {
      const serviceType = faker.helpers.arrayElement([
        'Personal Training Session',
        'Nutrition Consultation',
        'Body Composition Analysis',
        'Fitness Assessment',
        'Guest Pass',
        'Locker Rental'
      ]);
      
      let servicePrice;
      switch (serviceType) {
        case 'Personal Training Session':
          servicePrice = faker.number.int({ min: 800, max: 1500 });
          break;
        case 'Nutrition Consultation':
          servicePrice = faker.number.int({ min: 500, max: 1000 });
          break;
        case 'Body Composition Analysis':
          servicePrice = faker.number.int({ min: 300, max: 600 });
          break;
        case 'Fitness Assessment':
          servicePrice = faker.number.int({ min: 400, max: 800 });
          break;
        case 'Guest Pass':
          servicePrice = faker.number.int({ min: 100, max: 300 });
          break;
        case 'Locker Rental':
          servicePrice = faker.number.int({ min: 200, max: 500 });
          break;
        default:
          servicePrice = faker.number.int({ min: 200, max: 800 });
      }
      
      const paymentDate = createDateInRange(new Date(2024, 0, 1), new Date());
      
      const payment = await prisma.payment.create({
        data: {
          userId: member.id,
          gymId: DEMO_GYM_ID,
          planScope: 'GYM',
          amount: servicePrice,
          originalAmount: servicePrice,
          discountAmount: 0,
          finalAmount: servicePrice,
          currency: 'INR',
          providerOrderId: `order_${Date.now()}_${faker.string.alphanumeric(8)}`,
          status: 'CAPTURED',
          paymentType: faker.helpers.arrayElement(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']),
          isManual: true,
          recordedByAdminId: ADMIN_PROFILE_ID,
          receiptNumber: generateReceiptNumber(),
          notes: `Payment for ${serviceType}`,
          createdAt: paymentDate,
          updatedAt: paymentDate
        }
      });
      
      additionalPayments.push(payment);
    }
  }
  
  // Generate membership renewals
  const renewalMembers = members.filter(() => faker.datatype.boolean(0.4)); // 40% renewed
  
  for (const member of renewalMembers) {
    const numRenewals = faker.number.int({ min: 1, max: 2 });
    
    for (let i = 0; i < numRenewals; i++) {
      const renewalPlan = faker.helpers.arrayElement(gymPlans);
      const renewalDate = createDateInRange(new Date(2024, 0, 1), new Date());
      
      const hasDiscount = faker.datatype.boolean(0.25); // 25% get renewal discounts
      const discountAmount = hasDiscount ? faker.number.int({ min: 200, max: 1000 }) : 0;
      
      const payment = await prisma.payment.create({
        data: {
          userId: member.id,
          gymId: DEMO_GYM_ID,
          planScope: 'GYM',
          amount: renewalPlan.price,
          originalAmount: renewalPlan.price,
          discountAmount: discountAmount,
          finalAmount: renewalPlan.price - discountAmount,
          currency: 'INR',
          providerOrderId: `order_${Date.now()}_${faker.string.alphanumeric(8)}`,
          status: 'CAPTURED',
          paymentType: faker.helpers.arrayElement(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER']),
          isManual: true,
          recordedByAdminId: ADMIN_PROFILE_ID,
          receiptNumber: generateReceiptNumber(),
          discountType: hasDiscount ? 'FIXED_AMOUNT' : null,
          discountReason: hasDiscount ? faker.helpers.arrayElement([
            'Loyalty Discount', 'Renewal Offer', 'Special Promotion', 'Member Appreciation'
          ]) : null,
          notes: `${renewalPlan.name} renewal payment${hasDiscount ? ' with discount' : ''}`,
          createdAt: renewalDate,
          updatedAt: renewalDate
        }
      });
      
      additionalPayments.push(payment);
    }
  }
  
  console.log(`✅ Created ${additionalPayments.length} additional payment records`);
  return additionalPayments;
}

// Generate staff payment records (manual payments, advances, etc.)
async function generateStaffPaymentRecords() {
  console.log('👥 Creating staff payment records...');
  
  const staffMembers = await prisma.staffProfile.findMany({
    where: {
      status: 'ACTIVE',
      user: {
        userRoles: {
          some: {
            gymId: DEMO_GYM_ID,
            role: 'STAFF'
          }
        }
      }
    }
  });
  
  const staffPayments = [];
  
  for (const staff of staffMembers) {
    // Generate 1-3 additional payments per staff member (advances, bonuses, etc.)
    const numPayments = faker.number.int({ min: 0, max: 3 });
    
    for (let i = 0; i < numPayments; i++) {
      const paymentType = faker.helpers.arrayElement([
        'Salary Advance',
        'Performance Bonus',
        'Festival Bonus',
        'Training Allowance',
        'Travel Reimbursement',
        'Overtime Payment'
      ]);
      
      let amount;
      switch (paymentType) {
        case 'Salary Advance':
          amount = faker.number.int({ min: 5000, max: 15000 });
          break;
        case 'Performance Bonus':
          amount = faker.number.int({ min: 2000, max: 8000 });
          break;
        case 'Festival Bonus':
          amount = faker.number.int({ min: 3000, max: 10000 });
          break;
        case 'Training Allowance':
          amount = faker.number.int({ min: 1000, max: 3000 });
          break;
        case 'Travel Reimbursement':
          amount = faker.number.int({ min: 500, max: 2000 });
          break;
        case 'Overtime Payment':
          amount = faker.number.int({ min: 1000, max: 4000 });
          break;
        default:
          amount = faker.number.int({ min: 1000, max: 5000 });
      }
      
      const paymentDate = createDateInRange(new Date(2024, 0, 1), new Date());
      
      const staffPayment = await prisma.staffPaymentRecord.create({
        data: {
          staffId: staff.id,
          gymId: DEMO_GYM_ID,
          amount: amount,
          paymentDate: paymentDate,
          description: paymentType,
          paymentMethod: faker.helpers.arrayElement(['CASH', 'BANK_TRANSFER', 'UPI']),
          notes: `${paymentType} payment for ${staff.user?.name || 'staff member'}`,
          isManual: true,
          recordedBy: ADMIN_USER_ID,
          createdAt: paymentDate,
          updatedAt: paymentDate
        }
      });
      
      staffPayments.push(staffPayment);
    }
  }
  
  console.log(`✅ Created ${staffPayments.length} staff payment records`);
  return staffPayments;
}

// Generate invoices for payments
async function generateInvoices() {
  console.log('📄 Creating invoices...');
  
  // Get payments that don't have invoices yet
  const paymentsWithoutInvoices = await prisma.payment.findMany({
    where: {
      gymId: DEMO_GYM_ID,
      status: 'CAPTURED',
      invoice: null
    },
    take: 30 // Create invoices for 30 payments
  });
  
  const invoices = [];
  
  for (const payment of paymentsWithoutInvoices) {
    const invoiceNumber = `INV${faker.string.numeric(8)}`;
    
    // Calculate tax (assuming 18% GST for services)
    const subtotal = payment.finalAmount || payment.amount;
    const taxRate = 0.18; // 18% GST
    const taxAmount = subtotal * taxRate;
    const totalAmount = subtotal + taxAmount;
    
    const invoice = await prisma.invoice.create({
      data: {
        invoiceNumber: invoiceNumber,
        userId: payment.userId,
        paymentId: payment.id,
        gymId: payment.gymId,
        planScope: payment.planScope,
        gymSubscriptionId: payment.gymSubscriptionId,
        platformSubscriptionId: payment.platformSubscriptionId,
        issueDate: payment.createdAt,
        dueDate: new Date(payment.createdAt.getTime() + 7 * 24 * 60 * 60 * 1000), // 7 days from issue
        subtotal: subtotal,
        discountAmount: payment.discountAmount || 0,
        taxAmount: taxAmount,
        totalAmount: totalAmount,
        currency: payment.currency,
        status: 'PAID', // Since payment is captured
        description: payment.notes || 'Gym membership and services',
        emailSentAt: faker.datatype.boolean(0.8) ? payment.createdAt : null, // 80% emails sent
        emailSentTo: faker.datatype.boolean(0.8) ? `member${faker.string.numeric(3)}@gmail.com` : null,
        createdAt: payment.createdAt,
        updatedAt: payment.createdAt
      }
    });
    
    invoices.push(invoice);
  }
  
  console.log(`✅ Created ${invoices.length} invoices`);
  return invoices;
}

// Generate leave requests for staff
async function generateLeaveRequests() {
  console.log('🏖️ Creating staff leave requests...');
  
  const staffMembers = await prisma.staffProfile.findMany({
    where: {
      status: 'ACTIVE',
      user: {
        userRoles: {
          some: {
            gymId: DEMO_GYM_ID,
            role: 'STAFF'
          }
        }
      }
    }
  });
  
  const leaveRequests = [];
  
  for (const staff of staffMembers) {
    // Generate 2-4 leave requests per staff member
    const numRequests = faker.number.int({ min: 2, max: 4 });
    
    for (let i = 0; i < numRequests; i++) {
      const leaveType = faker.helpers.arrayElement([
        'Annual Leave',
        'Sick Leave',
        'Personal Leave',
        'Emergency Leave',
        'Medical Leave',
        'Casual Leave'
      ]);
      
      const startDate = createDateInRange(new Date(2024, 0, 1), new Date(2024, 11, 31));
      const leaveDays = faker.number.int({ min: 1, max: 5 });
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + leaveDays - 1);
      
      const reasons = {
        'Annual Leave': 'Planned vacation with family',
        'Sick Leave': 'Fever and flu symptoms',
        'Personal Leave': 'Personal family matters',
        'Emergency Leave': 'Family emergency',
        'Medical Leave': 'Medical check-up and treatment',
        'Casual Leave': 'Personal work'
      };
      
      const leaveRequest = await prisma.staffLeaveRequest.create({
        data: {
          staffId: staff.id,
          leaveType: leaveType,
          startDate: startDate,
          endDate: endDate,
          reason: reasons[leaveType] || 'Personal reasons',
          status: faker.helpers.arrayElement(['APPROVED', 'APPROVED', 'APPROVED', 'PENDING']), // 75% approved
          approvedBy: faker.helpers.arrayElement(['APPROVED', 'APPROVED', 'APPROVED', 'PENDING']).includes('APPROVED') ? ADMIN_USER_ID : null,
          approvedAt: faker.helpers.arrayElement(['APPROVED', 'APPROVED', 'APPROVED', 'PENDING']).includes('APPROVED') ? startDate : null,
          createdAt: new Date(startDate.getTime() - 7 * 24 * 60 * 60 * 1000), // Applied 7 days before
          updatedAt: startDate
        }
      });
      
      leaveRequests.push(leaveRequest);
    }
  }
  
  console.log(`✅ Created ${leaveRequests.length} leave requests`);
  return leaveRequests;
}

// Main function
async function main() {
  console.log('💼 Starting enhanced financial data generation for Test Demo Gym...');
  console.log('🎯 Creating comprehensive financial and HR data for realistic demos\n');

  try {
    // Generate all financial and HR data
    const payrollRecords = await generateStaffPayroll();
    const additionalPayments = await generateAdditionalPayments();
    const staffPayments = await generateStaffPaymentRecords();
    const invoices = await generateInvoices();
    const leaveRequests = await generateLeaveRequests();

    // Generate summary
    const totalRevenue = await prisma.payment.aggregate({
      where: { 
        gymId: DEMO_GYM_ID,
        status: 'CAPTURED'
      },
      _sum: { finalAmount: true }
    });
    
    const totalPayroll = await prisma.staffPayroll.aggregate({
      where: { gymId: DEMO_GYM_ID },
      _sum: { netPay: true }
    });
    
    const totalStaffPayments = await prisma.staffPaymentRecord.aggregate({
      where: { gymId: DEMO_GYM_ID },
      _sum: { amount: true }
    });

    console.log('\n📊 ENHANCED FINANCIAL DATA SUMMARY:');
    console.log(`┌─ 💰 Total Revenue: ₹${totalRevenue._sum.finalAmount || 0}`);
    console.log(`├─ 👥 Staff Payroll: ₹${totalPayroll._sum.netPay || 0}`);
    console.log(`├─ 💼 Additional Staff Payments: ₹${totalStaffPayments._sum.amount || 0}`);
    console.log(`├─ 📄 Invoices Generated: ${invoices.length}`);
    console.log(`├─ 💳 Additional Payments: ${additionalPayments.length}`);
    console.log(`├─ 🏖️ Leave Requests: ${leaveRequests.length}`);
    console.log(`└─ 📊 Payroll Records: ${payrollRecords.length}`);

    console.log('\n🌟 ENHANCED DEMO FEATURES:');
    console.log('   ✅ Complete payroll management system');
    console.log('   ✅ Staff leave management with approvals');
    console.log('   ✅ Additional service payments');
    console.log('   ✅ Membership renewals with discounts');
    console.log('   ✅ Professional invoice generation');
    console.log('   ✅ Financial reporting and analytics');
    console.log('   ✅ HR management capabilities');
    console.log('   ✅ Comprehensive financial tracking');

  } catch (error) {
    console.error('❌ Error creating enhanced financial data:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .then(() => {
    console.log('\n🎉 Enhanced financial data generation completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Financial data seeding failed:', error);
    process.exit(1);
  });