import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { getUserByClerkId } from "@/lib/auth";
import { auth } from "@clerk/nextjs/server";
import Link from "next/link";

export default async function Home() {
  // Get the current user's Clerk ID
  const { userId } = await auth();

  // Get the user from our database if they're signed in
  const dbUser = userId ? await getUserByClerkId(userId) : null;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <SignedIn>
        <div className="flex flex-col items-center gap-4">
          <UserButton />
          <Link href="/register">Register</Link>
          <h1 className="text-2xl font-bold">Welcome, you're signed in!</h1>

          {dbUser ? (
            <div className="mt-4 p-4 bg-green-100 text-green-800 rounded-md">
              <p>Your user account is synchronized with the database.</p>
              <p className="text-sm">Database ID: {dbUser.id}</p>
            </div>
          ) : (
            <div className="mt-4 p-4 bg-yellow-100 text-yellow-800 rounded-md">
              <p>Your user account is not yet in the database.</p>
              <p className="text-sm">
                This may be because the webhook hasn't processed your signup
                yet.
              </p>
            </div>
          )}
        </div>
      </SignedIn>
      <SignedOut>
        <div className="flex flex-col items-center gap-4">
          <SignInButton />
          <h1 className="text-2xl font-bold">Please sign in</h1>
          <p>Create an account to get started.</p>
        </div>
      </SignedOut>
    </main>
  );
}
