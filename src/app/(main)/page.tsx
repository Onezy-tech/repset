import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { getUserByClerkId } from "@/lib/auth";
import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import MainPage from "@/components/main/MainPage";

export default async function Home() {
  // Get the current user's Clerk ID
  const { userId } = await auth();

  // Get the user from our database if they're signed in
  const dbUser = userId ? await getUserByClerkId(userId) : null;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center">
      <MainPage />
    </main>
  );
}
