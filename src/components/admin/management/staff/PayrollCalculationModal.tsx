"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { api } from "@/trpc";
import {
    Calculator,
    Calendar,
    DollarSign,
    User
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { StaffStatus } from "../../../../types/staff-roles";

interface PayrollCalculationModalProps {
    gymId: string;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export function PayrollCalculationModal({
    gymId,
    isOpen,
    onClose,
    onSuccess
}: PayrollCalculationModalProps) {
    const [selectedStaffId, setSelectedStaffId] = useState("");
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);

    // Get active staff members
    const { data: staffMembers } = api.gym.enhancedStaff.getStaffProfiles.useQuery({
        gymId,
        filters: {
            status: [StaffStatus.ACTIVE]
        }
    }, {
        enabled: isOpen
    });

    // Calculate individual payroll mutation
    const calculatePayrollMutation = api.gym.enhancedStaff.calculateStaffPayroll.useMutation({
        onSuccess: () => {
            toast.success("Payroll calculated successfully");
            onSuccess();
        },
        onError: (error) => {
            toast.error(error.message);
        }
    });

    const handleCalculate = () => {
        if (!selectedStaffId) {
            toast.error("Please select a staff member");
            return;
        }

        calculatePayrollMutation.mutate({
            gymId,
            staffId: selectedStaffId,
            year: selectedYear,
            month: selectedMonth
        });
    };

    const handleClose = () => {
        setSelectedStaffId("");
        setSelectedYear(new Date().getFullYear());
        setSelectedMonth(new Date().getMonth() + 1);
        onClose();
    };

    const getMonthName = (month: number) => {
        return new Date(2024, month - 1).toLocaleDateString('en-US', { month: 'long' });
    };

    const selectedStaff = staffMembers?.data?.staff?.find(s => s.id === selectedStaffId);

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Calculator className="h-5 w-5" />
                        Calculate Individual Payroll
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Staff Selection */}
                    <div className="space-y-2">
                        <Label htmlFor="staff">Staff Member *</Label>
                        <Select value={selectedStaffId} onValueChange={setSelectedStaffId}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select staff member" />
                            </SelectTrigger>
                            <SelectContent>
                                {staffMembers?.data?.staff?.map((staff) => (
                                    <SelectItem key={staff.id} value={staff.id}>
                                        <div className="flex items-center gap-2">
                                            <User className="h-4 w-4" />
                                            <span>{staff.user?.name || staff.user?.email || 'Unknown User'}</span>
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Year Selection */}
                    <div className="space-y-2">
                        <Label htmlFor="year">Year *</Label>
                        <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map(year => (
                                    <SelectItem key={year} value={year.toString()}>
                                        {year}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Month Selection */}
                    <div className="space-y-2">
                        <Label htmlFor="month">Month *</Label>
                        <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                                    <SelectItem key={month} value={month.toString()}>
                                        <div className="flex items-center gap-2">
                                            <Calendar className="h-4 w-4" />
                                            <span>{getMonthName(month)}</span>
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Selected Staff Info */}
                    {selectedStaff && (
                        <Card className="bg-gray-50">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm">Selected Staff Information</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Name:</span>
                                        <span className="font-medium">{selectedStaff.user?.name || "Unknown"}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Email:</span>
                                        <span className="font-medium">{selectedStaff.user?.email || "Unknown"}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Role:</span>
                                        <span className="font-medium capitalize">
                                            {selectedStaff.roleType?.toLowerCase().replace('_', ' ') || 'N/A'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Status:</span>
                                        <span className="font-medium">{selectedStaff.status}</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Calculation Period Info */}
                    <Card className="bg-blue-50">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Calculation Period
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Period:</span>
                                    <span className="font-medium">{getMonthName(selectedMonth)} {selectedYear}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Start Date:</span>
                                    <span className="font-medium">
                                        {new Date(selectedYear, selectedMonth - 1, 1).toLocaleDateString()}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">End Date:</span>
                                    <span className="font-medium">
                                        {new Date(selectedYear, selectedMonth, 0).toLocaleDateString()}
                                    </span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Warning */}
                    <Card className="border-l-4 border-l-yellow-500 bg-yellow-50">
                        <CardContent className="pt-3 pb-3">
                            <div className="flex items-start gap-2">
                                <DollarSign className="h-4 w-4 text-yellow-600 mt-0.5" />
                                <div>
                                    <p className="text-sm font-medium text-yellow-800">
                                        Payroll Calculation
                                    </p>
                                    <p className="text-sm text-yellow-700">
                                        This will calculate payroll based on attendance records for the selected period.
                                        Ensure attendance data is complete and accurate.
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={handleClose}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleCalculate}
                        disabled={calculatePayrollMutation.isLoading || !selectedStaffId}
                    >
                        {calculatePayrollMutation.isLoading ? "Calculating..." : "Calculate Payroll"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}