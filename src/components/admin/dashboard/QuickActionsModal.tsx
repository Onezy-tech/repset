"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import BiometricEnrollmentModal from "./modals/BiometricEnrollmentModal";
import CreatePlanModal from "./modals/CreatePlanModal";
import InviteMemberModal from "./modals/InviteMemberModal";
import InviteStaffModal from "./modals/InviteStaffModal";
import WhatsAppMessageModal from "./modals/WhatsAppMessageModal";

interface QuickActionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  gymId: string;
}

export default function QuickActionsModal({
  isOpen,
  onClose,
  gymId,
}: QuickActionsModalProps) {
  const [showInviteMember, setShowInviteMember] = useState(false);
  const [showInviteStaff, setShowInviteStaff] = useState(false);
  const [showCreatePlan, setShowCreatePlan] = useState(false);
  const [showWhatsAppMessage, setShowWhatsAppMessage] = useState(false);
  const [showBiometricEnrollment, setShowBiometricEnrollment] = useState(false);
  const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);

  // Handle keyboard navigation and body scroll
  useEffect(() => {
    if (isOpen) {
      // Prevent body scroll when modal is open
      document.body.style.overflow = "hidden";
    } else {
      // Restore body scroll when modal is closed
      document.body.style.overflow = "unset";
    }

    // Cleanup function to restore scroll on unmount
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isOpen) return;

      if (event.key === "Escape") {
        if (showKeyboardShortcuts) {
          setShowKeyboardShortcuts(false);
        } else {
          onClose();
        }
      } else if (event.key === "?" && !showKeyboardShortcuts) {
        event.preventDefault();
        setShowKeyboardShortcuts(true);
      } else if (
        event.key >= "1" &&
        event.key <= "9" &&
        !showKeyboardShortcuts
      ) {
        const actionIndex = parseInt(event.key) - 1;
        const action = quickActions[actionIndex];
        if (action && actionIndex < quickActions.length) {
          handleActionClick(action.id);
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, showKeyboardShortcuts]);

  const quickActions = [
    {
      id: "invite-member",
      icon: "ri-user-add-line",
      title: "Invite Member",
      description: "Send invitation with pre-filled plan details",
      color: "blue",
      category: "Members",
    },
    {
      id: "invite-staff",
      icon: "ri-user-star-line",
      title: "Invite Staff",
      description: "Send staff invitation with role and salary",
      color: "green",
      category: "Staff",
    },
    {
      id: "create-plan",
      icon: "ri-vip-crown-line",
      title: "Create Plan",
      description: "Quick form for new gym membership plan",
      color: "purple",
      category: "Business",
    },
    {
      id: "biometric-enrollment",
      icon: "ri-fingerprint-line",
      title: "Fingerprint Enrollment",
      description: "Enroll members and staff for biometric access",
      color: "indigo",
      category: "Access Control",
    },
    {
      id: "whatsapp-message",
      icon: "ri-whatsapp-line",
      title: "WhatsApp Message",
      description: "Send single or bulk WhatsApp messages to members",
      color: "green",
      category: "Communication",
    },
    {
      id: "send-notification",
      icon: "ri-notification-3-line",
      title: "Send Notification",
      description: "Compose message for email/SMS/push",
      color: "red",
      category: "Communication",
    },
  ];

  const getColorClasses = (color: string) => {
    const colors = {
      blue: "bg-blue-500/10 text-blue-400 border-blue-500/20 hover:bg-blue-500/20",
      green:
        "bg-green-500/10 text-green-400 border-green-500/20 hover:bg-green-500/20",
      purple:
        "bg-purple-500/10 text-purple-400 border-purple-500/20 hover:bg-purple-500/20",
      orange:
        "bg-orange-500/10 text-orange-400 border-orange-500/20 hover:bg-orange-500/20",
      teal: "bg-teal-500/10 text-teal-400 border-teal-500/20 hover:bg-teal-500/20",
      red: "bg-red-500/10 text-red-400 border-red-500/20 hover:bg-red-500/20",
      indigo:
        "bg-indigo-500/10 text-indigo-400 border-indigo-500/20 hover:bg-indigo-500/20",
      pink: "bg-pink-500/10 text-pink-400 border-pink-500/20 hover:bg-pink-500/20",
      yellow:
        "bg-yellow-500/10 text-yellow-400 border-yellow-500/20 hover:bg-yellow-500/20",
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  const categories = Array.from(
    new Set(quickActions.map((action) => action.category))
  );

  const handleActionClick = (actionId: string) => {
    if (actionId === "invite-member") {
      setShowInviteMember(true);
      onClose(); // Close quick actions modal
    } else if (actionId === "invite-staff") {
      setShowInviteStaff(true);
      onClose(); // Close quick actions modal
    } else if (actionId === "create-plan") {
      setShowCreatePlan(true);
      onClose(); // Close quick actions modal
    } else if (actionId === "biometric-enrollment") {
      setShowBiometricEnrollment(true);
      onClose(); // Close quick actions modal
    } else if (actionId === "whatsapp-message") {
      setShowWhatsAppMessage(true);
      onClose(); // Close quick actions modal
    } else {
      // Handle other actions
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop and Modal Container */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-[9998] flex items-center justify-center p-4"
              onClick={onClose}
            >
              {/* Modal */}
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-xl max-h-[90vh] bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
                role="dialog"
                aria-modal="true"
                aria-labelledby="quick-actions-title"
                aria-describedby="quick-actions-description"
              >
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-800/50">
                  <div>
                    <h2
                      id="quick-actions-title"
                      className="text-xl sm:text-2xl font-bold text-white mb-1"
                    >
                      Quick Actions
                    </h2>
                    <p
                      id="quick-actions-description"
                      className="text-gray-400 text-xs sm:text-sm"
                    >
                      Choose an action to perform quickly
                    </p>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.05, rotate: 90 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onClose}
                    className="w-10 h-10 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
                  >
                    <i className="ri-close-line text-xl"></i>
                  </motion.button>
                </div>

                {/* Content */}
                <div className="flex-1 p-4 sm:p-6 overflow-y-auto scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
                  <div className="space-y-6 sm:space-y-8">
                    {categories.map((category, categoryIndex) => (
                      <motion.div
                        key={category}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: categoryIndex * 0.1 }}
                      >
                        <h3 className="text-base sm:text-lg font-bold text-white mb-3 sm:mb-4 flex items-center gap-2">
                          <div className="w-1 h-4 sm:h-6 bg-red-500 rounded-full"></div>
                          {category}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-1 lg:grid-cols-3 xl:grid-cols-1 gap-3 sm:gap-4">
                          {quickActions
                            .filter((action) => action.category === category)
                            .map((action, actionIndex) => (
                              <motion.button
                                key={action.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                  delay:
                                    categoryIndex * 0.1 + actionIndex * 0.05,
                                }}
                                whileHover={{ scale: 1.02, y: -2 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleActionClick(action.id)}
                                className={`group p-3 sm:p-4 rounded-lg sm:rounded-xl border transition-all duration-200 text-left relative ${getColorClasses(
                                  action.color
                                )}`}
                              >
                                {/* Keyboard shortcut indicator */}
                                <div className="absolute top-2 right-2 w-6 h-6 bg-gray-800/80 rounded flex items-center justify-center">
                                  <span className="text-xs text-gray-400 font-mono">
                                    {actionIndex + 1}
                                  </span>
                                </div>

                                <div className="flex items-start gap-2 sm:gap-3">
                                  <div
                                    className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center border ${getColorClasses(
                                      action.color
                                    )} group-hover:scale-110 transition-transform duration-200 flex-shrink-0`}
                                  >
                                    <i
                                      className={`${action.icon} text-lg sm:text-xl`}
                                    ></i>
                                  </div>
                                  <div className="flex-1 min-w-0 pr-6">
                                    <h4 className="font-bold text-white mb-1 group-hover:text-red-400 transition-colors duration-200 text-sm sm:text-base">
                                      {action.title}
                                    </h4>
                                    <p className="text-gray-400 text-xs sm:text-sm line-clamp-2">
                                      {action.description}
                                    </p>
                                  </div>
                                </div>
                                <div className="mt-2 sm:mt-3 flex items-center justify-between">
                                  <span className="text-xs px-2 py-1 bg-gray-800/50 text-gray-400 rounded-full">
                                    {action.category}
                                  </span>
                                  <i className="ri-arrow-right-line text-gray-500 group-hover:text-red-400 group-hover:translate-x-1 transition-all duration-200"></i>
                                </div>
                              </motion.button>
                            ))}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Footer */}
                <div className="flex flex-col sm:flex-row items-center justify-between p-4 sm:p-6 border-t border-gray-800/50 bg-gray-900/50 gap-3 sm:gap-0">
                  <div className="text-xs sm:text-sm text-gray-400 text-center sm:text-left">
                    Need help?{" "}
                    <button className="text-red-400 hover:text-red-300 transition-colors duration-200">
                      Contact Support
                    </button>
                  </div>
                  <div className="flex gap-2 sm:gap-3 w-full sm:w-auto">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={onClose}
                      className="flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-all duration-200 text-sm whitespace-nowrap"
                    >
                      Cancel
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowKeyboardShortcuts(true)}
                      className="flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 text-sm whitespace-nowrap"
                    >
                      <i className="ri-keyboard-line mr-1 sm:mr-2"></i>
                      <span className="hidden sm:inline">
                        Keyboard Shortcuts
                      </span>
                      <span className="sm:hidden">Shortcuts</span>
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Invite Member Modal */}
      <InviteMemberModal
        isOpen={showInviteMember}
        onClose={() => setShowInviteMember(false)}
      />

      {/* Invite Staff Modal */}
      <InviteStaffModal
        isOpen={showInviteStaff}
        onClose={() => setShowInviteStaff(false)}
      />

      {/* Create Plan Modal */}
      <CreatePlanModal
        isOpen={showCreatePlan}
        onClose={() => setShowCreatePlan(false)}
      />

      {/* Biometric Enrollment Modal */}
      <BiometricEnrollmentModal
        isOpen={showBiometricEnrollment}
        onClose={() => setShowBiometricEnrollment(false)}
        gymId={gymId}
      />

      {/* WhatsApp Message Modal */}
      <WhatsAppMessageModal
        isOpen={showWhatsAppMessage}
        onClose={() => setShowWhatsAppMessage(false)}
        gymId={gymId}
      />

      {/* Keyboard Shortcuts Modal */}
      <AnimatePresence>
        {showKeyboardShortcuts && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-[10000] flex items-center justify-center p-4"
            onClick={() => setShowKeyboardShortcuts(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl border border-gray-800/50 rounded-xl shadow-2xl overflow-hidden"
              role="dialog"
              aria-modal="true"
              aria-labelledby="shortcuts-title"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-800/50">
                <div>
                  <h3
                    id="shortcuts-title"
                    className="text-xl font-bold text-white mb-1"
                  >
                    Keyboard Shortcuts
                  </h3>
                  <p className="text-gray-400 text-sm">
                    Speed up your workflow with these shortcuts
                  </p>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05, rotate: 90 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowKeyboardShortcuts(false)}
                  className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-all duration-200"
                >
                  <i className="ri-close-line text-lg"></i>
                </motion.button>
              </div>

              {/* Content */}
              <div className="p-6 max-h-[60vh] overflow-y-auto scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
                <div className="space-y-6">
                  {/* General Shortcuts */}
                  <div>
                    <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
                      <i className="ri-global-line text-blue-400"></i>
                      General
                    </h4>
                    <div className="space-y-2">
                      {[
                        {
                          key: "Esc",
                          description: "Close modal or cancel action",
                        },
                        { key: "?", description: "Show keyboard shortcuts" },
                        { key: "Ctrl + K", description: "Open quick actions" },
                      ].map((shortcut, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg"
                        >
                          <span className="text-gray-300 text-sm">
                            {shortcut.description}
                          </span>
                          <kbd className="px-2 py-1 bg-gray-700 text-gray-300 rounded text-xs font-mono border border-gray-600">
                            {shortcut.key}
                          </kbd>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Modal Navigation */}
                  <div>
                    <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
                      <i className="ri-navigation-line text-green-400"></i>
                      Modal Navigation
                    </h4>
                    <div className="space-y-2">
                      {[
                        { key: "→", description: "Next step/section" },
                        { key: "←", description: "Previous step/section" },
                        {
                          key: "Tab",
                          description: "Navigate between form fields",
                        },
                        {
                          key: "Enter",
                          description: "Submit form or confirm action",
                        },
                      ].map((shortcut, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg"
                        >
                          <span className="text-gray-300 text-sm">
                            {shortcut.description}
                          </span>
                          <kbd className="px-2 py-1 bg-gray-700 text-gray-300 rounded text-xs font-mono border border-gray-600">
                            {shortcut.key}
                          </kbd>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div>
                    <h4 className="text-white font-semibold mb-3 flex items-center gap-2">
                      <i className="ri-flashlight-line text-yellow-400"></i>
                      Quick Actions
                    </h4>
                    <div className="space-y-2">
                      {[
                        { key: "1", description: "Invite Member" },
                        { key: "2", description: "Invite Staff" },
                        { key: "3", description: "Create Plan" },
                        { key: "4", description: "Fingerprint Enrollment" },
                        { key: "5", description: "WhatsApp Message" },
                        { key: "6", description: "Send Notification" },
                      ].map((shortcut, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg"
                        >
                          <span className="text-gray-300 text-sm">
                            {shortcut.description}
                          </span>
                          <kbd className="px-2 py-1 bg-gray-700 text-gray-300 rounded text-xs font-mono border border-gray-600">
                            {shortcut.key}
                          </kbd>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pro Tips */}
                  <div className="p-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-lg">
                    <h4 className="text-white font-semibold mb-2 flex items-center gap-2">
                      <i className="ri-lightbulb-line text-yellow-400"></i>
                      Pro Tips
                    </h4>
                    <ul className="text-gray-300 text-sm space-y-1">
                      <li>
                        • Hold{" "}
                        <kbd className="px-1 py-0.5 bg-gray-700 rounded text-xs">
                          Shift
                        </kbd>{" "}
                        while clicking to open in new tab
                      </li>
                      <li>
                        • Use{" "}
                        <kbd className="px-1 py-0.5 bg-gray-700 rounded text-xs">
                          Ctrl + Enter
                        </kbd>{" "}
                        to quickly submit forms
                      </li>
                      <li>
                        • Press{" "}
                        <kbd className="px-1 py-0.5 bg-gray-700 rounded text-xs">
                          ?
                        </kbd>{" "}
                        anytime to see available shortcuts
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between p-6 border-t border-gray-800/50 bg-gray-900/50">
                <div className="text-sm text-gray-400">
                  <i className="ri-information-line mr-1"></i>
                  These shortcuts work throughout the application
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowKeyboardShortcuts(false)}
                  className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white rounded-lg transition-all duration-200 text-sm"
                >
                  Got it!
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
