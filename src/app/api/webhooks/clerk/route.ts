import { prisma } from "@/db";
import {
  ExternalServiceError,
  ValidationError,
  withWebhookErrorHandling
} from "@/lib/errors";
import { NextRequest, NextResponse } from "next/server";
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
    const wh = new Webhook(secret);
    evt = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    });
  } catch (err: any) {
    throw new ValidationError("Invalid webhook signature", {
      context: { signatureVerification: false }
    });
  }

  // --- 3. Parse user data
  const eventType = evt.type as string;
  const user = evt.data as ClerkUser;

  // Extract needed fields
  const clerkId = user.id;
  const emailObj = user.email_addresses?.[0];
  const email = emailObj?.email_address;
  const name = user.first_name && user.last_name
    ? `${user.first_name} ${user.last_name}`
    : user.first_name || user.last_name || null;
  const imageUrl = user.image_url || null;

  if (!clerkId) {
    throw new ValidationError("Missing clerkId in webhook payload");
  }

  // --- 4. Handle each Clerk event
  if (eventType === "user.created" || eventType === "user.updated") {
    try {
      // First check if user exists by clerkId
      const existingUserByClerkId = await prisma.user.findUnique({
        where: { clerkId }
      });

      // If user exists by clerkId, update their information
      if (existingUserByClerkId) {
        const result = await prisma.user.update({
          where: { clerkId },
          data: {
            email: email || existingUserByClerkId.email, // Update email if provided
            name: name || existingUserByClerkId.name, // Update name if provided
            imageUrl: imageUrl || existingUserByClerkId.imageUrl // Update image if provided
          }
        });

        return {
          success: true,
          type: `${eventType}_updated_existing`,
          userId: result.id,
          message: "Updated existing user with Clerk data"
        };
      }

      // If not found by clerkId but we have an email, check if user exists by email (from invitation)
      const existingUserByEmail = email ? await prisma.user.findUnique({
        where: { email }
      }) : null;

      if (existingUserByEmail && !existingUserByEmail.clerkId) {
        // User exists from invitation but doesn't have clerkId - link the accounts
        const result = await prisma.user.update({
          where: { id: existingUserByEmail.id },
          data: {
            clerkId,
            name: name || existingUserByEmail.name, // Keep existing name if new name is null
            imageUrl: imageUrl || existingUserByEmail.imageUrl,
            platformRoles: existingUserByEmail.platformRoles || "USER" // Keep existing role or default to USER
          }
        });
        return NextResponse.json({
          success: true,
          type: `${eventType}_linked_invitation`,
          userId: result.id,
          message: "Linked Clerk account to existing invitation user"
        });
      }

      if (existingUserByEmail && existingUserByEmail.clerkId) {
        // Check if the existing clerkId is a temporary one (starts with "temp_")
        if (existingUserByEmail.clerkId.startsWith('temp_')) {
          // This is a temporary clerkId from invitation - update it with the real one
          const result = await prisma.user.update({
            where: { id: existingUserByEmail.id },
            data: {
              clerkId,
              name: name || existingUserByEmail.name, // Keep existing name if new name is null
              imageUrl: imageUrl || existingUserByEmail.imageUrl,
              platformRoles: existingUserByEmail.platformRoles || "USER" // Keep existing role or default to USER
            }
          });
          return NextResponse.json({
            success: true,
            type: `${eventType}_updated_temp_clerk_id`,
            userId: result.id,
            message: "Updated temporary clerkId to real Clerk account"
          });
        } else {
          // User exists by email but has a different real clerkId - this is a conflict
          return NextResponse.json({
            success: false,
            error: "Email already associated with different Clerk account",
            context: {
              existingClerkId: existingUserByEmail.clerkId,
              newClerkId: clerkId,
              email
            }
          }, { status: 409 });
        }
      }

      // No existing user found - create new user
      if (!email) {
        return NextResponse.json({
          success: false,
          error: "Cannot create user without email address",
          context: { clerkId, eventType }
        }, { status: 400 });
      }

      const result = await prisma.user.create({
        data: {
          clerkId,
          email,
          name,
          imageUrl,
          platformRoles: "USER"
        }
      });
      return NextResponse.json({
        success: true,
        type: `${eventType}_created_new`,
        userId: result.id,
        message: "Created new user from Clerk data"
      });
    } catch (dbError: any) {
      return NextResponse.json({
        success: false,
        error: "Failed to process user data",
        details: dbError?.message || dbError
      }, { status: 500 });
    }
  }
  if (eventType === "user.deleted") {
    try {
      const deletedUser = await prisma.user.deleteMany({
        where: { clerkId }
      });

      if (deletedUser.count === 0) {
        return NextResponse.json({
          success: true,
          type: eventType,
          deletedCount: 0,
          message: "User not found in database (already deleted or never registered)"
        });
      }

      return NextResponse.json({
        success: true,
        type: eventType,
        deletedCount: deletedUser.count
      });
    } catch (error: any) {
      return NextResponse.json({
        success: false,
        error: "Failed to delete user",
        details: error?.message || error
      }, { status: 500 });
    }
  }

  // Unknown/unsupported event type
  return NextResponse.json({
    success: true,
    ignored: eventType,
    message: "Event type not handled"
  });
});
