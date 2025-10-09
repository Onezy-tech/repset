"use client";

import { useState } from "react";
import CreatePlanModal from "./plans/CreatePlanModal";
import PlansHeader from "./plans/PlansHeader";
import PlansOverview from "./plans/PlansOverview";
import PlansStats from "./plans/PlansStats";
import PlansTable from "./plans/PlansTable";

export default function SuperAdminPlansPage() {
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [globalRefreshKey, setGlobalRefreshKey] = useState(0);
    
    const handleGlobalRefresh = () => {
        setGlobalRefreshKey(prev => prev + 1);
    };
    
    return (
        <div className="min-h-screen bg-gray-950 text-white">
            <div className="p-6 space-y-6">
                <PlansHeader 
                    setShowCreateModal={setShowCreateModal} 
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                />
                <PlansStats key={`stats-${globalRefreshKey}`} />
                <PlansOverview key={`overview-${globalRefreshKey}`} />
                <PlansTable 
                    key={`table-${globalRefreshKey}`}
                    searchQuery={searchQuery}
                    onDataChange={handleGlobalRefresh}
                />
            </div>

            <CreatePlanModal
                isOpen={showCreateModal}
                onClose={() => {
                    setShowCreateModal(false);
                    handleGlobalRefresh(); // Refresh data after creating a plan
                }}
            />
        </div>
    );
}
