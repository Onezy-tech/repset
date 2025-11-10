"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { api } from "@/trpc";
import { Calendar, Clock, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";

interface AttendanceHistoryProps {
    gymId?: string;
}

export default function AttendanceHistory({ gymId }: AttendanceHistoryProps) {
    // Date range state
    const defaultStartDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10)!;
    const defaultEndDate = new Date().toISOString().substring(0, 10)!;

    const [startDate, setStartDate] = useState(defaultStartDate);
    const [endDate, setEndDate] = useState(defaultEndDate);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 20;

    // Get date range for queries
    const dateRange = useMemo(() => ({
        start: new Date(startDate),
        end: new Date(endDate),
    }), [startDate, endDate]);

    // Fetch attendance history
    const { data: attendanceData, isLoading } = api.qrAttendance.getMyAttendance.useQuery({
        gymId: gymId ?? undefined,
        dateRange,
        limit: itemsPerPage,
        offset: (currentPage - 1) * itemsPerPage,
    });

    // Calculate pagination info
    const totalPages = useMemo(() => {
        if (!attendanceData?.total) return 0;
        return Math.ceil(attendanceData.total / itemsPerPage);
    }, [attendanceData?.total]);

    // Format date and time
    const formatDate = (date: Date | string) => {
        const d = new Date(date);
        return d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
        });
    };

    const formatTime = (date: Date | string | null) => {
        if (!date) return "-";
        const d = new Date(date);
        return d.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    // Calculate duration for members
    const calculateDuration = (checkIn: Date | string, checkOut: Date | string | null) => {
        if (!checkOut) return "-";
        const start = new Date(checkIn).getTime();
        const end = new Date(checkOut).getTime();
        const durationMs = end - start;
        const hours = Math.floor(durationMs / (1000 * 60 * 60));
        const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));

        if (hours > 0) {
            return `${hours}h ${minutes}m`;
        }
        return `${minutes}m`;
    };

    const userType = attendanceData?.userType || "member";
    const isMember = userType === "member";

    return (
        <Card className="bg-gradient-to-br from-gray-900/80 to-gray-800/80 backdrop-blur-xl border-gray-800/50">
            <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    Attendance History
                </CardTitle>
                <CardDescription className="text-gray-400">
                    View your past check-ins and attendance records
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                {/* Filters Section */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Start Date */}
                    <div className="space-y-2">
                        <Label htmlFor="start-date" className="text-gray-300">
                            Start Date
                        </Label>
                        <Input
                            id="start-date"
                            type="date"
                            value={startDate}
                            onChange={(e) => {
                                setStartDate(e.target.value);
                                setCurrentPage(1); // Reset to first page
                            }}
                            className="bg-gray-900/50 border-gray-700 text-white"
                        />
                    </div>

                    {/* End Date */}
                    <div className="space-y-2">
                        <Label htmlFor="end-date" className="text-gray-300">
                            End Date
                        </Label>
                        <Input
                            id="end-date"
                            type="date"
                            value={endDate}
                            onChange={(e) => {
                                setEndDate(e.target.value);
                                setCurrentPage(1); // Reset to first page
                            }}
                            className="bg-gray-900/50 border-gray-700 text-white"
                        />
                    </div>
                </div>

                {/* Attendance Table */}
                {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-red-500" />
                    </div>
                ) : attendanceData && attendanceData.records.length > 0 ? (
                    <>
                        <div className="rounded-md border border-gray-700 overflow-hidden">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-gray-900/50 hover:bg-gray-900/50 border-gray-700">
                                        <TableHead className="text-gray-300">Date</TableHead>
                                        <TableHead className="text-gray-300">Check In</TableHead>
                                        <TableHead className="text-gray-300">Check Out</TableHead>
                                        {isMember ? (
                                            <TableHead className="text-gray-300">Duration</TableHead>
                                        ) : (
                                            <>
                                                <TableHead className="text-gray-300">Total Hours</TableHead>
                                                <TableHead className="text-gray-300">Overtime</TableHead>
                                                <TableHead className="text-gray-300">Status</TableHead>
                                            </>
                                        )}
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {attendanceData.records.map((record: any) => {
                                        const recordDate = isMember ? record.checkInAt : record.date;
                                        const checkInTime = isMember ? record.checkInAt : record.checkInTime;
                                        const checkOutTime = isMember ? record.checkOutAt : record.checkOutTime;

                                        return (
                                            <TableRow
                                                key={record.id}
                                                className="bg-gray-800/50 hover:bg-gray-800 border-gray-700"
                                            >
                                                <TableCell className="text-white">
                                                    <div className="flex items-center gap-2">
                                                        <Calendar className="h-4 w-4 text-gray-400" />
                                                        {formatDate(recordDate)}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-gray-300">
                                                    <div className="flex items-center gap-2">
                                                        <Clock className="h-4 w-4 text-green-400" />
                                                        {formatTime(checkInTime)}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-gray-300">
                                                    <div className="flex items-center gap-2">
                                                        <Clock className="h-4 w-4 text-red-400" />
                                                        {formatTime(checkOutTime)}
                                                    </div>
                                                </TableCell>
                                                {isMember ? (
                                                    <TableCell className="text-gray-300">
                                                        {calculateDuration(checkInTime, checkOutTime)}
                                                    </TableCell>
                                                ) : (
                                                    <>
                                                        <TableCell className="text-gray-300">
                                                            {record.totalHours ? `${record.totalHours.toFixed(1)}h` : "-"}
                                                        </TableCell>
                                                        <TableCell>
                                                            {record.overtimeHours > 0 ? (
                                                                <span className="text-orange-400 font-medium">
                                                                    {record.overtimeHours.toFixed(1)}h
                                                                </span>
                                                            ) : (
                                                                <span className="text-gray-400">-</span>
                                                            )}
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge
                                                                variant={
                                                                    record.attendanceStatus === "PRESENT"
                                                                        ? "success"
                                                                        : record.attendanceStatus === "LATE"
                                                                            ? "default"
                                                                            : "secondary"
                                                                }
                                                                className={
                                                                    record.attendanceStatus === "PRESENT"
                                                                        ? "bg-green-500/20 text-green-400 border-green-500/30"
                                                                        : record.attendanceStatus === "LATE"
                                                                            ? "bg-orange-500/20 text-orange-400 border-orange-500/30"
                                                                            : "bg-gray-500/20 text-gray-400 border-gray-500/30"
                                                                }
                                                            >
                                                                {record.attendanceStatus}
                                                            </Badge>
                                                        </TableCell>
                                                    </>
                                                )}
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between">
                                <div className="text-sm text-gray-400">
                                    Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                                    {Math.min(currentPage * itemsPerPage, attendanceData.total)} of{" "}
                                    {attendanceData.total} records
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                        disabled={currentPage === 1}
                                        variant="outline"
                                        size="sm"
                                        className="bg-gray-900/50 border-gray-700 text-white hover:bg-gray-800"
                                    >
                                        Previous
                                    </Button>
                                    <div className="text-sm text-gray-300">
                                        Page {currentPage} of {totalPages}
                                    </div>
                                    <Button
                                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                        disabled={currentPage === totalPages}
                                        variant="outline"
                                        size="sm"
                                        className="bg-gray-900/50 border-gray-700 text-white hover:bg-gray-800"
                                    >
                                        Next
                                    </Button>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="text-center py-12">
                        <Calendar className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                        <div className="text-gray-400 mb-2">No attendance records found</div>
                        <div className="text-sm text-gray-500">
                            Try adjusting your date range or check back after your next visit
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
