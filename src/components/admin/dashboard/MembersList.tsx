// app/admin/[id]/management/members/page.tsx  (or wherever MembersList is used)
"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Eye,
  Edit2,
  MoreVertical,
  Search,
  ChevronDown,
  Plus,
} from "lucide-react";
import { api } from "@/trpc";
import InlineLoader from "@/components/ui/InlineLoader";
import { ErrorDisplay } from "../management/gym/ErrorDisplay";
import { MemberType } from "@/types/types";

interface MembersListProps {
  gymId: string;
  showAll?: boolean;
}

export default function MembersList({
  gymId,
  showAll = false,
}: MembersListProps) {
  const {
    data: gymResp,
    isLoading,
    error,
  } = api.gym.byId.getGymById.useQuery({ id: gymId });

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | string>("all");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const allMembers = useMemo<MemberType[]>(() => {
    if (!gymResp?.success || !gymResp.data) return [];
    interface MemberRole {
      userId: string | number;
      role: string;
      user: {
        name?: string;
        email: string;
      };
      gymSubscription?: {
        plan: {
          name: string;
        };
        status?: string;
        startDate?: string | number | Date;
        nextBillingAt?: string | number | Date;
      };
    }

    interface GymRespData {
      userRoles: MemberRole[];
    }

    return (gymResp.data as GymRespData).userRoles
      .filter((r: MemberRole) => r.role === "MEMBER")
      .map((r: MemberRole) => ({
        id: Number(r.userId),
        name: r.user.name ?? "",
        email: r.user.email,
        plan: r.gymSubscription?.plan.name ?? "",
        status: (r.gymSubscription?.status ?? "ACTIVE").toLowerCase(),
        joinDate: new Date(
          r.gymSubscription?.startDate ?? Date.now()
        ).toLocaleDateString(),
        lastCheckIn: new Date(
          r.gymSubscription?.nextBillingAt ?? Date.now()
        ).toLocaleDateString(),
      }));
  }, [gymResp]);

  const filtered = useMemo(() => {
    return allMembers.filter((m) => {
      const matchesSearch =
        m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterStatus === "all" || m.status === filterStatus;
      return matchesSearch && matchesStatus;
    });
  }, [allMembers, searchTerm, filterStatus]);

  if (isLoading) return <InlineLoader />;
  if (error || !gymResp?.success) {
    return (
      <ErrorDisplay
        error={error ?? gymResp?.error ?? "Failed to load members"}
      />
    );
  }

  const display = showAll ? filtered : filtered.slice(0, 5);

  return (
    <div
      className={`bg-white rounded-lg shadow p-6 transform transition-all duration-500 ${
        isMounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 space-y-4 sm:space-y-0">
        <h2 className="text-xl font-bold text-gray-900">
          {showAll ? "All Members" : "Recent Members"}
        </h2>
        <div className="flex items-center space-x-4">
          {!showAll && (
            <Link
              href={`/admin/${gymId}/management/members`}
              className="text-sm text-red-600 hover:text-red-700 flex items-center"
            >
              View All <ChevronDown className="w-4 h-4 ml-1 rotate-180" />
            </Link>
          )}
          <Link
            href={`/admin/${gymId}/management/members/add`}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
          >
            <Plus className="w-4 h-4 mr-1" />
            Invite Member
          </Link>
        </div>
      </div>

      {/* Filters */}
      {showAll && (
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search members..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div className="relative">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="appearance-none w-full text-black border border-gray-300 rounded-lg px-4 py-2 pr-8 focus:outline-none focus:ring-2 focus:ring-red-500 cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="expired">Expired</option>
            </select>
            <ChevronDown className="w-5 h-5 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              {[
                "Name",
                "Email",
                "Plan",
                "Status",
                "Join Date",
                "Last Check-In",
                "Actions",
              ].map((col) => (
                <th
                  key={col}
                  className="px-4 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {display.map((member) => (
              <tr
                key={member.id}
                className="hover:bg-gray-50 transition-colors duration-150"
              >
                <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                  {member.name}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                  {member.email}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                  {member.plan}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span
                    className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      {
                        active: "bg-green-100 text-green-800",
                        inactive: "bg-yellow-100 text-yellow-800",
                        expired: "bg-red-100 text-red-800",
                      }[member.status]
                    }`}
                  >
                    {member.status}
                  </span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                  {member.joinDate}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                  {member.lastCheckIn}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600 flex space-x-2">
                  <Link
                    href={`/admin/${gymId}/management/members/${member.id}`}
                    className="p-1 hover:text-red-600"
                  >
                    <Eye className="w-5 h-5" />
                  </Link>
                  <Link
                    href={`/admin/${gymId}/management/members/${member.id}/edit`}
                    className="p-1 hover:text-red-600"
                  >
                    <Edit2 className="w-5 h-5" />
                  </Link>
                  <button className="p-1 hover:text-red-600">
                    <MoreVertical className="w-5 h-5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
