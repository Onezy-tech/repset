// app/admin/[id]/members/page.tsx
import MembersList from "@/components/admin/management/members/MembersList";

interface MembersPageProps {
  params: Promise<{
    gymId: string;
  }>;
}

export default async function MembersPage({ params }: MembersPageProps) {
  const { gymId } = await params;
  return (
    <div className="bg-gray-50 min-h-screen">
      <MembersList gymId={gymId} showAll={true} />
    </div>
  );
}
