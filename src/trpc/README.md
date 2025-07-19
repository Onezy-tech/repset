# tRPC Implementation

This project implements tRPC for type-safe APIs between the client and server. Below is an overview of how tRPC is structured and how to use it.

## Directory Structure

```
src/
├── server/
│   ├── trpc.ts               # tRPC initialization and middleware
│   ├── server-utils.ts       # Server-side tRPC utilities
│   └── api/
│       ├── root.ts           # Main router that combines all sub-routers
│       └── routers/
│           ├── user.ts       # User-related endpoints
│           └── gym.ts        # Gym-related endpoints
├── trpc/
│   ├── provider.tsx          # tRPC provider for client components
│   ├── client.ts             # Client-side tRPC utilities
│   ├── types.ts              # Type helpers for tRPC
│   └── index.ts              # Barrel exports for easier imports
└── app/
    └── api/
        └── trpc/
            └── [trpc]/
                └── route.ts  # API route handler for tRPC
```

## Using tRPC in Client Components

```tsx
"use client";

import { api } from "@/trpc/provider";

// In a React component
function MyComponent() {
  // Query data
  const { data, isLoading } = api.user.me.useQuery();
  
  // Mutation
  const updateUser = api.user.updateProfile.useMutation({
    onSuccess: () => {
      // Handle success
    },
  });
  
  // Calling a mutation
  const handleSubmit = () => {
    updateUser.mutate({ name: "New Name" });
  };
  
  // Invalidating queries
  const utils = api.useContext();
  const invalidateQueries = () => {
    utils.user.me.invalidate();
  };
  
  return (
    // Your component JSX
  );
}
```

## Creating New Procedures

1. Create a new router file in `src/server/api/routers/` or add to an existing one
2. Define your procedures using `publicProcedure` or `protectedProcedure`
3. Add input validation with Zod
4. Add the router to `src/server/api/root.ts`

Example:

```tsx
// src/server/api/routers/example.ts
import { z } from "zod";
import { router, publicProcedure, protectedProcedure } from "../../trpc";

export const exampleRouter = router({
  hello: publicProcedure
    .input(z.object({ text: z.string() }))
    .query(({ input }) => {
      return { greeting: `Hello ${input.text}` };
    }),
    
  protectedExample: protectedProcedure
    .query(({ ctx }) => {
      // Access authenticated user with ctx.user
      return { secret: "This is protected data" };
    }),
});

// Then in src/server/api/root.ts
export const appRouter = router({
  // ... other routers
  example: exampleRouter,
});
```

## Best Practices

1. Always use Zod for input validation
2. Use `publicProcedure` for public endpoints and `protectedProcedure` for authenticated endpoints
3. Keep routers organized by domain/feature
4. Use the context for database access and authentication
5. Create custom middleware for specific authorization needs

## Error Handling

tRPC provides a standardized way to handle errors:

```tsx
import { TRPCError } from "@trpc/server";

// In your procedure
if (!user) {
  throw new TRPCError({
    code: "NOT_FOUND",
    message: "User not found",
  });
}
```

Available error codes: `PARSE_ERROR`, `BAD_REQUEST`, `INTERNAL_SERVER_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `METHOD_NOT_SUPPORTED`, `TIMEOUT`, `CONFLICT`, `PRECONDITION_FAILED`, `PAYLOAD_TOO_LARGE`, `UNPROCESSABLE_CONTENT`, `TOO_MANY_REQUESTS`, `CLIENT_CLOSED_REQUEST`
