"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

// Your modals (assumed props: isOpen, onClose, gymId)
import CreatePlanModal from "@/components/admin/dashboard/modals/CreatePlanModal";
import InviteMemberModal from "@/components/admin/dashboard/modals/InviteMemberModal";
import InviteStaffModal from "@/components/admin/dashboard/modals/InviteStaffModal";

interface GymQuickActionsProps {
  gymId: string;
}

// ---- Types ----
type ActionId =
  | "edit-info"
  | "upload-images"
  | "add-plan"
  | "invite-member"
  | "invite-staff"
  | "suspend-gym";

type QuickAction = {
  id: ActionId;
  icon: string;
  label: string;
  color: keyof typeof colorClasses;
  hasModal?: boolean;
};

// Tailwind color helpers
const colorClasses = {
  blue: "text-blue-400 hover:bg-blue-500/20",
  green: "text-green-400 hover:bg-green-500/20",
  purple: "text-purple-400 hover:bg-purple-500/20",
  teal: "text-teal-400 hover:bg-teal-500/20",
  orange: "text-orange-400 hover:bg-orange-500/20",
  red: "text-red-400 hover:bg-red-500/20",
} as const;

// Map action → Modal component
const MODAL_COMPONENTS: Partial<
  Record<
    ActionId,
    React.ComponentType<{ isOpen: boolean; onClose: () => void; gymId: string }>
  >
> = {
  "add-plan": CreatePlanModal,
  "invite-member": InviteMemberModal,
  "invite-staff": InviteStaffModal,
};

export default function GymQuickActions({ gymId }: GymQuickActionsProps) {
  const [showActions, setShowActions] = useState(false);
  const [activeModal, setActiveModal] = useState<ActionId | null>(null);

  const quickActions: QuickAction[] = [
    {
      id: "edit-info",
      icon: "ri-edit-line",
      label: "Edit Info",
      color: "blue",
    },
    {
      id: "upload-images",
      icon: "ri-image-add-line",
      label: "Upload Images",
      color: "green",
    },
    {
      id: "add-plan",
      icon: "ri-vip-crown-line",
      label: "Add Plan",
      color: "purple",
      hasModal: true,
    },
    {
      id: "invite-member",
      icon: "ri-user-add-line",
      label: "Invite Member",
      color: "teal",
      hasModal: true,
    },
    {
      id: "invite-staff",
      icon: "ri-user-star-line",
      label: "Invite Staff",
      color: "orange",
      hasModal: true,
    },
    {
      id: "suspend-gym",
      icon: "ri-pause-circle-line",
      label: "Suspend Gym",
      color: "red",
    },
  ];

  const handleActionClick = (action: QuickAction) => {
    // Close the dropdown
    setShowActions(false);

    // If action has a modal, open it
    if (action.hasModal && MODAL_COMPONENTS[action.id]) {
      setActiveModal(action.id);
      return;
    }

    // Otherwise, run non-modal logic here
    switch (action.id) {
      case "edit-info":
        // navigate to edit section or open your own edit drawer
        console.log("Edit info for gym:", gymId);
        break;
      case "upload-images":
        console.log("Upload images for gym:", gymId);
        break;
      case "suspend-gym":
        // confirm then suspend
        console.log("Suspend gym:", gymId);
        break;
      default:
        break;
    }
  };

  const closeModal = () => setActiveModal(null);

  return (
    <>
      {/* Kebab button */}
      <div className="relative">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowActions((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={showActions}
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-800/50 text-gray-400 transition-all duration-200 hover:bg-gray-800 hover:text-white"
        >
          <i className="ri-more-2-line text-xl" />
        </motion.button>

        {/* Dropdown */}
        <AnimatePresence>
          {showActions && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-40"
                onClick={() => setShowActions(false)}
              />
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-gray-800/50 bg-gray-900/95 shadow-xl backdrop-blur-xl"
                role="menu"
              >
                <div className="p-2">
                  <div className="mb-2 px-3 text-xs font-bold uppercase tracking-wider text-gray-500">
                    Quick Actions
                  </div>
                  {quickActions.map((action) => {
                    const color =
                      colorClasses[action.color] || colorClasses.blue;
                    return (
                      <motion.button
                        key={action.id}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleActionClick(action)}
                        role="menuitem"
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-all duration-200 ${color}`}
                      >
                        <i className={action.icon} />
                        <span className="text-sm font-medium">
                          {action.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Modals (mounted outside the dropdown for safety) */}
      {Object.entries(MODAL_COMPONENTS).map(([id, Comp]) =>
        Comp ? (
          <Comp
            key={id}
            isOpen={activeModal === (id as ActionId)}
            onClose={closeModal}
            gymId={gymId}
          />
        ) : null
      )}
    </>
  );
}
