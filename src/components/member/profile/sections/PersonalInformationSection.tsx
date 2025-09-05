import { Profile } from "@/types/member/profile";
import { Calendar, Mail, Phone, User2 } from "lucide-react";
import React from "react";

const RequiredLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="block text-sm font-medium text-gray-300 mb-2">
    {children} <span className="text-red-500">*</span>
  </label>
);

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="block text-sm font-medium text-gray-300 mb-2">
    {children}
  </label>
);

interface PersonalInformationSectionProps {
  profile: Profile;
  draft: Profile | null;
  isEditing: boolean;
  onUpdateDraft: (updates: Partial<Profile>) => void;
}

export const PersonalInformationSection: React.FC<PersonalInformationSectionProps> = ({
  profile,
  draft,
  isEditing,
  onUpdateDraft
}) => {
  return (
    <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg rounded-xl p-4 sm:p-6 border border-gray-700/50 transition-all duration-300 hover:border-gray-600/70 hover:shadow-lg hover:shadow-gray-900/20">
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
          <User2 className={`h-4 w-4 sm:h-5 sm:w-5 text-red-500 flex-shrink-0 transition-all duration-300 ${isEditing ? 'animate-pulse' : ''}`} />
          <span>Personal Information</span>
        </h2>
      </div>

      <fieldset disabled={!isEditing} className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        <div>
          <RequiredLabel>First Name</RequiredLabel>
          {isEditing ? (
            <input
              type="text"
              value={draft?.firstName || ""}
              onChange={(e) => onUpdateDraft({ firstName: e.target.value })}
              required
              className={`w-full px-3 py-3 sm:py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02] ${!draft?.firstName ? "border-red-500" : ""}`}
            />
          ) : (
            <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">{draft?.firstName || profile.firstName || ""}</div>
          )}
        </div>
        <div>
          <RequiredLabel>Last Name</RequiredLabel>
          {isEditing ? (
            <input
              type="text"
              value={draft?.lastName || ""}
              onChange={(e) => onUpdateDraft({ lastName: e.target.value })}
              required
              className={`w-full px-3 py-3 sm:py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02] ${!draft?.lastName ? "border-red-500" : ""}`}
            />
          ) : (
            <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">{draft?.lastName || profile.lastName || ""}</div>
          )}
        </div>

        <div>
          <Label>Email</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-3 sm:top-2.5 h-4 w-4 text-gray-400 flex-shrink-0" />
            <div className="pl-9 px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white cursor-not-allowed text-base" title="Email cannot be changed">
              {profile.email}
            </div>
          </div>
        </div>

        <div>
          <RequiredLabel>Phone</RequiredLabel>
          <div className="relative">
            <Phone className="absolute left-3 top-3 sm:top-2.5 h-4 w-4 text-gray-400 flex-shrink-0" />
            <div 
              className={`pl-9 px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white cursor-not-allowed text-base ${!profile.phone ? "border border-red-500" : ""}`}
              title="Phone number is managed through your account settings"
            >
              {profile.phone || ""}
            </div>
          </div>
          {!profile.phone && isEditing && (
            <p className="text-sm text-red-400 mt-1">Please update your phone number in account settings</p>
          )}
        </div>

        <div>
          <RequiredLabel>Date of Birth</RequiredLabel>
          {isEditing ? (
            <div className="relative">
              <Calendar className="absolute left-3 top-3 sm:top-2.5 h-4 w-4 text-gray-400 flex-shrink-0" />
              <input
                type="date"
                value={draft?.dateOfBirth || ""}
                onChange={(e) => onUpdateDraft({ dateOfBirth: e.target.value })}
                required
                className={`w-full pl-9 px-3 py-3 sm:py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02] ${!draft?.dateOfBirth ? "border-red-500" : ""}`}
              />
            </div>
          ) : (
            <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">
              {draft?.dateOfBirth || profile.dateOfBirth ? new Date(draft?.dateOfBirth || profile.dateOfBirth).toLocaleDateString() : ""}
            </div>
          )}
        </div>

        <div>
          <RequiredLabel>Gender</RequiredLabel>
          {isEditing ? (
            <select
              value={draft?.gender || ""}
              onChange={(e) =>
                onUpdateDraft({
                  gender: e.target.value as Profile["gender"],
                })
              }
              required
              className="w-full px-3 py-3 sm:py-2 pr-8 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02]"
            >
              <option value="">Select Gender</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          ) : (
            <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">
              {draft?.gender || profile.gender || ""}
            </div>
          )}
        </div>

        <div className="sm:col-span-2">
          <Label>Address</Label>
          {isEditing ? (
            <input
              type="text"
              value={draft?.address || ""}
              onChange={(e) => onUpdateDraft({ address: e.target.value })}
              className="w-full px-3 py-3 sm:py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02]"
            />
          ) : (
            <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">{draft?.address || profile.address || ""}</div>
          )}
        </div>

        <div>
          <RequiredLabel>Emergency Contact</RequiredLabel>
          {isEditing ? (
            <input
              type="text"
              value={draft?.emergencyContact || ""}
              onChange={(e) => onUpdateDraft({ emergencyContact: e.target.value })}
              required
              className={`w-full px-3 py-3 sm:py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02] ${!draft?.emergencyContact ? "border-red-500" : ""}`}
            />
          ) : (
            <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">{draft?.emergencyContact || profile.emergencyContact || ""}</div>
          )}
        </div>

        <div>
          <RequiredLabel>Emergency Phone</RequiredLabel>
          {isEditing ? (
            <input
              type="tel"
              value={draft?.emergencyPhone || ""}
              onChange={(e) => onUpdateDraft({ emergencyPhone: e.target.value })}
              required
              className={`w-full px-3 py-3 sm:py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-all duration-300 text-base touch-manipulation hover:bg-gray-700/70 focus:scale-[1.02] ${!draft?.emergencyPhone ? "border-red-500" : ""}`}
            />
          ) : (
            <div className="px-3 py-3 sm:py-2 bg-gray-700/30 rounded-lg text-white text-base">{draft?.emergencyPhone || profile.emergencyPhone || ""}</div>
          )}
        </div>
      </fieldset>
    </div>
  );
};
