import { appRouter } from "@/server/api/root";
import { createContext } from "@/server/trpc";
import { headers } from "next/headers";

/**
 * Server-side helper for calling tRPC procedures in Server Components
 */
export async function serverTrpc() {
  // Create a reusable caller
  const caller = appRouter.createCaller({
    auth: {
      userId: null, // Will be populated by the context function
    },
    prisma: {},
    user: null,
  } as any);

  return { caller };
}
