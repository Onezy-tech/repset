import { prisma } from "@/db";
import {
    DatabaseError,
    ExternalServiceError,
    ValidationError,
    withWebhookErrorHandling
} from "@/lib/errors";
import { NextRequest } from "next/server";
import { Webhook } from "svix";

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
      // First check if user exists by clerkId
      let existingUserByClerkId = await prisma.user.findUnique({
        where: { clerkId }
      });
      console.log(`User found by clerkId (${clerkId}):`, existingUserByClerkId ? `Yes (ID: ${existingUserByClerkId.id})` : 'No');

      // If user exists by clerkId, update their information
      if (existingUserByClerkId) {
        console.log(`Updating existing user with clerkId: ${clerkId}`);
        const result = await prisma.user.update({
          where: { clerkId },
          data: { 
            email: email || existingUserByClerkId.email, // Update email if provided
            name: name || existingUserByClerkId.name, // Update name if provided
            imageUrl: imageUrl || existingUserByClerkId.imageUrl // Update image if provided
          }
        });
        
        console.info(`✅ Updated existing user: ${clerkId}, Database ID: ${result.id}`);
        return { 
          success: true, 
          type: `${eventType}_updated_existing`, 
          userId: result.id,
          message: "Updated existing user with Clerk data"
        };
      }

      // If not found by clerkId but we have an email, check if user exists by email (from invitation)
      let existingUserByEmail = null;
      if (email) {
        existingUserByEmail = await prisma.user.findUnique({
          where: { email }
        });
        console.log(`User found by email (${email}):`, existingUserByEmail ? `Yes (ID: ${existingUserByEmail.id}, clerkId: ${existingUserByEmail.clerkId || 'null'})` : 'No');
      }

      if (existingUserByEmail && !existingUserByEmail.clerkId) {
        // User exists from invitation but doesn't have clerkId - link the accounts
        console.log(`Found pre-created user by email, linking with clerkId: ${existingUserByEmail.id}`);
        const result = await prisma.user.update({
          where: { id: existingUserByEmail.id },
          data: { 
            clerkId,
            name: name || existingUserByEmail.name, // Keep existing name if new name is null
            imageUrl: imageUrl || existingUserByEmail.imageUrl,
            platformRoles: existingUserByEmail.platformRoles || "USER" // Keep existing role or default to USER
          }
        });
        
        console.info(`✅ Linked Clerk account to existing invitation user: ${clerkId}, Database ID: ${result.id}`);
        return { 
          success: true, 
          type: `${eventType}_linked_invitation`, 
          userId: result.id,
          message: "Linked Clerk account to existing invitation user"
        };
      }

      if (existingUserByEmail && existingUserByEmail.clerkId) {
        // Check if the existing clerkId is a temporary one (starts with "temp_")
        if (existingUserByEmail.clerkId.startsWith('temp_')) {
          // This is a temporary clerkId from invitation - update it with the real one
          console.log(`Found user with temporary clerkId, updating to real clerkId: ${existingUserByEmail.clerkId} -> ${clerkId}`);
          const result = await prisma.user.update({
            where: { id: existingUserByEmail.id },
            data: { 
              clerkId,
              name: name || existingUserByEmail.name, // Keep existing name if new name is null
              imageUrl: imageUrl || existingUserByEmail.imageUrl,
              platformRoles: existingUserByEmail.platformRoles || "USER" // Keep existing role or default to USER
            }
          });
          
          console.info(`✅ Updated temporary clerkId to real clerkId: ${clerkId}, Database ID: ${result.id}`);
          return { 
            success: true, 
            type: `${eventType}_updated_temp_clerk_id`, 
            userId: result.id,
            message: "Updated temporary clerkId to real Clerk account"
          };
        } else {
          // User exists by email but has a different real clerkId - this is a conflict
          console.warn(`Email conflict: User with email ${email} already exists with different clerkId: ${existingUserByEmail.clerkId}`);
          throw new ValidationError("Email already associated with different Clerk account", {
            context: { 
              existingClerkId: existingUserByEmail.clerkId, 
              newClerkId: clerkId, 
              email 
            }
          });
        }
      }

      // No existing user found - create new user
      if (!email) {
        throw new ValidationError("Cannot create user without email address", {
          context: { clerkId, eventType }
        });
      }
      
      console.log('Creating new user with Clerk data');
      console.log('Prisma create data:', JSON.stringify({
        clerkId, 
        email, 
        name, 
        imageUrl,
        platformRoles: "USER"
      }, null, 2));
      
      const result = await prisma.user.create({
        data: { 
          clerkId, 
          email, 
          name, 
          imageUrl,
          platformRoles: "USER"
        }
      });
      
      console.info(`✅ Created new user: ${clerkId}, Database ID: ${result.id}`);
      console.log('Database operation successful:', JSON.stringify(result, null, 2));
      
      return { 
        success: true, 
        type: `${eventType}_created_new`, 
        userId: result.id,
        message: "Created new user from Clerk data"
      };
    } catch (dbError: any) {
      console.error(`Database operation failed:`, dbError);
      console.error('Error details:', {
        code: dbError.code,
        meta: dbError.meta,
        message: dbError.message
      });
      
      throw new DatabaseError("Failed to process user data", {
        cause: dbError,
        context: { eventType, clerkId, email, errorCode: dbError.code }
      });
    }
  }

  if (eventType === "user.deleted") {
    try {
      const deletedUser = await prisma.user.deleteMany({ 
        where: { clerkId } 
      });
      
      if (deletedUser.count === 0) {
        console.info(`ℹ️ User deletion requested but user not found in database: ${clerkId} (this is normal for users who never completed registration)`);
        return { 
          success: true, 
          type: eventType, 
          deletedCount: 0,
          message: "User not found in database (already deleted or never registered)"
        };
      }
      
      console.info(`🟠 User deleted: ${clerkId}`);
      return { 
        success: true, 
        type: eventType, 
        deletedCount: deletedUser.count 
      };
    } catch (error) {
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
