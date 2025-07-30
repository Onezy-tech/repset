// app/admin/page.tsx   ← server component
import { prisma } from "@/db";
import { getServerAuthSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminPage() {
  const session = await getServerAuthSession();
  if (!session) redirect("/auth/signin");

  // fetch gyms from DB directly
  const gyms = await prisma.gym.findMany({
    where: { creatorId: session.user.id },
    take: 1,
  });

  if (gyms.length > 0) {
    redirect(`/admin/${gyms[0].id}/dashboard`);
  } else {
    console.log("Admin gyms:", gyms);
    console.log("Admin session:", session);
    redirect("/gym/register");
  }
}
