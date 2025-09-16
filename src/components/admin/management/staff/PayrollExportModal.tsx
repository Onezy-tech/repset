"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/trpc";
import { PayrollStatus } from "@/types/enhanced-staff";
import {
    Calendar,
    Download,
    FileSpreadsheet,
    FileText,
    Filter
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface PayrollExportModalProps {
    gymId: string;
    isOpen: boolean;
    onClose: () => void;
}

interface ExportFilters {
    status?: PayrollStatus[];
    staffIds?: string[];
    startDate?: string;
    endDate?: string;
}

interface ExportOptions {
    format: 'CSV' | 'PDF' | 'EXCEL';
    includeBreakdown: boolean;
    includeDeductions: boolean;
    includeAdjustments: boolean;
    includeSummary: boolean;
}

export function PayrollExportModal({
    gymId,
    isOpen,
    onClose
}: PayrollExportModalProps) {
    const [exportOptions, setExportOptions] = useState<ExportOptions>({
        format: 'CSV',
        includeBreakdown: true,
        includeDeductions: true,
        includeAdjustments: true,
        includeSummary: true
    });

    const [filters, setFilters] = useState<ExportFilters>({
        startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
        endDate: new Date().toISOString().split('T')[0]
    });

    const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([]);
    const [selectedStatuses, setSelectedStatuses] = useState<PayrollStatus[]>([]);

    // Get staff members for selection
    const { data: staffMembers } = api.gym.enhancedStaff.getStaffProfiles.useQuery({
        gymId,
        filters: {}
    }, {
        enabled: isOpen
    });

    // Get preview of records that will be exported
    // Note: Preview API only supports single staff/status, but export supports multiple
    const { data: previewData, isLoading: previewLoading } = api.gym.enhancedStaff.getPayrollRecordsEnhanced.useQuery({
        gymId,
        filters: {
            status: selectedStatuses.length > 0 ? selectedStatuses[0] : undefined,
            staffId: selectedStaffIds.length > 0 ? selectedStaffIds[0] : undefined,
            startDate: filters.startDate ? new Date(filters.startDate) : undefined,
            endDate: filters.endDate ? new Date(filters.endDate) : undefined
        },
        pagination: {
            page: 1,
            limit: 1000 // Get all records for export
        }
    }, {
        enabled: isOpen
    });

    // Export payroll mutation (we'll need to add this to the API)
    const exportPayrollMutation = api.gym.enhancedStaff.exportPayrollData.useMutation({
        onSuccess: (data) => {
            // Create download link
            const blob = new Blob([data.content], { type: data.mimeType });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = data.filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

            toast.success("Payroll data exported successfully");
            onClose();
        },
        onError: (error) => {
            toast.error(error.message);
        }
    });

    const handleExport = () => {
        exportPayrollMutation.mutate({
            gymId,
            filters: {
                status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
                staffIds: selectedStaffIds.length > 0 ? selectedStaffIds : undefined,
                startDate: filters.startDate ? new Date(filters.startDate) : undefined,
                endDate: filters.endDate ? new Date(filters.endDate) : undefined
            },
            options: exportOptions
        });
    };

    const handleStaffSelection = (staffId: string, checked: boolean) => {
        if (checked) {
            setSelectedStaffIds(prev => [...prev, staffId]);
        } else {
            setSelectedStaffIds(prev => prev.filter(id => id !== staffId));
        }
    };

    const handleStatusSelection = (status: PayrollStatus, checked: boolean) => {
        if (checked) {
            setSelectedStatuses(prev => [...prev, status]);
        } else {
            setSelectedStatuses(prev => prev.filter(s => s !== status));
        }
    };

    const handleSelectAllStaff = (checked: boolean) => {
        if (checked) {
            setSelectedStaffIds(staffMembers?.data?.staff?.map(s => s.id) || []);
        } else {
            setSelectedStaffIds([]);
        }
    };

    const handleSelectAllStatuses = (checked: boolean) => {
        if (checked) {
            setSelectedStatuses(Object.values(PayrollStatus));
        } else {
            setSelectedStatuses([]);
        }
    };

    const formatCount = (count: number) => {
        return count.toLocaleString();
    };

    const getFormatIcon = (format: string) => {
        switch (format) {
            case 'CSV':
                return <FileText className="h-4 w-4" />;
            case 'EXCEL':
                return <FileSpreadsheet className="h-4 w-4" />;
            case 'PDF':
                return <FileText className="h-4 w-4" />;
            default:
                return <Download className="h-4 w-4" />;
        }
    };

    const previewRecords = previewData?.data?.records || [];
    const totalRecords = previewRecords.length;
    const totalGrossPay = previewRecords.reduce((sum, record) => sum + (record.grossPay?.toNumber() || 0), 0);
    const totalNetPay = previewRecords.reduce((sum, record) => sum + (record.netPay?.toNumber() || 0), 0);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Download className="h-5 w-5" />
                        Export Payroll Data
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                    {/* Export Format */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium">Export Format</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-3 gap-4">
                                {(['CSV', 'EXCEL', 'PDF'] as const).map((format) => (
                                    <div
                                        key={format}
                                        className={`
                                            p-4 border rounded-lg cursor-pointer transition-colors
                                            ${exportOptions.format === format
                                                ? 'border-primary bg-primary/5'
                                                : 'border-gray-200 hover:border-gray-300'
                                            }
                                        `}
                                        onClick={() => setExportOptions(prev => ({ ...prev, format }))}
                                    >
                                        <div className="flex items-center gap-2 mb-2">
                                            {getFormatIcon(format)}
                                            <span className="font-medium">{format}</span>
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            {format === 'CSV' && 'Comma-separated values for spreadsheet applications'}
                                            {format === 'EXCEL' && 'Microsoft Excel format with formatting'}
                                            {format === 'PDF' && 'Formatted PDF document for printing'}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Date Range */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                                <Calendar className="h-4 w-4" />
                                Date Range
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="startDate">Start Date</Label>
                                    <Input
                                        id="startDate"
                                        type="date"
                                        value={filters.startDate || ""}
                                        onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="endDate">End Date</Label>
                                    <Input
                                        id="endDate"
                                        type="date"
                                        value={filters.endDate || ""}
                                        onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Staff Selection */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                                <Filter className="h-4 w-4" />
                                Staff Selection
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="selectAllStaff"
                                        checked={selectedStaffIds.length === (staffMembers?.data?.staff?.length || 0)}
                                        onCheckedChange={handleSelectAllStaff}
                                    />
                                    <Label htmlFor="selectAllStaff" className="font-medium">
                                        Select All Staff ({staffMembers?.data?.staff?.length || 0})
                                    </Label>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                                    {staffMembers?.data?.staff?.map((staff) => (
                                        <div key={staff.id} className="flex items-center space-x-2">
                                            <Checkbox
                                                id={`staff-${staff.id}`}
                                                checked={selectedStaffIds.includes(staff.id)}
                                                onCheckedChange={(checked: boolean) => handleStaffSelection(staff.id, checked)}
                                            />
                                            <Label htmlFor={`staff-${staff.id}`} className="text-sm">
                                                {staff.user?.name || staff.user?.email || 'Unknown User'}
                                            </Label>
                                        </div>
                                    ))}
                                </div>

                                {selectedStaffIds.length === 0 && (
                                    <p className="text-sm text-muted-foreground">
                                        No staff selected - all staff will be included
                                    </p>
                                )}
                                {selectedStaffIds.length > 1 && (
                                    <p className="text-sm text-blue-600">
                                        {selectedStaffIds.length} staff members selected for export. Preview shows data for the first selected member only.
                                    </p>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Status Selection */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium">Status Filter</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="selectAllStatuses"
                                        checked={selectedStatuses.length === Object.values(PayrollStatus).length}
                                        onCheckedChange={handleSelectAllStatuses}
                                    />
                                    <Label htmlFor="selectAllStatuses" className="font-medium">
                                        Select All Statuses
                                    </Label>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                    {Object.values(PayrollStatus).map((status) => (
                                        <div key={status} className="flex items-center space-x-2">
                                            <Checkbox
                                                id={`status-${status}`}
                                                checked={selectedStatuses.includes(status)}
                                                onCheckedChange={(checked: boolean) => handleStatusSelection(status, checked)}
                                            />
                                            <Label htmlFor={`status-${status}`} className="text-sm capitalize">
                                                {status.toLowerCase().replace('_', ' ')}
                                            </Label>
                                        </div>
                                    ))}
                                </div>

                                {selectedStatuses.length === 0 && (
                                    <p className="text-sm text-muted-foreground">
                                        No statuses selected - all statuses will be included
                                    </p>
                                )}
                                {selectedStatuses.length > 1 && (
                                    <p className="text-sm text-blue-600">
                                        {selectedStatuses.length} statuses selected for export. Preview shows data for the first selected status only.
                                    </p>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Export Options */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium">Export Options</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-3">
                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="includeBreakdown"
                                        checked={exportOptions.includeBreakdown}
                                        onCheckedChange={(checked: boolean) =>
                                            setExportOptions(prev => ({ ...prev, includeBreakdown: checked }))
                                        }
                                    />
                                    <Label htmlFor="includeBreakdown">Include pay breakdown details</Label>
                                </div>

                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="includeDeductions"
                                        checked={exportOptions.includeDeductions}
                                        onCheckedChange={(checked: boolean) =>
                                            setExportOptions(prev => ({ ...prev, includeDeductions: checked }))
                                        }
                                    />
                                    <Label htmlFor="includeDeductions">Include deduction details</Label>
                                </div>

                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="includeAdjustments"
                                        checked={exportOptions.includeAdjustments}
                                        onCheckedChange={(checked: boolean) =>
                                            setExportOptions(prev => ({ ...prev, includeAdjustments: checked }))
                                        }
                                    />
                                    <Label htmlFor="includeAdjustments">Include manual adjustments</Label>
                                </div>

                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="includeSummary"
                                        checked={exportOptions.includeSummary}
                                        onCheckedChange={(checked: boolean) =>
                                            setExportOptions(prev => ({ ...prev, includeSummary: checked }))
                                        }
                                    />
                                    <Label htmlFor="includeSummary">Include summary statistics</Label>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Preview */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-medium">Export Preview</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {previewLoading ? (
                                <div className="flex items-center justify-center h-16">
                                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="text-center">
                                        <div className="text-2xl font-bold">{formatCount(totalRecords)}</div>
                                        <p className="text-sm text-muted-foreground">Records to export</p>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-2xl font-bold">
                                            ${formatCount(totalGrossPay)}
                                        </div>
                                        <p className="text-sm text-muted-foreground">Total gross pay</p>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-green-600">
                                            ${formatCount(totalNetPay)}
                                        </div>
                                        <p className="text-sm text-muted-foreground">Total net pay</p>
                                    </div>
                                </div>
                            )}

                            {totalRecords === 0 && !previewLoading && (
                                <div className="text-center py-4">
                                    <p className="text-muted-foreground">
                                        No records match your current filters.
                                    </p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleExport}
                        disabled={exportPayrollMutation.isLoading || totalRecords === 0}
                        className="flex items-center gap-2"
                    >
                        {exportPayrollMutation.isLoading ? (
                            <>
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                Exporting...
                            </>
                        ) : (
                            <>
                                <Download className="h-4 w-4" />
                                Export {formatCount(totalRecords)} Records
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}