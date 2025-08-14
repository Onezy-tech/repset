import { Webhook } from "svix";
import { NextRequest } from "next/server";
import { prisma } from "@/db";
import { getEmailNotificationService } from "@/server/services/email/emailNotificationService";
import { 
  withWebhookErrorHandling,
  ValidationError,
  ExternalServiceError,
  DatabaseError,
  NotFoundError
} from "@/lib/errors";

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

export const POST = withWebhookErrorHandling(async (req: NextRequest) => {
  // --- 1. Read raw body and headers
  const body = await req.text();
  const headers = req.headers;

  const svixId = headers.get("svix-id");
  const svixTimestamp = headers.get("svix-timestamp");
  const svixSignature = headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    throw new ValidationError("Missing svix headers", {
      context: { 
        headers: { 
          svixId: !!svixId, 
          svixTimestamp: !!svixTimestamp, 
          svixSignature: !!svixSignature 
        } 
      }
    });
  }

  // --- 2. Verify Svix signature (HMAC)
  const secret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;
  if (!secret) {
    throw new ExternalServiceError(
      "Clerk Webhook",
      "Missing CLERK_WEBHOOK_SIGNING_SECRET in environment variables"
    );
  }

  let evt: any;
  try {
    console.log(`Verifying webhook signature with secret: ${secret.substring(0, 5)}...`);
    const wh = new Webhook(secret);
    evt = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    });
    console.log("✅ Webhook signature verified successfully");
  } catch (err: any) {
    throw new ValidationError("Invalid webhook signature", {
      context: { signatureVerification: false }
    });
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
    throw new ValidationError("Missing clerkId in webhook payload");
  }
  
  if (!email) {
    console.warn('No email found in webhook payload. This may cause issues if email is required.');
  }

  // --- 4. Handle each Clerk event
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
      
      return { 
        success: true, 
        type: eventType, 
        userId: result.id 
      };
    } catch (dbError: any) {
      console.error(`Database operation failed:`, dbError);
      throw new DatabaseError("Failed to upsert user", {
        cause: dbError,
        context: { eventType, clerkId, email }
      });
    }
  }

  if (eventType === "user.deleted") {
    try {
      const deletedUser = await prisma.user.deleteMany({ 
        where: { clerkId } 
      });
      
      if (deletedUser.count === 0) {
        throw new NotFoundError("User", {
          context: { clerkId, eventType }
        });
      }
      
      console.info(`🟠 User deleted: ${clerkId}`);
      return { 
        success: true, 
        type: eventType, 
        deletedCount: deletedUser.count 
      };
    } catch (error) {
      if (error instanceof NotFoundError) {
        throw error;
      }
      throw new DatabaseError("Failed to delete user", {
        cause: error as Error,
        context: { eventType, clerkId }
      });
    }
  }

  // Unknown/unsupported event type
  console.info(`ℹ️ Unhandled event: ${eventType}`);
  return { 
    success: true, 
    ignored: eventType,
    message: "Event type not handled"
  };
});
