// app/admin/[id]/overview/page.tsx

import AdminDashboard from "@/components/admin/dashboard/AdminDashboard";

interface Props {
  params: {
    id: string;
  };
}

export default async function AdminOverviewPage({ params }: Props) {
  const { id } = await params;

  return <AdminDashboard id={id} />;
}
