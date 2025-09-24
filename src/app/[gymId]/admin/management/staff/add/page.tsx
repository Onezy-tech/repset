// app/admin/[id]/management/staff/add/page.tsx
"use client";

import { DuplicateUserAlert } from "@/components/ui/DuplicateUserAlert";
import InlineLoader from "@/components/ui/InlineLoader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/trpc";
import { ContractType, SalaryType, ShiftType, StaffRoleType } from "@/types/staff-roles";
import { Gym, GymRole } from "@/types/types";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";

export default function AddStaffPage() {
  const [gym, setGym] = useState<Gym | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [salary, setSalary] = useState<number | null>(null);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [role, setRole] = useState<GymRole>(GymRole.MEMBER);
  const [errors, setErrors] = useState<{
    name: string;
    email: string;
    phone: string;
    salary: string;
    startDate: string;
  }>({
    name: "",
    email: "",
    phone: "",
    salary: "",
    startDate: "",
  });

  const { gymId } = useParams() as { gymId: string };
  const router = useRouter();
  const user = api.user.me.useQuery();

  // Get admin profile for the current user
  const adminProfile = user.data?.adminProfile;

  const { data: gymData } = api.gym.byId.getGymById.useQuery(
    { id: gymId },
    { enabled: Boolean(gymId) }
  );

  // Check if email already exists in gym (for staff, we can check members too)
  const { data: existingMembers } = api.gym.members.getMembers.useQuery(
    {
      gymId,
      search: email.trim(),
      limit: 1
    },
    {
      enabled: !!gymId && !!email.trim() && email.includes('@'),
      refetchOnWindowFocus: false,
    }
  );

  useEffect(() => {
    if (gymData?.success) {
      setGym(gymData.data);
    }
  }, [gymData]);

  // 3) tRPC mutation to create an invite
  const invite = api.gym.staffInvites.createStaffInvite.useMutation({
    onSuccess: (data) => {
      console.log("Invite success:", data);
      toast.success("Invite sent!");
      router.push(`/${gymId}/admin/invites/staff`);
    },
    onError: (err) => {
      console.error("Invite error:", err);
      const errorMessage = err.message || "Failed to send invitation";

      if (errorMessage.includes("already has access to the gym")) {
        toast.error("User Already Has Access", {
          description: "This user is already a staff member of this gym. Check the staff list or use a different email address.",
          duration: 6000,
        });
      } else {
        toast.error(`Failed: ${errorMessage}`);
      }
    },
  });

  // 6) Validate inputs
  const validate = () => {
    const errs: Partial<typeof errors> = {};
    if (!name.trim()) errs.name = "Name is required";
    if (!email.trim()) errs.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = "Invalid email";
    else if (existingMembers?.data?.members && existingMembers.data.members.length > 0) errs.email = "This email is already associated with a user in this gym";
    if (!phone.trim()) errs.phone = "Phone is required";
    else if (!/^\+?\d{7,15}$/.test(phone.trim())) errs.phone = "Invalid phone";
    if (!startDate) errs.startDate = "Start date is required";
    if (salary === null || salary === undefined) {
      errs.salary = "Salary is required";
    } else if (isNaN(salary) || salary < 0) {
      errs.salary = "Salary must be a positive number";
    }

    console.log("Validation errors:", errs);
    console.log("Validation input values:", {
      name,
      email,
      phone,
      startDate,
      salary,
    });

    setErrors(errs as typeof errors);
    return Object.keys(errs).length === 0;
  };

  // 7) Submit handler
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Form submitted", {
      name,
      email,
      phone,
      role,
      startDate,
      salary,
      adminProfile,
    });

    const isValid = validate();


    if (!isValid || !adminProfile) {

      return;
    }



    // Create minimal employment details for backward compatibility
    const employmentDetails = {
      baseSalary: salary!,
      salaryType: SalaryType.MONTHLY,
      currency: "INR",
      workingHours: {
        regularHoursPerWeek: 40,
        regularHoursPerDay: 8,
        workDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        startTime: "09:00",
        endTime: "17:00",
      },
      shiftPattern: {
        type: ShiftType.FIXED,
      },
      overtimeRate: 1.5,
      annualLeaveEntitlement: 21,
      sickLeaveEntitlement: 10,
      paidHolidays: [],
      deductionPolicies: [],
      benefits: [],
      contractType: ContractType.PERMANENT,
    };

    invite.mutate({
      gymId,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      roleType: role === "STAFF" ? StaffRoleType.PERSONAL_TRAINER : StaffRoleType.FRONT_DESK_ASSOCIATE, // Map GymRole to StaffRoleType
      department: role === "STAFF" ? "Training" : "Front Desk",
      startDate: startDate!.toISOString(),
      employmentDetails,
      invitedByAdminProfileId: adminProfile.id,
    });
  };

  // Show loading state while fetching user data
  if (user.isLoading) {
    return (
      <div className="mx-auto flex justify-center items-center min-h-[400px]">
        <InlineLoader />
      </div>
    );
  }

  // Show error if user data failed to load
  if (user.error || !user.data) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="shadow-md bg-white rounded-lg">
          <CardContent className="p-6 text-center">
            <p className="text-red-600">
              Error loading user data. Please try again.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show error if admin profile is not available
  if (!adminProfile) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="shadow-md bg-white rounded-lg">
          <CardContent className="p-6 text-center">
            <p className="text-red-600">
              Admin profile not found. You don&apos;t have permission to invite
              staff.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // 8) Render form
  return (
    <div className="mx-auto max-w-4xl">
      <Card className="shadow-xl border border-gray-800/50 bg-gradient-to-br from-gray-900/95 to-gray-800/95 backdrop-blur-xl">
        <CardContent className="p-8">
          <div className="flex items-center justify-between mb-8">
            <Link
              href={`/${gymId}/admin/management/staff`}
              className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors duration-200 group"
            >
              <i className="ri-arrow-left-line text-lg group-hover:-translate-x-1 transition-transform duration-200"></i>
              Back to Staff
            </Link>
            <div className="text-center">
              <h1 className="text-3xl font-bold text-white mb-1">Invite Staff Member</h1>
              <p className="text-gray-400 text-sm">Add a new team member to your gym</p>
            </div>
            <div className="w-20" /> {/* spacer for balance */}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Name */}
            <div>
              <label htmlFor="name" className="block text-gray-700 mb-1">
                Full Name <span className="text-red-500">*</span>
              </label>
              <Input
                id="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((e) => ({ ...e, name: "" }));
                }}
                placeholder="Jane Doe"
                className={`text-black ${errors.name ? "border-red-500" : ""}`}
              />
              {errors.name && (
                <p className="mt-1 text-sm text-red-600">{errors.name}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-gray-700 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((e) => ({ ...e, email: "" }));
                }}
                placeholder="member@example.com"
                className={`text-black ${errors.email
                  ? "border-red-500"
                  : existingMembers?.data?.members && existingMembers.data.members.length > 0
                    ? "border-yellow-500"
                    : ""
                  }`}
              />
              {existingMembers?.data?.members && existingMembers.data.members.length > 0 && (
                <div className="mt-2">
                  <DuplicateUserAlert
                    email={email}
                    userType="staff"
                    onViewExisting={() => router.push(`/${gymId}/admin/management/staff`)}
                    onChangeEmail={() => setEmail("")}
                  />
                </div>
              )}
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email}</p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="block text-gray-700 mb-1">
                Phone <span className="text-red-500">*</span>
              </label>
              <Input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (errors.phone) setErrors((e) => ({ ...e, phone: "" }));
                }}
                placeholder="+1234567890"
                className={`text-black ${errors.phone ? "border-red-500" : ""}`}
              />
              {errors.phone && (
                <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
              )}
            </div>

            {/* Role */}
            <div>
              <label htmlFor="role" className="block text-gray-700 mb-1">
                Role <span className="text-red-500">*</span>
              </label>
              <Select
                value={role}
                onValueChange={(val: GymRole) => setRole(val)}
              >
                <SelectTrigger className="w-full bg-white text-gray-700 rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(GymRole).map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {/* Start Date */}
            <div>
              <label htmlFor="startDate" className="block text-gray-700 mb-1">
                Start Date <span className="text-red-500">*</span>
              </label>
              <Input
                id="startDate"
                type="date"
                value={startDate ? startDate.toISOString().split("T")[0] : ""}
                onChange={(e) => {
                  const date = e.target.value ? new Date(e.target.value) : null;
                  setStartDate(date);
                  if (errors.startDate)
                    setErrors((e) => ({ ...e, startDate: "" }));
                }}
                className={`text-black ${errors.startDate ? "border-red-500" : ""
                  }`}
              />
              {errors.startDate && (
                <p className="mt-1 text-sm text-red-600">{errors.startDate}</p>
              )}
            </div>

            {/* Salary */}
            <div>
              <label htmlFor="salary" className="block text-gray-700 mb-1">
                Salary <span className="text-red-500">*</span>
              </label>
              <Input
                id="salary"
                type="number"
                value={salary ?? ""}
                onChange={(e) => {
                  const value = e.target.value
                    ? parseFloat(e.target.value)
                    : null;
                  setSalary(value);
                  if (errors.salary) setErrors((e) => ({ ...e, salary: "" }));
                }}
                placeholder="1000"
                className={`text-black ${errors.salary ? "border-red-500" : ""
                  }`}
              />
              {errors.salary && (
                <p className="mt-1 text-sm text-red-600">{errors.salary}</p>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-end pt-4 space-x-3">
              <Button
                variant="outline"
                onClick={() => router.back()}
                type="button"
                className="px-6"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={invite.isLoading || !adminProfile}
                className="px-6"
              >
                {invite.isLoading ? "Inviting..." : "Send Invite"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
