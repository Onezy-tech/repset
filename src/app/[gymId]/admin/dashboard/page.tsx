// app/admin/[id]/overview/page.tsx

import AdminDashboard from "@/components/admin/dashboard/AdminDashboard";

interface Props {
  params: {
    gymId: string;
  };
}

export default async function AdminOverviewPage({ params }: Props) {
  const { gymId } = await params;

  return <AdminDashboard id={gymId} />;
}
