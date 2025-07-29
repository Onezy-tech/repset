// app/admin/[id]/members/page.tsx
import MembersList from "@/components/admin/dashboard/MembersList";

interface MembersPageProps {
  params: {
    id: string;
  };
}

export default function MembersPage({ params }: MembersPageProps) {
  const gymId = params.id;

  return (
    <div className="bg-gray-50 min-h-screen">
      <MembersList gymId={gymId} showAll={true} />
    </div>
  );
}
