import React from "react";
import { User2, Mail, Phone, Calendar } from "lucide-react";
import { Profile } from "@/types/member/profile";
import { Section } from "../ui/Section";
import { Label, Input, Select } from "../ui/FormControls";

const RequiredLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Label>
    {children} <span className="text-red-500">*</span>
  </Label>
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
    <Section title="Personal Information" icon={<User2 className="h-5 w-5 text-rose-600" />}>
      <fieldset disabled={!isEditing} className="grid md:grid-cols-2 gap-5">
        <div>
          <RequiredLabel>First Name</RequiredLabel>
          <Input
            value={draft?.firstName || ""}
            onChange={(e) => onUpdateDraft({ firstName: e.target.value })}
            required
            className={!draft?.firstName && isEditing ? "border-red-300 focus:border-red-500" : ""}
          />
        </div>
        <div>
          <RequiredLabel>Last Name</RequiredLabel>
          <Input
            value={draft?.lastName || ""}
            onChange={(e) => onUpdateDraft({ lastName: e.target.value })}
            required
            className={!draft?.lastName && isEditing ? "border-red-300 focus:border-red-500" : ""}
          />
        </div>

        <div>
          <Label>Email</Label>
          <div className="relative">
            <Mail className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              className="pl-9"
              value={profile.email}
              disabled={true}
              title="Email cannot be changed"
            />
          </div>
        </div>

        <div>
          <RequiredLabel>Phone</RequiredLabel>
          <div className="relative">
            <Phone className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              className={`pl-9 ${!profile.phone && isEditing ? "border-red-300 focus:border-red-500" : ""}`}
              value={profile.phone}
              disabled={true}
              title="Phone number is managed through your account settings"
            />
          </div>
          {!profile.phone && isEditing && (
            <p className="text-sm text-red-600 mt-1">Please update your phone number in account settings</p>
          )}
        </div>

        <div>
          <RequiredLabel>Date of Birth</RequiredLabel>
          <div className="relative">
            <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              className={`pl-9 ${!draft?.dateOfBirth && isEditing ? "border-red-300 focus:border-red-500" : ""}`}
              type="date"
              value={draft?.dateOfBirth || ""}
              onChange={(e) => onUpdateDraft({ dateOfBirth: e.target.value })}
              required
            />
          </div>
        </div>

        <div>
          <RequiredLabel>Gender</RequiredLabel>
          <Select
            value={draft?.gender || "MALE"}
            onChange={(e) =>
              onUpdateDraft({
                gender: e.target.value as Profile["gender"],
              })
            }
            required
          >
            <option value="">Select Gender</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </Select>
        </div>

        <div className="md:col-span-2">
          <Label>Address</Label>
          <Input
            value={draft?.address || ""}
            onChange={(e) => onUpdateDraft({ address: e.target.value })}
          />
        </div>

        <div>
          <RequiredLabel>Emergency Contact</RequiredLabel>
          <Input
            value={draft?.emergencyContact || ""}
            onChange={(e) => onUpdateDraft({ emergencyContact: e.target.value })}
            required
            className={!draft?.emergencyContact && isEditing ? "border-red-300 focus:border-red-500" : ""}
          />
        </div>

        <div>
          <RequiredLabel>Emergency Phone</RequiredLabel>
          <Input
            value={draft?.emergencyPhone || ""}
            onChange={(e) => onUpdateDraft({ emergencyPhone: e.target.value })}
            required
            className={!draft?.emergencyPhone && isEditing ? "border-red-300 focus:border-red-500" : ""}
          />
        </div>
      </fieldset>
    </Section>
  );
};
