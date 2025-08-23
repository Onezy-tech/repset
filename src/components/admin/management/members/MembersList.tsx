// app/admin/[id]/management/members/page.tsx  (or component path where used)
"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { ErrorDisplay } from "../gym/ErrorDisplay";
import { MemberType } from "@/types/types";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface MembersListProps {
  gymId: string;
  showAll?: boolean;
}

export default function MembersList({
  gymId,
  showAll = false,
}: MembersListProps) {
  const router = useRouter();
  const {
    data: gymResp,
    isLoading,
    error,
  } = api.gym.byId.getGymById.useQuery({ id: gymId });

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | string>("all");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const allMembers = useMemo<MemberType[]>(() => {
    if (!gymResp?.success || !gymResp.data) return [];

    interface MemberRole {
      userId: string | number;
      role: string;
      user: { name?: string; email: string };
      gymSubscription?: {
        plan: { name: string };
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

  const statusBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === "active")
      return (
        <Badge className="text-black" variant="outline">
          active
        </Badge>
      );
    if (s === "inactive") return <Badge variant="secondary">inactive</Badge>;
    if (s === "expired") return <Badge variant="destructive">expired</Badge>;
    return <Badge variant="secondary">{status}</Badge>;
  };

  return (
    <Card
      className={`rounded-xl shadow-lg bg-white overflow-hidden p-0 transform transition-all duration-500 ${
        mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
    >
      {/* Header */}
      <CardHeader className="bg-gray-800 text-white flex items-center justify-between p-4">
        <CardTitle className="text-lg">
          {showAll ? "All Members" : "Recent Members"}
        </CardTitle>

        <div className="flex items-center gap-3">
          {!showAll && (
            <Button
              asChild
              size="sm"
              variant="secondary"
              className="text-black"
            >
              <Link href={`/${gymId}/admin/management/members`}>
                View All
                <ChevronDown className="ml-1 h-4 w-4 rotate-180" />
              </Link>
            </Button>
          )}
          <Button
            asChild
            size="sm"
            variant="default"
            className="bg-red-600 hover:bg-red-700"
          >
            <Link href={`/${gymId}/admin/management/members/add`}>
              <Plus className="mr-2 h-4 w-4" />
              Invite Member
            </Link>
          </Button>
        </div>
      </CardHeader>

      {/* Content */}
      <CardContent className="p-0">
        {/* Filters */}
        {showAll && (
          <div className="p-4 flex flex-col sm:flex-row gap-4 border-b">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search members..."
                className="pl-9 text-black"
              />
            </div>

            <div className="relative">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="appearance-none w-full border rounded-md px-3 py-2 pr-8 text-black focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="expired">Expired</option>
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Join Date</TableHead>
                <TableHead>Last Check-In</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {display.map((member) => (
                <TableRow key={member.id} className="text-black">
                  <TableCell className="font-medium">
                    {member.name || "—"}
                  </TableCell>
                  <TableCell className="truncate max-w-[220px]">
                    {member.email}
                  </TableCell>
                  <TableCell>{member.plan || "—"}</TableCell>
                  <TableCell>{statusBadge(member.status)}</TableCell>
                  <TableCell>{member.joinDate}</TableCell>
                  <TableCell>{member.lastCheckIn}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        className="hover:text-red-600"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Link
                          href={`/${gymId}/admin/management/members/${member.id}`}
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        className="hover:text-red-600"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Link
                          href={`/${gymId}/admin/management/members/${member.id}/edit`}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="hover:text-red-600"
                        onClick={(e) => {
                          e.stopPropagation();
                          // TODO: open actions menu (More)
                        }}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {display.length === 0 && (
            <div className="text-center p-8 text-gray-500">
              No members found.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
