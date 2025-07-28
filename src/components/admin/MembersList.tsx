// components/admin/MembersList.tsx
"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Eye, Edit2, MoreVertical, Search, ChevronDown } from "lucide-react";

interface Member {
  id: number;
  name: string;
  email: string;
  plan: string;
  status: "active" | "inactive" | "expired";
  joinDate: string;
  lastCheckIn: string;
}

const SAMPLE_MEMBERS: Member[] = [
  {
    id: 1,
    name: "Sarah Johnson",
    email: "sarah.j@email.com",
    plan: "Premium",
    status: "active",
    joinDate: "2024-01-15",
    lastCheckIn: "2024-02-10",
  },
  {
    id: 2,
    name: "Mike Chen",
    email: "mike.chen@email.com",
    plan: "Basic",
    status: "active",
    joinDate: "2024-02-01",
    lastCheckIn: "2024-02-09",
  },
  {
    id: 3,
    name: "Emma Wilson",
    email: "emma.w@email.com",
    plan: "Premium",
    status: "active",
    joinDate: "2023-12-20",
    lastCheckIn: "2024-02-08",
  },
  {
    id: 4,
    name: "James Rodriguez",
    email: "james.r@email.com",
    plan: "Basic",
    status: "inactive",
    joinDate: "2024-01-10",
    lastCheckIn: "2024-01-25",
  },
  {
    id: 5,
    name: "Lisa Anderson",
    email: "lisa.a@email.com",
    plan: "VIP",
    status: "active",
    joinDate: "2023-11-05",
    lastCheckIn: "2024-02-10",
  },
  // …more
];

export default function MembersList({
  showAll = false,
}: {
  showAll?: boolean;
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | Member["status"]>(
    "all"
  );
  const [isMounted, setIsMounted] = useState(false);

  // simulate mount animation
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const filtered = useMemo(() => {
    return SAMPLE_MEMBERS.filter((m) => {
      const matchesSearch =
        m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.email.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterStatus === "all" || m.status === filterStatus;
      return matchesSearch && matchesStatus;
    });
  }, [searchTerm, filterStatus]);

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
        {!showAll && (
          <a
            href="/admin/members"
            className="text-sm text-red-600 hover:text-red-700 flex items-center"
          >
            View All <ChevronDown className="w-4 h-4 ml-1 rotate-180" />
          </a>
        )}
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
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="appearance-none w-full border border-gray-300 rounded-lg px-4 py-2 pr-8 focus:outline-none focus:ring-2 focus:ring-red-500 cursor-pointer"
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
                className="hover:bg-gray-50 transition-colors duration-150 cursor-pointer"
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
                      member.status === "active"
                        ? "bg-green-100 text-green-800"
                        : member.status === "inactive"
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-red-100 text-red-800"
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
                  <button className="p-1 hover:text-red-600">
                    <Eye className="w-5 h-5" />
                  </button>
                  <button className="p-1 hover:text-red-600">
                    <Edit2 className="w-5 h-5" />
                  </button>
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
