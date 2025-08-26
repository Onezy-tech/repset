/**
 * Script to create test tickets for the support system
 * Run with: node scripts/create-test-tickets.js
 */

const { PrismaClient } = require('@prisma/client');

// Override DATABASE_URL for local script execution
process.env.DATABASE_URL = 'postgresql://myuser:mypassword@localhost:5432/repset';

const prisma = new PrismaClient();

async function createTestData() {
  try {
    console.log('Creating test data for support system...');

    // First, let's check if we have any users
    const users = await prisma.user.findMany({
      include: {
        adminProfile: true,
      },
      take: 5,
    });

    if (users.length === 0) {
      console.log('No users found. Please create some users first.');
      return;
    }

    console.log(`Found ${users.length} users`);

    // Find users with admin profiles
    const admins = users.filter(user => user.adminProfile);
    
    if (admins.length === 0) {
      console.log('No admin users found. Creating admin profiles for existing users...');
      
      // Create admin profiles for the first few users
      for (let i = 0; i < Math.min(3, users.length); i++) {
        const user = users[i];
        await prisma.adminProfile.create({
          data: {
            userId: user.id,
          },
        });
        console.log(`Created admin profile for user: ${user.email}`);
      }
      
      // Refresh the admins list
      const updatedUsers = await prisma.user.findMany({
        include: {
          adminProfile: true,
        },
        take: 5,
      });
      admins.push(...updatedUsers.filter(user => user.adminProfile));
    }

    console.log(`Found ${admins.length} admin users`);

    // Create some test tickets
    const ticketData = [
      {
        subject: "Unable to access gym dashboard",
        description: "Hi, I'm having trouble accessing my gym's dashboard. When I try to log in, I get an error message saying 'Access Denied'. This started happening yesterday and I haven't been able to manage my gym since then. Can you please help?",
        priority: "HIGH",
        category: "Technical",
        tags: ["dashboard", "access", "login"],
        originatingRole: "ADMIN",
        dashboardContext: "admin",
      },
      {
        subject: "Payment processing error",
        description: "I'm experiencing issues with payment processing for member subscriptions. The payments are failing even with valid credit cards. This is affecting our revenue and member experience.",
        priority: "URGENT",
        category: "Billing",
        tags: ["payment", "billing", "subscription"],
        originatingRole: "ADMIN",
        dashboardContext: "admin",
      },
      {
        subject: "Feature request: Dark mode",
        description: "It would be great to have a dark mode option for the dashboard. Many of our staff work late hours and would appreciate a darker interface.",
        priority: "LOW",
        category: "Feature Request",
        tags: ["ui", "dark-mode", "enhancement"],
        originatingRole: "STAFF",
        dashboardContext: "staff",
      },
      {
        subject: "Member data export not working",
        description: "When I try to export member data to CSV, the download fails. I need this data for our monthly reports.",
        priority: "MEDIUM",
        category: "Technical",
        tags: ["export", "data", "csv"],
        originatingRole: "ADMIN",
        dashboardContext: "admin",
      },
      {
        subject: "Class scheduling conflicts",
        description: "The system is allowing double-booking of trainers for classes. We need this fixed to avoid scheduling conflicts.",
        priority: "HIGH",
        category: "Bug",
        tags: ["scheduling", "classes", "conflict"],
        originatingRole: "STAFF",
        dashboardContext: "staff",
      },
    ];

    for (let i = 0; i < ticketData.length; i++) {
      const data = ticketData[i];
      const admin = admins[i % admins.length]; // Cycle through admins
      
      // Generate unique ticket number
      const ticketCount = await prisma.ticket.count();
      const ticketNumber = `TKT-${String(ticketCount + 1).padStart(6, "0")}`;

      const ticket = await prisma.ticket.create({
        data: {
          ticketNumber,
          subject: data.subject,
          description: data.description,
          priority: data.priority,
          category: data.category,
          tags: data.tags,
          originatingRole: data.originatingRole,
          dashboardContext: data.dashboardContext,
          createdByAdminProfileId: admin.adminProfile.id,
          status: "OPEN",
        },
      });

      console.log(`Created ticket: ${ticket.ticketNumber} - ${ticket.subject}`);

      // Add some initial messages
      const messages = [
        {
          content: data.description,
          senderId: admin.id,
        },
      ];

      // Add a support response for some tickets
      if (i % 2 === 0) {
        messages.push({
          content: "Thank you for contacting support. We've received your request and are looking into this issue. We'll get back to you shortly with an update.",
          senderId: admin.id, // For now, using the same user as support
        });
      }

      for (const msgData of messages) {
        await prisma.message.create({
          data: {
            ticketId: ticket.id,
            senderId: msgData.senderId,
            content: msgData.content,
            messageType: "TEXT",
          },
        });
      }

      // Update ticket's last message timestamp
      await prisma.ticket.update({
        where: { id: ticket.id },
        data: {
          lastMessageAt: new Date(),
        },
      });
    }

    console.log('Test data created successfully!');
    console.log('\nYou can now:');
    console.log('1. Visit /superadmin/support to see all tickets');
    console.log('2. Visit /[gymId]/admin/support to see admin tickets');
    console.log('3. Visit /[gymId]/staff/support to see staff tickets');

  } catch (error) {
    console.error('Error creating test data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestData();