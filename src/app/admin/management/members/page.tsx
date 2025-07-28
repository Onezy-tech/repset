// app/admin/members/page.tsx
import MembersList from "@/components/admin/dashboard/MembersList";

export default function MembersPage() {
  return (
    <div className="bg-gray-50 min-h-screen">
      <MembersList showAll={true} />
    </div>
  );
}
