// app/admin/[id]/members/page.tsx
import MembersList from "@/components/admin/management/members/MembersList";

interface MembersPageProps {
  params: {
    id: string;
  };
}

export default async function MembersPage({ params }: MembersPageProps) {
  const { id: gymId } = await params;
  return (
    <div className="bg-gray-50 min-h-screen">
      <MembersList gymId={gymId} showAll={true} />
    </div>
  );
}
