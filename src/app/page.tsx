import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";

export default function Home() {
  return (
    <main>
      <SignedIn>
        <UserButton />
        <h1>Welcome, you’re signed in!</h1>
      </SignedIn>
      <SignedOut>
        <SignInButton />
        <h1>Please sign in</h1>
      </SignedOut>
    </main>
  );
}
