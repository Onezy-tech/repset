"use client";

import { useState } from "react";
import CreatePlanModal from "./plans/CreatePlanModal";
import PlansHeader from "./plans/PlansHeader";
import PlansOverview from "./plans/PlansOverview";
import PlansStats from "./plans/PlansStats";
import PlansTable from "./plans/PlansTable";

export default function SuperAdminPlansPage() {
    const [showCreateModal, setShowCreateModal] = useState(false);
    return (
        <div className="min-h-screen bg-gray-950 text-white">
            <div className="p-6 space-y-6">
                <PlansHeader setShowCreateModal={setShowCreateModal} />
                <PlansStats />
                <PlansOverview />
                <PlansTable />
            </div>

            <CreatePlanModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
            />
        </div>
    );
}