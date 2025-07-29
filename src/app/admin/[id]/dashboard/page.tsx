// app/admin/[id]/overview/page.tsx

import AdminDashboard from "@/components/admin/dashboard/AdminDashboard";

interface Props {
  params: {
    id: string;
  };
}

export default function AdminOverviewPage({ params }: Props) {
  // params.id comes straight from the [id] folder name
  return <AdminDashboard id={params.id} />;
}
