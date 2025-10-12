import FeatureDisabledFallback from "@/components/superadmin/drag-drop-features/FeatureDisabledFallback";
import { FEATURE_FLAGS } from "@/lib/constants";
import { verifySuperAdminAccess } from "@/lib/superAdminAuth";
import { redirect } from "next/navigation";
import { DragDropFeatureManagementPage } from "../../../components/superadmin/drag-drop-features";

// Force dynamic rendering since we use auth() which requires headers
export const dynamic = 'force-dynamic';

export default async function SuperAdminDragDropFeatureManagementPage() {
    // Verify SuperAdmin access first
    const { isAuthorized } = await verifySuperAdminAccess();
    if (!isAuthorized) {
        redirect("/"); // Redirect unauthorized users
    }

    // Check if the feature is enabled
    if (!FEATURE_FLAGS.enableDragDropFeatureManagement) {
        return <FeatureDisabledFallback />;
    }

    return (
        <div>

            {/* Main component - commented out for debugging */}
            <DragDropFeatureManagementPage
                enableRealTime={true}
                initialView="grid"
            />
        </div>
    );
}