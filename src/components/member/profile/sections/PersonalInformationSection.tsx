import React from "react";
import { User2, Mail, Phone, Calendar } from "lucide-react";
import { Profile } from "@/types/member/profile";
import { Section } from "../ui/Section";
import { Label, Input, Select } from "../ui/FormControls";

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
          <Label>First Name</Label>
          <Input
            value={draft?.firstName || ""}
            onChange={(e) => onUpdateDraft({ firstName: e.target.value })}
          />
        </div>
        <div>
          <Label>Last Name</Label>
          <Input
            value={draft?.lastName || ""}
            onChange={(e) => onUpdateDraft({ lastName: e.target.value })}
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
          <Label>Phone</Label>
          <div className="relative">
            <Phone className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              className="pl-9"
              value={profile.phone}
              disabled={true}
              title="Phone number is managed through your account settings"
            />
          </div>
        </div>

        <div>
          <Label>Date of Birth</Label>
          <div className="relative">
            <Calendar className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              className="pl-9"
              type="date"
              value={draft?.dateOfBirth || ""}
              onChange={(e) => onUpdateDraft({ dateOfBirth: e.target.value })}
            />
          </div>
        </div>

        <div>
          <Label>Gender</Label>
          <Select
            value={draft?.gender || "MALE"}
            onChange={(e) =>
              onUpdateDraft({
                gender: e.target.value as Profile["gender"],
              })
            }
          >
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
          <Label>Emergency Contact</Label>
          <Input
            value={draft?.emergencyContact || ""}
            onChange={(e) => onUpdateDraft({ emergencyContact: e.target.value })}
          />
        </div>

        <div>
          <Label>Emergency Phone</Label>
          <Input
            value={draft?.emergencyPhone || ""}
            onChange={(e) => onUpdateDraft({ emergencyPhone: e.target.value })}
          />
        </div>
      </fieldset>
    </Section>
  );
};
