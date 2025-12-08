"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { api } from "@/trpc";
import { AlertTriangle, Eye, List, Power, QrCode as QrCodeIcon } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { toast } from "sonner";

interface QRCodeListProps {
    gymId: string;
}

type QRCodeWithGym = {
    id: string;
    gymId: string;
    code: string;
    signature: string;
    name: string | null;
    description: string | null;
    isActive: boolean;
    scanCount: number;
    lastScannedAt: Date | null;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
    gym: {
        name: string;
    };
};

export function QRCodeList({ gymId }: QRCodeListProps) {
    const [selectedQRCode, setSelectedQRCode] = useState<QRCodeWithGym | null>(null);
    const [qrCodeToDeactivate, setQRCodeToDeactivate] = useState<QRCodeWithGym | null>(null);
    const [viewDetailsOpen, setViewDetailsOpen] = useState(false);
    const [deactivateDialogOpen, setDeactivateDialogOpen] = useState(false);
    const [qrCodeImage, setQrCodeImage] = useState<string | null>(null);

    const utils = api.useUtils();

    // Query to list QR codes
    const { data: qrCodes, isLoading } = api.admin.qrAttendance.listQRCodes.useQuery({
        gymId,
    });

    // Query to get QR code statistics (only when viewing details)
    const { data: qrCodeStats, isLoading: isLoadingStats } = api.admin.qrAttendance.getQRCodeStats.useQuery(
        {
            qrCodeId: selectedQRCode?.id || "",
        },
        {
            enabled: !!selectedQRCode && viewDetailsOpen,
        }
    );

    // Mutation to deactivate QR code
    const deactivateQRCodeMutation = api.admin.qrAttendance.deactivateQRCode.useMutation({
        onSuccess: () => {
            toast.success("QR code deactivated successfully");
            setDeactivateDialogOpen(false);
            setQRCodeToDeactivate(null);
            // Invalidate the list to refresh
            utils.admin.qrAttendance.listQRCodes.invalidate({ gymId });
        },
        onError: (error) => {
            toast.error(error.message || "Failed to deactivate QR code");
        },
    });

    // Generate QR code URL for viewing
    const generateQRCodeUrl = (qrCode: QRCodeWithGym) => {
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        return `${baseUrl}/qr/check-in?c=${qrCode.code}&s=${qrCode.signature}&g=${qrCode.gymId}`;
    };

    const handleViewDetails = (qrCode: QRCodeWithGym) => {
        console.log("View details clicked for QR code:", qrCode.name);
        setSelectedQRCode(qrCode);
        setViewDetailsOpen(true);
        setQrCodeImage(null); // Reset image when opening new QR code
        console.log("Dialog should be open now, viewDetailsOpen:", true);
    };

    // Generate QR code image when selectedQRCode changes
    useEffect(() => {
        if (selectedQRCode && viewDetailsOpen) {
            const url = generateQRCodeUrl(selectedQRCode);
            console.log("Generating QR code for URL:", url);

            QRCode.toDataURL(url, {
                width: 300,
                margin: 2,
                color: {
                    dark: "#000000",
                    light: "#FFFFFF",
                },
                errorCorrectionLevel: 'M',
            })
                .then((dataUrl: string) => {
                    console.log("QR code generated successfully");
                    setQrCodeImage(dataUrl);
                })
                .catch((err: Error) => {
                    console.error("Error generating QR code:", err);
                    toast.error("Failed to generate QR code image: " + err.message);
                });
        } else {
            // Reset image when dialog closes
            setQrCodeImage(null);
        }
    }, [selectedQRCode, viewDetailsOpen]);

    const handleDeactivateClick = (qrCode: QRCodeWithGym) => {
        setQRCodeToDeactivate(qrCode);
        setDeactivateDialogOpen(true);
    };

    const handleConfirmDeactivate = () => {
        if (!qrCodeToDeactivate) return;

        deactivateQRCodeMutation.mutate({
            qrCodeId: qrCodeToDeactivate.id,
        });
    };

    const formatDate = (date: Date) => {
        return new Date(date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <List className="h-5 w-5" />
                        QR Codes
                    </CardTitle>
                    <CardDescription>Loading QR codes...</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center justify-center py-8">
                        <div className="animate-spin text-2xl">⏳</div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (!qrCodes || qrCodes.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <List className="h-5 w-5" />
                        QR Codes
                    </CardTitle>
                    <CardDescription>Manage QR codes for this gym location</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                        <QrCodeIcon className="h-12 w-12 text-muted-foreground mb-4" />
                        <p className="text-sm text-muted-foreground">
                            No QR codes generated yet. Create your first QR code above.
                        </p>
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <List className="h-5 w-5" />
                        QR Codes
                    </CardTitle>
                    <CardDescription>
                        Manage QR codes for this gym location ({qrCodes.length} total)
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Scans</TableHead>
                                <TableHead>Last Scanned</TableHead>
                                <TableHead>Created</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {qrCodes.map((qrCode) => (
                                <TableRow key={qrCode.id}>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="font-medium">
                                                {qrCode.name || "Unnamed QR Code"}
                                            </span>
                                            {qrCode.description && (
                                                <span className="text-xs text-muted-foreground">
                                                    {qrCode.description}
                                                </span>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {qrCode.isActive ? (
                                            <Badge variant="success">Active</Badge>
                                        ) : (
                                            <Badge variant="destructive">Inactive</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <span className="font-mono text-sm">
                                            {qrCode.scanCount.toLocaleString()}
                                        </span>
                                    </TableCell>
                                    <TableCell>
                                        {qrCode.lastScannedAt ? (
                                            <span className="text-sm">
                                                {formatDate(qrCode.lastScannedAt)}
                                            </span>
                                        ) : (
                                            <span className="text-sm text-muted-foreground">
                                                Never
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <span className="text-sm">
                                            {formatDate(qrCode.createdAt)}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleViewDetails(qrCode)}
                                            >
                                                <Eye className="h-4 w-4 mr-1" />
                                                View
                                            </Button>
                                            {qrCode.isActive && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleDeactivateClick(qrCode)}
                                                >
                                                    <Power className="h-4 w-4 mr-1" />
                                                    Deactivate
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* View Details Modal */}
            <Dialog open={viewDetailsOpen} onOpenChange={(open) => {
                console.log("Dialog onOpenChange called with:", open);
                setViewDetailsOpen(open);
            }}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>QR Code Details</DialogTitle>
                        <DialogDescription>
                            View QR code information and usage statistics
                        </DialogDescription>
                    </DialogHeader>

                    {selectedQRCode && (
                        <div className="space-y-6">
                            {/* QR Code Preview */}
                            <div className="flex flex-col items-center justify-center p-6 bg-white rounded-lg border">
                                <div className="w-[300px] h-[300px] relative bg-white flex items-center justify-center">
                                    {qrCodeImage ? (
                                        <img
                                            src={qrCodeImage}
                                            alt="QR Code"
                                            width={300}
                                            height={300}
                                            className="rounded-lg"
                                            style={{ maxWidth: '100%', height: 'auto' }}
                                        />
                                    ) : (
                                        <div className="text-center">
                                            <div className="animate-spin text-2xl mb-2">⏳</div>
                                            <p className="text-xs text-muted-foreground">
                                                Generating QR Code...
                                            </p>
                                        </div>
                                    )}
                                </div>
                                {selectedQRCode.name && (
                                    <p className="mt-4 text-sm font-medium text-gray-900">
                                        {selectedQRCode.name}
                                    </p>
                                )}
                                {selectedQRCode.description && (
                                    <p className="mt-1 text-xs text-gray-600 text-center max-w-xs">
                                        {selectedQRCode.description}
                                    </p>
                                )}
                            </div>

                            {/* QR Code Information */}
                            <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-xs text-muted-foreground">Status</p>
                                        <div className="mt-1">
                                            {selectedQRCode.isActive ? (
                                                <Badge variant="success">Active</Badge>
                                            ) : (
                                                <Badge variant="destructive">Inactive</Badge>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Total Scans</p>
                                        <p className="text-sm font-medium mt-1">
                                            {selectedQRCode.scanCount.toLocaleString()}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <p className="text-xs text-muted-foreground">QR Code ID</p>
                                    <p className="text-sm font-mono mt-1 break-all">
                                        {selectedQRCode.code}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs text-muted-foreground">Check-in URL</p>
                                    <p className="text-xs font-mono mt-1 break-all bg-muted p-2 rounded">
                                        {generateQRCodeUrl(selectedQRCode)}
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-xs text-muted-foreground">Created</p>
                                        <p className="text-sm mt-1">
                                            {formatDate(selectedQRCode.createdAt)}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">Last Scanned</p>
                                        <p className="text-sm mt-1">
                                            {selectedQRCode.lastScannedAt
                                                ? formatDate(selectedQRCode.lastScannedAt)
                                                : "Never"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Statistics */}
                            {isLoadingStats ? (
                                <div className="flex items-center justify-center py-4">
                                    <div className="animate-spin text-xl">⏳</div>
                                    <span className="ml-2 text-sm text-muted-foreground">
                                        Loading statistics...
                                    </span>
                                </div>
                            ) : qrCodeStats ? (
                                <div className="space-y-3 border-t pt-4">
                                    <h4 className="text-sm font-medium">Usage Statistics</h4>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-muted p-3 rounded-lg">
                                            <p className="text-xs text-muted-foreground">
                                                Total Scans
                                            </p>
                                            <p className="text-lg font-semibold mt-1">
                                                {qrCodeStats.totalScans}
                                            </p>
                                        </div>
                                        <div className="bg-muted p-3 rounded-lg">
                                            <p className="text-xs text-muted-foreground">
                                                Unique Users
                                            </p>
                                            <p className="text-lg font-semibold mt-1">
                                                {qrCodeStats.uniqueUsers}
                                            </p>
                                        </div>
                                    </div>
                                    {qrCodeStats.scansByUser.length > 0 && (
                                        <div className="mt-4">
                                            <h5 className="text-xs font-medium text-muted-foreground mb-2">
                                                Top Users
                                            </h5>
                                            <div className="space-y-2">
                                                {qrCodeStats.scansByUser.slice(0, 5).map((user) => (
                                                    <div
                                                        key={user.userId}
                                                        className="flex justify-between items-center text-sm"
                                                    >
                                                        <span>{user.userName}</span>
                                                        <Badge variant="secondary">
                                                            {user.scanCount} scans
                                                        </Badge>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : null}
                        </div>
                    )}

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setViewDetailsOpen(false)}>
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Deactivate Confirmation Dialog */}
            <Dialog open={deactivateDialogOpen} onOpenChange={setDeactivateDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-destructive" />
                            Deactivate QR Code
                        </DialogTitle>
                        <DialogDescription>
                            Are you sure you want to deactivate this QR code? Users will no longer
                            be able to check in using this code.
                        </DialogDescription>
                    </DialogHeader>

                    {qrCodeToDeactivate && (
                        <div className="space-y-2 py-4">
                            <div>
                                <p className="text-sm font-medium">
                                    {qrCodeToDeactivate.name || "Unnamed QR Code"}
                                </p>
                                {qrCodeToDeactivate.description && (
                                    <p className="text-xs text-muted-foreground">
                                        {qrCodeToDeactivate.description}
                                    </p>
                                )}
                            </div>
                            <div className="text-xs text-muted-foreground">
                                <p>Total scans: {qrCodeToDeactivate.scanCount}</p>
                                <p>Code: {qrCodeToDeactivate.code}</p>
                            </div>
                        </div>
                    )}

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setDeactivateDialogOpen(false)}
                            disabled={deactivateQRCodeMutation.isPending}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleConfirmDeactivate}
                            disabled={deactivateQRCodeMutation.isPending}
                        >
                            {deactivateQRCodeMutation.isPending ? (
                                <>
                                    <span className="animate-spin mr-2">⏳</span>
                                    Deactivating...
                                </>
                            ) : (
                                "Deactivate"
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
