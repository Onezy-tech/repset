import { initTRPC, TRPCError } from "@trpc/server";
import { ZodError } from "zod";
import superjson from "superjson";
import { prisma } from "@/db";
import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import { auth } from "@clerk/nextjs/server";

export interface Context {
  auth: {
    userId: string | null;
    sessionId: string | null;
  };
  prisma: typeof prisma;
  user: {
    id: string;
    clerkId: string;
  } | null;
}

export const createContext = async (opts: FetchCreateContextFnOptions) => {
  const authData = await auth();

  let user = null;
  if (authData.userId) {
    // Try to find existing user or create one if it doesn't exist
    let dbUser = await prisma.user.findUnique({
      where: { clerkId: authData.userId },
      select: { id: true, clerkId: true },
    });

    if (!dbUser) {
      console.log(`Creating new user for clerkId: ${authData.userId}`);
      try {
        // Get additional user info from Clerk if needed
        const { clerkClient } = await import("@clerk/nextjs/server");
        const clerkUser = await (clerkClient as any).users.getUser(
          authData.userId
        );

        // Auto-create user if they don't exist in database
        dbUser = await prisma.user.create({
          data: {
            clerkId: authData.userId,
            email:
              clerkUser.emailAddresses[0]?.emailAddress ||
              `user-${authData.userId}@placeholder.com`,
            name:
              clerkUser.firstName && clerkUser.lastName
                ? `${clerkUser.firstName} ${clerkUser.lastName}`
                : clerkUser.username || null,
            phone: clerkUser.phoneNumbers[0]?.phoneNumber || null,
            imageUrl: clerkUser.imageUrl || null,
          },
          select: { id: true, clerkId: true },
        });
        console.log(`Successfully created user with id: ${dbUser.id}`);
      } catch (error) {
        console.error("Error creating user in database:", error);
        // If we can't create the user, we'll still continue but user will be null
        // This prevents the entire request from failing
      }
    }

    user = dbUser;
  }

  return {
    auth: {
      userId: authData.userId,
      sessionId: authData.sessionId,
    },
    prisma,
    user,
  };
};

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

const isAuthed = t.middleware(({ next, ctx }) => {
  if (!ctx.auth.userId) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next();
});

export const protectedProcedure = t.procedure.use(isAuthed);
