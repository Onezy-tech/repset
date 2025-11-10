"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { api } from "@/trpc";
import { FileJson, FileSpreadsheet, Filter, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";

interface AttendanceReportProps {
    gymId: string;
}

export default function AttendanceReport({ gymId }: AttendanceReportProps) {
    // Date range state
    const defaultStartDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10)!;
    const defaultEndDate = new Date().toISOString().substring(0, 10)!;

    const [startDate, setStartDate] = useState<string>(defaultStartDate);
    const [endDate, setEndDate] = useState<string>(defaultEndDate);

    // Filter state
    const [selectedQRCode, setSelectedQRCode] = useState<string>("all");
    const [userTypeFilter, setUserTypeFilter] = useState<"member" | "staff" | "all">("all");

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 20;

    // Export state
    const [isExporting, setIsExporting] = useState(false);

    // Get date range for queries
    const dateRange = useMemo(() => ({
        start: new Date(startDate),
        end: new Date(endDate),
    }), [startDate, endDate]);

    // Fetch QR codes for filter dropdown
    const { data: qrCodes } = api.admin.qrAttendance.listQRCodes.useQuery({
        gymId,
    });

    // Fetch attendance report
    const { data: reportData, isLoading } = api.admin.qrAttendance.getAttendanceReport.useQuery({
        gymId,
        dateRange,
        filters: {
            qrCodeId: selectedQRCode !== "all" ? selectedQRCode : undefined,
            userType: userTypeFilter,
        },
    });

    // Export mutation
    const exportMutation = api.admin.qrAttendance.exportAttendance.useMutation({
        onSuccess: (data) => {
            // Create a blob and download
            const blob = new Blob([data.data], {
                type: data.format === "csv" ? "text/csv" : "application/json",
            });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = data.filename;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            setIsExporting(false);
        },
        onError: () => {
            setIsExporting(false);
        },
    });

    // Handle export
    const handleExport = (format: "csv" | "json") => {
        setIsExporting(true);
        exportMutation.mutate({
            gymId,
            dateRange,
            format,
            userType: userTypeFilter,
        });
    };

    // Combine and paginate attendance records
    const paginatedRecords = useMemo(() => {
        if (!reportData?.detailedRecords) {
            return {
                records: [],
                total: 0,
                totalPages: 0,
            };
        }

        const allRecords = [
            ...(reportData.detailedRecords.members || []),
            ...(reportData.detailedRecords.staff || []),
        ];

        // Sort by date (most recent first)
        allRecords.sort((a, b) => {
            const dateA = a.type === "member" ? new Date(a.checkInAt) : new Date(a.date);
            const dateB = b.type === "member" ? new Date(b.checkInAt) : new Date(b.date);
            return dateB.getTime() - dateA.getTime();
        });

        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;

        return {
            records: allRecords.slice(startIndex, endIndex),
            total: allRecords.length,
            totalPages: Math.ceil(allRecords.length / itemsPerPage),
        };
    }, [reportData, currentPage]);

    // Format date and time
    const formatDateTime = (date: Date | string) => {
        const d = new Date(date);
        return d.toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    // Format time only
    const formatTime = (date: Date | string | null) => {
        if (!date) return "-";
        const d = new Date(date);
        return d.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    return (
        <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Filter className="h-5 w-5" />
                    Attendance Report
                </CardTitle>
                <CardDescription className="text-slate-400">
                    View and export detailed attendance records with filters
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Filters Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Start Date */}
                    <div className="space-y-2">
                        <Label htmlFor="start-date" className="text-slate-300">
                            Start Date
                        </Label>
                        <Input
                            id="start-date"
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="bg-slate-900 border-slate-700 text-white"
                        />
                    </div>

                    {/* End Date */}
                    <div className="space-y-2">
                        <Label htmlFor="end-date" className="text-slate-300">
                            End Date
                        </Label>
                        <Input
                            id="end-date"
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="bg-slate-900 border-slate-700 text-white"
                        />
                    </div>

                    {/* QR Code Filter */}
                    <div className="space-y-2">
                        <Label htmlFor="qr-code" className="text-slate-300">
                            QR Code
                        </Label>
                        <Select value={selectedQRCode} onValueChange={setSelectedQRCode}>
                            <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                                <SelectValue placeholder="All QR Codes" />
                            </SelectTrigger>
                            <SelectContent className="bg-slate-900 border-slate-700">
                                <SelectItem value="all" className="text-white">
                                    All QR Codes
                                </SelectItem>
                                {qrCodes?.map((qr) => (
                                    <SelectItem key={qr.id} value={qr.id} className="text-white">
                                        {qr.name || qr.code}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* User Type Filter */}
                    <div className="space-y-2">
                        <Label htmlFor="user-type" className="text-slate-300">
                            User Type
                        </Label>
                        <Select
                            value={userTypeFilter}
                            onValueChange={(value) => setUserTypeFilter(value as "member" | "staff" | "all")}
                        >
                            <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                                <SelectValue placeholder="All Users" />
                            </SelectTrigger>
                            <SelectContent className="bg-slate-900 border-slate-700">
                                <SelectItem value="all" className="text-white">
                                    All Users
                                </SelectItem>
                                <SelectItem value="member" className="text-white">
                                    Members Only
                                </SelectItem>
                                <SelectItem value="staff" className="text-white">
                                    Staff Only
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* Export Buttons */}
                <div className="flex items-center gap-3">
                    <Button
                        onClick={() => handleExport("csv")}
                        disabled={isExporting || isLoading}
                        variant="outline"
                        className="bg-slate-900 border-slate-700 text-white hover:bg-slate-800"
                    >
                        {isExporting ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                            <FileSpreadsheet className="h-4 w-4 mr-2" />
                        )}
                        Export CSV
                    </Button>
                    <Button
                        onClick={() => handleExport("json")}
                        disabled={isExporting || isLoading}
                        variant="outline"
                        className="bg-slate-900 border-slate-700 text-white hover:bg-slate-800"
                    >
                        {isExporting ? (
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                            <FileJson className="h-4 w-4 mr-2" />
                        )}
                        Export JSON
                    </Button>
                </div>

                {/* Attendance Table */}
                {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-red-500" />
                    </div>
                ) : paginatedRecords.records.length > 0 ? (
                    <>
                        <div className="rounded-md border border-slate-700 overflow-hidden">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-slate-900 hover:bg-slate-900">
                                        <TableHead className="text-slate-300">User</TableHead>
                                        <TableHead className="text-slate-300">Type</TableHead>
                                        <TableHead className="text-slate-300">Date</TableHead>
                                        <TableHead className="text-slate-300">Check In</TableHead>
                                        <TableHead className="text-slate-300">Check Out</TableHead>
                                        <TableHead className="text-slate-300">QR Code</TableHead>
                                        <TableHead className="text-slate-300">Hours</TableHead>
                                        <TableHead className="text-slate-300">Overtime</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {paginatedRecords.records.map((record: any) => {
                                        const isMember = record.type === "member";
                                        const userName = isMember
                                            ? record.user?.name || "Unknown"
                                            : record.staff?.user?.name || "Unknown";
                                        const userEmail = isMember
                                            ? record.user?.email
                                            : record.staff?.user?.email;

                                        return (
                                            <TableRow
                                                key={record.id}
                                                className="bg-slate-800 hover:bg-slate-750 border-slate-700"
                                            >
                                                <TableCell className="text-white">
                                                    <div>
                                                        <div className="font-medium">{userName}</div>
                                                        <div className="text-xs text-slate-400">{userEmail}</div>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge
                                                        variant={isMember ? "default" : "secondary"}
                                                        className={
                                                            isMember
                                                                ? "bg-blue-500/20 text-blue-400 border-blue-500/30"
                                                                : "bg-purple-500/20 text-purple-400 border-purple-500/30"
                                                        }
                                                    >
                                                        {isMember ? "Member" : "Staff"}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-slate-300">
                                                    {new Date(isMember ? record.checkInAt : record.date).toLocaleDateString(
                                                        "en-US",
                                                        {
                                                            month: "short",
                                                            day: "numeric",
                                                            year: "numeric",
                                                        }
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-slate-300">
                                                    {formatTime(isMember ? record.checkInAt : record.checkInTime)}
                                                </TableCell>
                                                <TableCell className="text-slate-300">
                                                    {formatTime(isMember ? record.checkOutAt : record.checkOutTime)}
                                                </TableCell>
                                                <TableCell className="text-slate-300">
                                                    {record.qrCode?.name || "-"}
                                                </TableCell>
                                                <TableCell className="text-slate-300">
                                                    {!isMember && record.totalHours
                                                        ? `${record.totalHours.toFixed(1)}h`
                                                        : "-"}
                                                </TableCell>
                                                <TableCell className="text-slate-300">
                                                    {!isMember && record.overtimeHours > 0 ? (
                                                        <span className="text-orange-400 font-medium">
                                                            {record.overtimeHours.toFixed(1)}h
                                                        </span>
                                                    ) : (
                                                        "-"
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Pagination */}
                        {paginatedRecords.totalPages > 1 && (
                            <div className="flex items-center justify-between">
                                <div className="text-sm text-slate-400">
                                    Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                                    {Math.min(currentPage * itemsPerPage, paginatedRecords.total)} of{" "}
                                    {paginatedRecords.total} records
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                        disabled={currentPage === 1}
                                        variant="outline"
                                        size="sm"
                                        className="bg-slate-900 border-slate-700 text-white hover:bg-slate-800"
                                    >
                                        Previous
                                    </Button>
                                    <div className="text-sm text-slate-300">
                                        Page {currentPage} of {paginatedRecords.totalPages}
                                    </div>
                                    <Button
                                        onClick={() => setCurrentPage((p) => Math.min(paginatedRecords.totalPages, p + 1))}
                                        disabled={currentPage === paginatedRecords.totalPages}
                                        variant="outline"
                                        size="sm"
                                        className="bg-slate-900 border-slate-700 text-white hover:bg-slate-800"
                                    >
                                        Next
                                    </Button>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="text-center py-12">
                        <div className="text-slate-400 mb-2">No attendance records found</div>
                        <div className="text-sm text-slate-500">
                            Try adjusting your filters or date range
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
