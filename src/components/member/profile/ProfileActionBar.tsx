import React from "react";
import { Edit3 } from "lucide-react";

interface ProfileActionBarProps {
  isEditing: boolean;
  onStartEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  isSaving?: boolean;
}

export const ProfileActionBar: React.FC<ProfileActionBarProps> = ({
  isEditing,
  onStartEdit,
  onSave,
  onCancel,
  isSaving = false
}) => {
  return (
    <div className="flex items-center justify-between">
      <p className="text-sm text-zinc-500">
        Update your personal information, preferences, and account settings
      </p>
      {!isEditing ? (
        <button
          onClick={onStartEdit}
          className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-white shadow-sm hover:bg-rose-700"
        >
          <Edit3 size={18} />
          Edit Profile
        </button>
      ) : (
        <div className="flex items-center gap-3">
          <button
            onClick={onCancel}
            className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-zinc-800 dark:text-zinc-100"
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            disabled={isSaving}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {isSaving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      )}
    </div>
  );
};
