import { Webhook } from "svix";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/db";
import { getEmailNotificationService } from "@/server/services/email/emailNotificationService";

// Configure the route segment to handle raw body
export const runtime = "nodejs";
export const maxDuration = 30;

type ClerkUser = {
  id: string;
  email_addresses: { email_address: string }[];
  first_name?: string;
  last_name?: string;
  image_url?: string;
};

export async function POST(req: NextRequest) {
  // --- 1. Read raw body and headers
  const body = await req.text();
  const headers = req.headers;

  const svixId = headers.get("svix-id");
  const svixTimestamp = headers.get("svix-timestamp");
  const svixSignature = headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    console.error("❌ Missing svix headers");
    return NextResponse.json(
      { error: "Missing svix headers" },
      { status: 400 }
    );
  }

  // --- 2. Verify Svix signature (HMAC)
  let evt: any;
  try {
    // Check if we have a signing secret
    const secret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;
    if (!secret) {
      console.error("❌ Missing CLERK_WEBHOOK_SIGNING_SECRET in environment variables");
      return NextResponse.json(
        { error: "Webhook secret not configured" },
        { status: 500 }
      );
    }
    
    console.log(`Verifying webhook signature with secret: ${secret.substring(0, 5)}...`);
    const wh = new Webhook(secret);
    evt = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    });
    console.log("✅ Webhook signature verified successfully");
  } catch (err: any) {
    console.error("❌ Invalid webhook signature:", err);
    console.error("Error details:", err.message);
    return NextResponse.json({ 
      error: "Invalid signature",
      message: err.message || "Verification failed"
    }, { status: 400 });
  }

  // --- 3. Parse user data
  console.log('Raw webhook payload:', JSON.stringify(evt, null, 2));
  
  const eventType = evt.type as string;
  console.log(`Event type: ${eventType}`);
  
  const user = evt.data as ClerkUser;
  console.log('User data from webhook:', JSON.stringify(user, null, 2));
  
  // Extract needed fields with additional logging
  const clerkId = user.id;
  console.log(`Clerk ID: ${clerkId}`);
  
  const emailObj = user.email_addresses?.[0];
  console.log(`Email object:`, emailObj);
  
  const email = emailObj?.email_address;
  console.log(`Email: ${email}`);
  
  const name = [user.first_name, user.last_name].filter(Boolean).join(" ") || null;
  console.log(`Name: ${name}`);
  
  const imageUrl = user.image_url || null;
  console.log(`Image URL: ${imageUrl}`);

  console.log(`Received Clerk event type: ${eventType}`);
  console.log(`User data summary: ${JSON.stringify({
    clerkId,
    email,
    name,
    imageUrl
  }, null, 2)}`);

  if (!clerkId) {
    console.error('Missing clerkId in webhook payload');
    return NextResponse.json(
      { error: "User id or email missing" },
      { status: 400 }
    );
  }
  
  if (!email) {
    console.warn('No email found in webhook payload. This may cause issues if email is required.');
  }

  // --- 4. Handle each Clerk event
  try {
    if (eventType === "user.created" || eventType === "user.updated") {
      console.log(`Attempting to ${eventType === "user.created" ? "create" : "update"} user in database`);
      try {
        // Log the exact data we're sending to Prisma
        console.log('Prisma upsert data:', JSON.stringify({
          where: { clerkId },
          create: { 
            clerkId, 
            email, 
            name, 
            imageUrl,
            platformRoles: "USER"
          },
          update: { 
            email, 
            name, 
            imageUrl 
          }
        }, null, 2));
        
        // Create or update the user in your database
        const result = await prisma.user.upsert({
          where: { clerkId },
          create: { 
            clerkId, 
            email, 
            name, 
            imageUrl,
            platformRoles: "USER" // Using the default Role enum value
          },
          update: { 
            email, 
            name, 
            imageUrl 
          },
        });
        console.info(`✅ User ${eventType}: ${clerkId}, Database ID: ${result.id}`);
        console.log('Database operation successful:', JSON.stringify(result, null, 2));
      } catch (dbError: any) {
        console.error(`Database operation failed:`, dbError);
        console.error('Error code:', dbError.code);
        console.error('Error message:', dbError.message);
        if (dbError.meta) console.error('Error meta:', dbError.meta);
        throw dbError;
      }
      return NextResponse.json({ ok: true, type: eventType }, { status: 200 });
    }

    if (eventType === "user.deleted") {
      await prisma.user.deleteMany({ where: { clerkId } });
      console.info(`🟠 User deleted: ${clerkId}`);
      return NextResponse.json({ ok: true, type: eventType }, { status: 200 });
    }

    // Unknown/unsupported event type
    console.info(`ℹ️ Unhandled event: ${eventType}`);
    return NextResponse.json({ ok: true, ignored: eventType }, { status: 200 });
  } catch (error: any) {
    // Unique constraint error
    if (error.code === "P2002") {
      console.error(`Duplicate constraint error:`, error);
      return NextResponse.json({ 
        error: "Duplicate user", 
        details: error.meta?.target || "Unknown constraint" 
      }, { status: 409 });
    }
    // Record not found on delete
    if (error.code === "P2025") {
      console.error(`Record not found:`, error);
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    console.error("❌ DB error in Clerk webhook:", error);
    // Log more details about the error
    if (error.message) console.error("Error message:", error.message);
    if (error.stack) console.error("Error stack:", error.stack);
    
    return NextResponse.json({ 
      error: "DB error", 
      message: error.message || "Unknown database error"
    }, { status: 500 });
  }
}
