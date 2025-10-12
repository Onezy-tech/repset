import { redirect } from "next/navigation";
import { verifySuperAdminAccess } from "@/lib/superAdminAuth";
import FeatureManagementPage from "@/components/superadmin/features/FeatureManagementPage";

// Force dynamic rendering since we use auth() which requires headers
export const dynamic = 'force-dynamic';

export default async function SuperAdminFeaturesPage() {
  // Verify SuperAdmin access first
  const { isAuthorized } = await verifySuperAdminAccess();
  if (!isAuthorized) {
    redirect("/"); // Redirect unauthorized users
  }

  return <FeatureManagementPage />;
}