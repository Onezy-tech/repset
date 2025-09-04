// app/admin/page.tsx   ← server component
import { prisma } from "@/db";
import {
    getAdminProfileFromClerkId,
    getServerAuthSession,
} from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminPage() {
  // At this point, all auth checks are done in layout
  // We just need to handle gym-specific logic
  const session = await getServerAuthSession();
  const user = await getAdminProfileFromClerkId(session!.user.id);

  const gyms = await prisma.gym.findMany({
    where: {
      creatorId: user!.id,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  if (gyms.length > 0) {
    redirect(`/${gyms[0]?.id}/admin/dashboard`);
  } else {
    redirect("/gym/register");
  }
}
