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
    <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg rounded-xl p-6 border border-gray-700/50">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <User2 className="h-5 w-5 text-red-500" />
          Personal Information
        </h2>
      </div>

      <fieldset disabled={!isEditing} className="grid md:grid-cols-2 gap-4">
        <div>
          <RequiredLabel>First Name</RequiredLabel>
          {isEditing ? (
            <input
              type="text"
              value={draft?.firstName || ""}
              onChange={(e) => onUpdateDraft({ firstName: e.target.value })}
              required
              className={`w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300 ${!draft?.firstName ? "border-red-300" : ""}`}
            />
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{draft?.firstName || profile.firstName || ""}</div>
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
              className={`w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300 ${!draft?.lastName ? "border-red-300" : ""}`}
            />
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{draft?.lastName || profile.lastName || ""}</div>
          )}
        </div>

        <div>
          <Label>Email</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <div className="pl-9 px-3 py-2 bg-gray-700/30 rounded-lg text-white cursor-not-allowed" title="Email cannot be changed">
              {profile.email}
            </div>
          </div>
        </div>

        <div>
          <RequiredLabel>Phone</RequiredLabel>
          <div className="relative">
            <Phone className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
            <div 
              className={`pl-9 px-3 py-2 bg-gray-700/30 rounded-lg text-white cursor-not-allowed ${!profile.phone ? "border border-red-300" : ""}`}
              title="Phone number is managed through your account settings"
            >
              {profile.phone || ""}
            </div>
          </div>
          {!profile.phone && isEditing && (
            <p className="text-sm text-red-600 mt-1">Please update your phone number in account settings</p>
          )}
        </div>

        <div>
          <RequiredLabel>Date of Birth</RequiredLabel>
          {isEditing ? (
            <div className="relative">
              <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
              <input
                type="date"
                value={draft?.dateOfBirth || ""}
                onChange={(e) => onUpdateDraft({ dateOfBirth: e.target.value })}
                required
                className={`w-full pl-9 px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300 ${!draft?.dateOfBirth ? "border-red-300" : ""}`}
              />
            </div>
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">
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
              className="w-full px-3 py-2 pr-8 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
            >
              <option value="">Select Gender</option>
              <option value="MALE">Male</option>
              <option value="FEMALE">Female</option>
              <option value="OTHER">Other</option>
            </select>
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">
              {draft?.gender || profile.gender || ""}
            </div>
          )}
        </div>

        <div className="md:col-span-2">
          <Label>Address</Label>
          {isEditing ? (
            <input
              type="text"
              value={draft?.address || ""}
              onChange={(e) => onUpdateDraft({ address: e.target.value })}
              className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300"
            />
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{draft?.address || profile.address || ""}</div>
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
              className={`w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300 ${!draft?.emergencyContact ? "border-red-300" : ""}`}
            />
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{draft?.emergencyContact || profile.emergencyContact || ""}</div>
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
              className={`w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500 transition-colors duration-300 ${!draft?.emergencyPhone ? "border-red-300" : ""}`}
            />
          ) : (
            <div className="px-3 py-2 bg-gray-700/30 rounded-lg text-white">{draft?.emergencyPhone || profile.emergencyPhone || ""}</div>
          )}
        </div>
      </fieldset>
    </div>
  );
};
