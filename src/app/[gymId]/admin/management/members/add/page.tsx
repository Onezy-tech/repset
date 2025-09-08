"use client";

import { DuplicateUserAlert } from "@/components/ui/DuplicateUserAlert";
import InlineLoader from "@/components/ui/InlineLoader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc";
import { Gym, GymPlan, GymRole } from "@/types/types";
import { format } from "date-fns";
import {
    AlertCircle,
    BadgeDollarSign,
    BadgeIndianRupeeIcon,
    Calendar,
    ChevronLeft,
    CreditCard,
    Mail,
    MapPin,
    Phone,
    Shield,
    User2,
    UserPlus,
    Users,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

export default function AddMemberPage() {
  const [gym, setGym] = useState<Gym | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<GymRole>(GymRole.MEMBER);
  const [planId, setPlanId] = useState<string | undefined>(undefined);
  const [plans, setPlans] = useState<GymPlan[]>([]);
  
  // Enhanced form state for pre-population
  const [enablePrePopulation, setEnablePrePopulation] = useState(false);
  
  // Payment details
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentCurrency, setPaymentCurrency] = useState("INR");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [paymentDate, setPaymentDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [paymentMetadata, setPaymentMetadata] = useState("");
  
  // Subscription details
  const [subscriptionStartDate, setSubscriptionStartDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [customPeriodEnd, setCustomPeriodEnd] = useState("");
  
  // Member profile details
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "OTHER" | "">("");
  const [address, setAddress] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  
  const [errors, setErrors] = useState<{
    name: string;
    email: string;
    phone: string;
    planId: string;
    paymentAmount: string;
    paymentMethod: string;
    transactionId: string;
    paymentDate: string;
    subscriptionStartDate: string;
    customPeriodEnd: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    emergencyPhone: string;
  }>({
    name: "",
    email: "",
    phone: "",
    planId: "",
    paymentAmount: "",
    paymentMethod: "",
    transactionId: "",
    paymentDate: "",
    subscriptionStartDate: "",
    customPeriodEnd: "",
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    emergencyPhone: "",
  });

  const { gymId } = useParams() as { gymId: string };
  const router = useRouter();
  const user = api.user.me.useQuery();

  const adminProfile = user.data?.adminProfile;

  const { data: gymData, isLoading: gymLoading } =
    api.gym.byId.getGymById.useQuery(
      { id: gymId },
      { enabled: Boolean(gymId) }
    );

  // Check if email already exists in gym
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
      setPlans(gymData.data.GymPlan || []);
    }
  }, [gymData]);

  const invite = api.gym.memberInvites.createInvite.useMutation({
    onSuccess: () => {
      toast.success("Invite sent!");
      router.push(`/${gymId}/admin/invites/members`);
    },
    onError: (err) => {
      const errorMessage = err.message || "Failed to send invitation";
      
      if (errorMessage.includes("already has access to the gym")) {
        toast.error("User Already Has Access", {
          description: "This user is already a member of this gym. Check the member list or use a different email address.",
          duration: 6000,
        });
      } else {
        toast.error(`Failed: ${errorMessage}`);
      }
    },
  });

  const validate = () => {
    const errs: Partial<typeof errors> = {};
    
    // Basic validation
    if (!name.trim()) errs.name = "Name is required.";
    if (!email.trim()) errs.email = "Email is required.";
    else if (!/\S+@\S+\.\S+/.test(email))
      errs.email = "Please enter a valid email.";
    else if (existingMembers?.data?.members && existingMembers.data.members.length > 0)
      errs.email = "This email is already associated with a member in this gym.";
    if (!phone.trim()) errs.phone = "Phone is required.";
    else if (!/^\+?\d{7,15}$/.test(phone.trim()))
      errs.phone = "Use digits only, 7–15 characters (e.g. +919876543210).";
    
    // Pre-population validation
    if (enablePrePopulation) {
      // Payment validation
      if (!paymentAmount.trim()) errs.paymentAmount = "Payment amount is required for pre-population.";
      else if (isNaN(Number(paymentAmount)) || Number(paymentAmount) < 0)
        errs.paymentAmount = "Payment amount must be a valid positive number.";
      
      if (!paymentMethod.trim()) errs.paymentMethod = "Payment method is required for pre-population.";
      if (!transactionId.trim()) errs.transactionId = "Transaction ID is required for pre-population.";
      else if (transactionId.length < 5)
        errs.transactionId = "Transaction ID must be at least 5 characters long.";
      
      if (!paymentDate) errs.paymentDate = "Payment date is required for pre-population.";
      else if (new Date(paymentDate) > new Date())
        errs.paymentDate = "Payment date cannot be in the future.";
      
      // Subscription validation
      if (!subscriptionStartDate) errs.subscriptionStartDate = "Subscription start date is required for pre-population.";
      else {
        const startDate = new Date(subscriptionStartDate);
        const oneYearAgo = new Date();
        oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
        if (startDate < oneYearAgo)
          errs.subscriptionStartDate = "Subscription start date cannot be more than 1 year in the past.";
      }
      
      if (customPeriodEnd && subscriptionStartDate) {
        const startDate = new Date(subscriptionStartDate);
        const endDate = new Date(customPeriodEnd);
        if (endDate <= startDate)
          errs.customPeriodEnd = "Custom period end must be after start date.";
      }
      
      // Member profile validation
      if (firstName && firstName.trim().length === 0) errs.firstName = "First name cannot be empty.";
      if (lastName && lastName.trim().length === 0) errs.lastName = "Last name cannot be empty.";
      
      if (dateOfBirth) {
        const birthDate = new Date(dateOfBirth);
        if (birthDate > new Date()) errs.dateOfBirth = "Date of birth cannot be in the future.";
        else {
          const age = new Date().getFullYear() - birthDate.getFullYear();
          if (age > 120) errs.dateOfBirth = "Date of birth indicates an unrealistic age.";
        }
      }
      
      if (emergencyPhone && emergencyPhone.trim().length > 0 && !/^\+?\d{7,15}$/.test(emergencyPhone.trim()))
        errs.emergencyPhone = "Emergency phone must be a valid phone number.";
    }
    
    setErrors(errs as typeof errors);
    return Object.keys(errs).length === 0;
  };

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === planId),
    [planId, plans]
  );

  const isSubmitting = invite.isLoading;
  const isBlocked = isSubmitting || !adminProfile;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !adminProfile) return;

    const inviteData: any = {
      gymId,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role,
      planId: planId || "",
      invitedByAdminProfileId: adminProfile.id,
    };

    // Add pre-population data if enabled
    if (enablePrePopulation) {
      // Payment details
      inviteData.paymentDetails = {
        amount: Number(paymentAmount),
        currency: paymentCurrency,
        paymentMethod: paymentMethod.trim(),
        transactionId: transactionId.trim(),
        paymentDate: new Date(paymentDate),
        metadata: paymentMetadata ? JSON.parse(paymentMetadata) : undefined,
      };

      // Subscription details
      inviteData.subscriptionDetails = {
        startDate: new Date(subscriptionStartDate),
        customPeriodEnd: customPeriodEnd ? new Date(customPeriodEnd) : undefined,
      };

      // Member details (only include non-empty fields)
      const memberDetails: any = {};
      if (firstName.trim()) memberDetails.firstName = firstName.trim();
      if (lastName.trim()) memberDetails.lastName = lastName.trim();
      if (dateOfBirth) memberDetails.dateOfBirth = new Date(dateOfBirth);
      if (gender) memberDetails.gender = gender;
      if (address.trim()) memberDetails.address = address.trim();
      if (emergencyContact.trim()) memberDetails.emergencyContact = emergencyContact.trim();
      if (emergencyPhone.trim()) memberDetails.emergencyPhone = emergencyPhone.trim();
      
      if (Object.keys(memberDetails).length > 0) {
        inviteData.memberDetails = memberDetails;
      }
    }

    invite.mutate(inviteData);
  };

  // Loading user
  if (user.isLoading || gymLoading) {
    return (
      <div className="mx-auto flex justify-center items-center min-h-[400px]">
        <InlineLoader />
      </div>
    );
  }

  // Error user
  if (user.error || !user.data) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="shadow-sm">
          <CardContent className="p-6 text-center">
            <p className="text-red-600">
              Error loading user data. Please try again.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // No admin profile
  if (!adminProfile) {
    return (
      <div className="mx-auto max-w-md">
        <Card className="shadow-sm">
          <CardContent className="p-6 text-center">
            <p className="text-red-600">
              Admin profile not found. You don&apos;t have permission to invite
              members.
            </p>
            <div className="mt-4">
              <Button variant="outline" onClick={() => router.back()}>
                <ChevronLeft className="mr-2 h-4 w-4" />
                Go Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- UI ---
  return (
    <div className="max-w-7xl mx-auto space-y-4 ">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* LEFT: Form */}
        <Card className="lg:col-span-2 shadow-lg bg-white p-0">
          <CardContent className="p-6">
            {/* Section: Member details */}
            <div className="mb-6">
              <h2 className="text-lg font-medium">Member details</h2>
              <p className="text-sm text-black">
                Basic information about the person you're inviting.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6"> 
             <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {/* Name */}
                <div className="space-y-2">
                  <label
                    htmlFor="name"
                    className="text-sm font-medium text-black"
                  >
                    Full name <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <User2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((s) => ({ ...s, name: "" }));
                      }}
                      placeholder="Jane Doe"
                      aria-invalid={!!errors.name}
                      className={`pl-9 text-black ${
                        errors.name ? "border-destructive" : ""
                      }`}
                    />
                  </div>
                  <p className="text-xs text-black">
                    Use their legal/full name if possible.
                  </p>
                  {errors.name && (
                    <p className="text-xs text-destructive">{errors.name}</p>
                  )}
                </div>

                {/* Email */}
                <div className="space-y-2">
                  <label
                    htmlFor="email"
                    className="text-sm font-medium text-black"
                  >
                    Email <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email)
                          setErrors((s) => ({ ...s, email: "" }));
                      }}
                      placeholder="member@example.com"
                      aria-invalid={!!errors.email}
                      className={`pl-9 text-black ${
                        errors.email 
                          ? "border-destructive" 
                          : existingMembers?.data?.members && existingMembers.data.members.length > 0
                          ? "border-yellow-500"
                          : ""
                      }`}
                    />
                  </div>
                  {existingMembers?.data?.members && existingMembers.data.members.length > 0 && (
                    <div className="mt-2">
                      <DuplicateUserAlert
                        email={email}
                        userType="member"
                        onViewExisting={() => router.push(`/${gymId}/admin/management/members`)}
                        onChangeEmail={() => setEmail("")}
                      />
                    </div>
                  )}
                  <p className="text-xs text-black">
                    They'll receive an invitation link at this address.
                  </p>
                  {errors.email && (
                    <p className="text-xs text-destructive">{errors.email}</p>
                  )}
                </div>

                {/* Phone */}
                <div className="space-y-2">
                  <label
                    htmlFor="phone"
                    className="text-sm font-medium text-black"
                  >
                    Phone <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                    <Input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      pattern="^\+?\d{7,15}$"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone)
                          setErrors((s) => ({ ...s, phone: "" }));
                      }}
                      placeholder="+919876543210"
                      aria-invalid={!!errors.phone}
                      className={`pl-9 text-black ${
                        errors.phone ? "border-destructive" : ""
                      }`}
                    />
                  </div>
                  <p className="text-xs text-black">
                    Include country code if outside your default region.
                  </p>
                  {errors.phone && (
                    <p className="text-xs text-destructive">{errors.phone}</p>
                  )}
                </div>
              </div>

              <Separator />

              {/* Section: Role & Plan */}
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-medium">Role & Plan</h2>
                  <p className="text-sm text-black">
                    Choose their access level and optionally assign a plan.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {/* Role */}
                  <div className="space-y-2">
                    <label
                      htmlFor="role"
                      className="text-sm font-medium text-black"
                    >
                      Role <span className="text-destructive">*</span>
                    </label>
                    <Select
                      value={role as unknown as string}
                      onValueChange={(val) => setRole(val as GymRole)}
                      disabled={isBlocked}
                    >
                      <SelectTrigger className="w-full">
                        <Shield className="mr-2 h-4 w-4 text-black" />
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(GymRole).map((r) => (
                          <SelectItem key={r} value={r}>
                            <div className="flex flex-col">
                              <span className="font-medium">{r}</span>
                              <span className="text-xs text-black">
                                {r === "MEMBER"
                                  ? "Standard member access"
                                  : r === "STAFF"
                                  ? "Staff member with limited privileges"
                                  : r === "ADMIN"
                                  ? "Full admin privileges"
                                  : "Role"}
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Plan */}
                  <div className="space-y-2">
                    <label
                      htmlFor="plan"
                      className="text-sm font-medium text-black"
                    >
                      Plan
                    </label>
                    <Select
                      value={planId || ""}
                      onValueChange={(val) => setPlanId(val)}
                      disabled={isBlocked || plans.length === 0}
                    >
                      <SelectTrigger className="w-full">
                        <BadgeIndianRupeeIcon className="mr-2 h-4 w-4 text-black" />
                        <SelectValue
                          placeholder={
                            plans.length
                              ? "Choose a plan…"
                              : "No plans available"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {plans.map((plan) => (
                          <SelectItem key={plan.id} value={plan.id}>
                            <div className="flex w-full items-center justify-between gap-3">
                              <div className="flex min-w-0 flex-col">
                                <span className="truncate font-medium">
                                  {plan.name}
                                </span>
                                <span className="text-xs text-black">
                                  {plan.durationDays} days
                                </span>
                              </div>
                              <span className="shrink-0 text-sm font-medium text-black">
                                ₹{plan.price}
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Section: Pre-Population Toggle */}
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <Switch
                    id="enable-prepopulation"
                    checked={enablePrePopulation}
                    onCheckedChange={setEnablePrePopulation}
                    disabled={isBlocked}
                  />
                  <div className="space-y-1">
                    <Label htmlFor="enable-prepopulation" className="text-sm font-medium text-black">
                      Enable Pre-populated Onboarding
                    </Label>
                    <p className="text-xs text-black">
                      Create member account with active subscription immediately upon invite creation
                    </p>
                  </div>
                </div>
                
                {enablePrePopulation && (
                  <div className="rounded-md border border-blue-200 bg-blue-50 p-4">
                    <div className="flex items-start space-x-2">
                      <AlertCircle className="h-4 w-4 text-blue-600 mt-0.5" />
                      <div className="text-sm text-blue-800">
                        <p className="font-medium">Pre-populated Onboarding Enabled</p>
                        <p className="mt-1">
                          The member's account, subscription, and payment records will be created immediately. 
                          They'll have active gym access as soon as they accept the invite.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Conditional Pre-Population Sections */}
              {enablePrePopulation && (
                <>
                  <Separator />

                  {/* Section: Payment Details */}
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-lg font-medium">Payment Details</h2>
                      <p className="text-sm text-black">
                        Record the payment information for this member's subscription.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      {/* Payment Amount */}
                      <div className="space-y-2">
                        <label
                          htmlFor="paymentAmount"
                          className="text-sm font-medium text-black"
                        >
                          Payment Amount <span className="text-destructive">*</span>
                        </label>
                        <div className="relative">
                          <BadgeDollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                          <Input
                            id="paymentAmount"
                            type="number"
                            min="0"
                            step="0.01"
                            value={paymentAmount}
                            onChange={(e) => {
                              setPaymentAmount(e.target.value);
                              if (errors.paymentAmount) setErrors((s) => ({ ...s, paymentAmount: "" }));
                            }}
                            placeholder="1500.00"
                            aria-invalid={!!errors.paymentAmount}
                            className={`pl-9 text-black ${
                              errors.paymentAmount ? "border-destructive" : ""
                            }`}
                          />
                        </div>
                        {errors.paymentAmount && (
                          <p className="text-xs text-destructive">{errors.paymentAmount}</p>
                        )}
                      </div>

                      {/* Payment Currency */}
                      <div className="space-y-2">
                        <label
                          htmlFor="paymentCurrency"
                          className="text-sm font-medium text-black"
                        >
                          Currency
                        </label>
                        <Select
                          value={paymentCurrency}
                          onValueChange={setPaymentCurrency}
                          disabled={isBlocked}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select currency" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="INR">INR (₹)</SelectItem>
                            <SelectItem value="USD">USD ($)</SelectItem>
                            <SelectItem value="EUR">EUR (€)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Payment Method */}
                      <div className="space-y-2">
                        <label
                          htmlFor="paymentMethod"
                          className="text-sm font-medium text-black"
                        >
                          Payment Method <span className="text-destructive">*</span>
                        </label>
                        <div className="relative">
                          <CreditCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                          <Input
                            id="paymentMethod"
                            value={paymentMethod}
                            onChange={(e) => {
                              setPaymentMethod(e.target.value);
                              if (errors.paymentMethod) setErrors((s) => ({ ...s, paymentMethod: "" }));
                            }}
                            placeholder="Cash, Card, UPI, etc."
                            aria-invalid={!!errors.paymentMethod}
                            className={`pl-9 text-black ${
                              errors.paymentMethod ? "border-destructive" : ""
                            }`}
                          />
                        </div>
                        {errors.paymentMethod && (
                          <p className="text-xs text-destructive">{errors.paymentMethod}</p>
                        )}
                      </div>

                      {/* Transaction ID */}
                      <div className="space-y-2">
                        <label
                          htmlFor="transactionId"
                          className="text-sm font-medium text-black"
                        >
                          Transaction ID <span className="text-destructive">*</span>
                        </label>
                        <Input
                          id="transactionId"
                          value={transactionId}
                          onChange={(e) => {
                            setTransactionId(e.target.value);
                            if (errors.transactionId) setErrors((s) => ({ ...s, transactionId: "" }));
                          }}
                          placeholder="TXN123456789"
                          aria-invalid={!!errors.transactionId}
                          className={`text-black ${
                            errors.transactionId ? "border-destructive" : ""
                          }`}
                        />
                        {errors.transactionId && (
                          <p className="text-xs text-destructive">{errors.transactionId}</p>
                        )}
                      </div>

                      {/* Payment Date */}
                      <div className="space-y-2">
                        <label
                          htmlFor="paymentDate"
                          className="text-sm font-medium text-black"
                        >
                          Payment Date <span className="text-destructive">*</span>
                        </label>
                        <div className="relative">
                          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                          <Input
                            id="paymentDate"
                            type="date"
                            value={paymentDate}
                            onChange={(e) => {
                              setPaymentDate(e.target.value);
                              if (errors.paymentDate) setErrors((s) => ({ ...s, paymentDate: "" }));
                            }}
                            max={format(new Date(), "yyyy-MM-dd")}
                            aria-invalid={!!errors.paymentDate}
                            className={`pl-9 text-black ${
                              errors.paymentDate ? "border-destructive" : ""
                            }`}
                          />
                        </div>
                        {errors.paymentDate && (
                          <p className="text-xs text-destructive">{errors.paymentDate}</p>
                        )}
                      </div>

                      {/* Payment Metadata */}
                      <div className="space-y-2 sm:col-span-2">
                        <label
                          htmlFor="paymentMetadata"
                          className="text-sm font-medium text-black"
                        >
                          Payment Metadata (Optional)
                        </label>
                        <Textarea
                          id="paymentMetadata"
                          value={paymentMetadata}
                          onChange={(e) => setPaymentMetadata(e.target.value)}
                          placeholder='{"reference": "REF123", "notes": "Annual membership"}'
                          className="text-black"
                          rows={3}
                        />
                        <p className="text-xs text-black">
                          Additional payment information in JSON format (optional).
                        </p>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Section: Subscription Details */}
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-lg font-medium">Subscription Details</h2>
                      <p className="text-sm text-black">
                        Configure when the member's subscription should start and end.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      {/* Subscription Start Date */}
                      <div className="space-y-2">
                        <label
                          htmlFor="subscriptionStartDate"
                          className="text-sm font-medium text-black"
                        >
                          Subscription Start Date <span className="text-destructive">*</span>
                        </label>
                        <div className="relative">
                          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                          <Input
                            id="subscriptionStartDate"
                            type="date"
                            value={subscriptionStartDate}
                            onChange={(e) => {
                              setSubscriptionStartDate(e.target.value);
                              if (errors.subscriptionStartDate) setErrors((s) => ({ ...s, subscriptionStartDate: "" }));
                            }}
                            aria-invalid={!!errors.subscriptionStartDate}
                            className={`pl-9 text-black ${
                              errors.subscriptionStartDate ? "border-destructive" : ""
                            }`}
                          />
                        </div>
                        {errors.subscriptionStartDate && (
                          <p className="text-xs text-destructive">{errors.subscriptionStartDate}</p>
                        )}
                      </div>

                      {/* Custom Period End */}
                      <div className="space-y-2">
                        <label
                          htmlFor="customPeriodEnd"
                          className="text-sm font-medium text-black"
                        >
                          Custom Period End (Optional)
                        </label>
                        <div className="relative">
                          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                          <Input
                            id="customPeriodEnd"
                            type="date"
                            value={customPeriodEnd}
                            onChange={(e) => {
                              setCustomPeriodEnd(e.target.value);
                              if (errors.customPeriodEnd) setErrors((s) => ({ ...s, customPeriodEnd: "" }));
                            }}
                            aria-invalid={!!errors.customPeriodEnd}
                            className={`pl-9 text-black ${
                              errors.customPeriodEnd ? "border-destructive" : ""
                            }`}
                          />
                        </div>
                        <p className="text-xs text-black">
                          Override the default plan duration with a custom end date.
                        </p>
                        {errors.customPeriodEnd && (
                          <p className="text-xs text-destructive">{errors.customPeriodEnd}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Section: Member Profile Details */}
                  <div className="space-y-5">
                    <div>
                      <h2 className="text-lg font-medium">Member Profile Details (Optional)</h2>
                      <p className="text-sm text-black">
                        Pre-fill additional member information to complete their profile.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      {/* First Name */}
                      <div className="space-y-2">
                        <label
                          htmlFor="firstName"
                          className="text-sm font-medium text-black"
                        >
                          First Name
                        </label>
                        <div className="relative">
                          <User2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                          <Input
                            id="firstName"
                            value={firstName}
                            onChange={(e) => {
                              setFirstName(e.target.value);
                              if (errors.firstName) setErrors((s) => ({ ...s, firstName: "" }));
                            }}
                            placeholder="Jane"
                            aria-invalid={!!errors.firstName}
                            className={`pl-9 text-black ${
                              errors.firstName ? "border-destructive" : ""
                            }`}
                          />
                        </div>
                        {errors.firstName && (
                          <p className="text-xs text-destructive">{errors.firstName}</p>
                        )}
                      </div>

                      {/* Last Name */}
                      <div className="space-y-2">
                        <label
                          htmlFor="lastName"
                          className="text-sm font-medium text-black"
                        >
                          Last Name
                        </label>
                        <div className="relative">
                          <User2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                          <Input
                            id="lastName"
                            value={lastName}
                            onChange={(e) => {
                              setLastName(e.target.value);
                              if (errors.lastName) setErrors((s) => ({ ...s, lastName: "" }));
                            }}
                            placeholder="Doe"
                            aria-invalid={!!errors.lastName}
                            className={`pl-9 text-black ${
                              errors.lastName ? "border-destructive" : ""
                            }`}
                          />
                        </div>
                        {errors.lastName && (
                          <p className="text-xs text-destructive">{errors.lastName}</p>
                        )}
                      </div>

                      {/* Date of Birth */}
                      <div className="space-y-2">
                        <label
                          htmlFor="dateOfBirth"
                          className="text-sm font-medium text-black"
                        >
                          Date of Birth
                        </label>
                        <div className="relative">
                          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                          <Input
                            id="dateOfBirth"
                            type="date"
                            value={dateOfBirth}
                            onChange={(e) => {
                              setDateOfBirth(e.target.value);
                              if (errors.dateOfBirth) setErrors((s) => ({ ...s, dateOfBirth: "" }));
                            }}
                            max={format(new Date(), "yyyy-MM-dd")}
                            aria-invalid={!!errors.dateOfBirth}
                            className={`pl-9 text-black ${
                              errors.dateOfBirth ? "border-destructive" : ""
                            }`}
                          />
                        </div>
                        {errors.dateOfBirth && (
                          <p className="text-xs text-destructive">{errors.dateOfBirth}</p>
                        )}
                      </div>

                      {/* Gender */}
                      <div className="space-y-2">
                        <label
                          htmlFor="gender"
                          className="text-sm font-medium text-black"
                        >
                          Gender
                        </label>
                        <Select
                          value={gender}
                          onValueChange={(val) => setGender(val as "MALE" | "FEMALE" | "OTHER")}
                          disabled={isBlocked}
                        >
                          <SelectTrigger className="w-full">
                            <Users className="mr-2 h-4 w-4 text-black" />
                            <SelectValue placeholder="Select gender" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="MALE">Male</SelectItem>
                            <SelectItem value="FEMALE">Female</SelectItem>
                            <SelectItem value="OTHER">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Address */}
                      <div className="space-y-2 sm:col-span-2">
                        <label
                          htmlFor="address"
                          className="text-sm font-medium text-black"
                        >
                          Address
                        </label>
                        <div className="relative">
                          <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-black" />
                          <Textarea
                            id="address"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="123 Main Street, City, State, ZIP"
                            className="pl-9 text-black"
                            rows={2}
                          />
                        </div>
                      </div>

                      {/* Emergency Contact */}
                      <div className="space-y-2">
                        <label
                          htmlFor="emergencyContact"
                          className="text-sm font-medium text-black"
                        >
                          Emergency Contact Name
                        </label>
                        <div className="relative">
                          <User2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                          <Input
                            id="emergencyContact"
                            value={emergencyContact}
                            onChange={(e) => setEmergencyContact(e.target.value)}
                            placeholder="John Doe"
                            className="pl-9 text-black"
                          />
                        </div>
                      </div>

                      {/* Emergency Phone */}
                      <div className="space-y-2">
                        <label
                          htmlFor="emergencyPhone"
                          className="text-sm font-medium text-black"
                        >
                          Emergency Contact Phone
                        </label>
                        <div className="relative">
                          <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-black" />
                          <Input
                            id="emergencyPhone"
                            type="tel"
                            value={emergencyPhone}
                            onChange={(e) => {
                              setEmergencyPhone(e.target.value);
                              if (errors.emergencyPhone) setErrors((s) => ({ ...s, emergencyPhone: "" }));
                            }}
                            placeholder="+919876543210"
                            aria-invalid={!!errors.emergencyPhone}
                            className={`pl-9 text-black ${
                              errors.emergencyPhone ? "border-destructive" : ""
                            }`}
                          />
                        </div>
                        {errors.emergencyPhone && (
                          <p className="text-xs text-destructive">{errors.emergencyPhone}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}

              <Separator className="mt-0" />

              {/* Actions */}
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => router.back()}
                  className="justify-start bg-background"
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  Cancel
                </Button>

                <div className="flex gap-3">
                  <Button type="submit" disabled={isBlocked} className="px-6">
                    {isSubmitting ? (
                      "Sending…"
                    ) : (
                      <>
                        <UserPlus className="mr-2 h-4 w-4" />
                        {enablePrePopulation ? "Create Pre-populated Invite" : "Send Invite"}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* RIGHT: Summary / Context */}
        <div className="lg:sticky lg:top-6 lg:h-fit">
          <Card className="shadow-lg bg-white p-0">
            <CardContent className="p-6 space-y-5">
              <div>
                <h3 className="text-base font-medium">Gym summary</h3>
                <p className="text-sm text-black">
                  Invitations are scoped to this gym.
                </p>
              </div>

              <div className="rounded-md border p-4 text-sm">
                <div className="mb-2 font-medium text-black">
                  {gym?.name ?? "—"}
                </div>
                <div className="space-y-1 text-black">
                  <p className="truncate">
                    {gym?.address ?? "Address unavailable"}
                  </p>
                  {gym?.email ? <p className="truncate">{gym.email}</p> : null}
                  {gym?.phone ? <p className="truncate">{gym.phone}</p> : null}
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <h4 className="text-sm font-medium text-black">
                  Selected plan
                </h4>
                {selectedPlan ? (
                  <div className="rounded-md border p-4 text-sm">
                    <div className="flex items-center justify-between text-black">
                      <span className="font-medium">{selectedPlan.name}</span>
                      <span className="font-medium">₹{selectedPlan.price}</span>
                    </div>
                    <p className="text-black">
                      Duration: {selectedPlan.durationDays} days
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-black">No plan selected.</p>
                )}
              </div>

              {enablePrePopulation && (
                <>
                  <Separator />
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium text-black">
                      Pre-population Summary
                    </h4>
                    <div className="rounded-md border border-green-200 bg-green-50 p-4 text-sm">
                      <div className="text-green-800">
                        <p className="font-medium">✓ Pre-populated Onboarding</p>
                        <ul className="mt-2 space-y-1 text-xs">
                          <li>• Member account will be created immediately</li>
                          <li>• Subscription will be active from start date</li>
                          <li>• Payment record will be captured</li>
                          <li>• Member gets instant gym access upon invite acceptance</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </>
              )}

              <Separator />

              <div className="space-y-2">
                <h4 className="text-sm font-medium text-black">Tips</h4>
                <ul className="list-disc space-y-1 pl-5 text-sm text-black">
                  <li>Double-check the email before sending the invite.</li>
                  {enablePrePopulation ? (
                    <>
                      <li>Pre-population creates active subscription immediately.</li>
                      <li>Ensure payment details are accurate for record-keeping.</li>
                    </>
                  ) : (
                    <>
                      <li>Assigning a plan now saves time later.</li>
                      <li>Role can be changed anytime from the member's profile.</li>
                    </>
                  )}
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}