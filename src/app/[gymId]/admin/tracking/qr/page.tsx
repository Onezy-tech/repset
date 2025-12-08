
import type { Metadata } from "next";
import { QRCodeGenerator } from "../../../../../components/admin/qr/QRCodeGenerator";
import { QRCodeList } from "../../../../../components/admin/qr/QRCodeList";

export const metadata: Metadata = {
    title: "QR Code Management | Admin",
    description: "Generate and manage QR codes for member and staff check-ins",
};

interface Props {
    params: Promise<{
        gymId: string;
    }>;
}

export default async function AdminQRCodesPage({ params }: Props) {
    const { gymId } = await params;

    return (
        <div className="container mx-auto py-6 space-y-8">
            {/* Page Header */}
            <div className="space-y-2">
                <h1 className="text-3xl font-bold tracking-tight">QR Code Management</h1>
                <p className="text-muted-foreground">
                    Generate and manage QR codes for member and staff check-ins at your gym
                </p>
            </div>

            {/* QR Code Generator Section */}
            <div className="grid gap-8 lg:grid-cols-2">
                <div className="lg:col-span-1">
                    <QRCodeGenerator gymId={gymId} />
                </div>

                {/* Info Card */}
                <div className="lg:col-span-1">
                    <div className="rounded-lg border bg-card p-6 space-y-4">
                        <h3 className="text-lg font-semibold">How QR Code Check-in Works</h3>
                        <div className="space-y-3 text-sm text-muted-foreground">
                            <div className="flex gap-3">
                                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                                    1
                                </div>
                                <div>
                                    <p className="font-medium text-foreground">Generate QR Code</p>
                                    <p>Create a unique QR code for your gym location</p>
                                </div>
                            </div>
                            <div className="flex gap-3">
                                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                                    2
                                </div>
                                <div>
                                    <p className="font-medium text-foreground">Display QR Code</p>
                                    <p>Print and place the QR code at your gym entrance</p>
                                </div>
                            </div>
                            <div className="flex gap-3">
                                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                                    3
                                </div>
                                <div>
                                    <p className="font-medium text-foreground">Members Scan</p>
                                    <p>
                                        Members and staff scan with any QR scanner (Google Lens,
                                        camera app)
                                    </p>
                                </div>
                            </div>
                            <div className="flex gap-3">
                                <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold">
                                    4
                                </div>
                                <div>
                                    <p className="font-medium text-foreground">Auto Check-in</p>
                                    <p>
                                        Attendance is automatically recorded with role-based handling
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t space-y-2">
                            <h4 className="text-sm font-semibold">Security Features</h4>
                            <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                                <li>Cryptographically signed QR codes</li>
                                <li>Duplicate check-in prevention (4 hours for members, same day for staff)</li>
                                <li>Active subscription verification for members</li>
                                <li>Staff profile validation</li>
                                <li>Deactivation capability for compromised codes</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            {/* QR Code List Section */}
            <div>
                <QRCodeList gymId={gymId} />
            </div>
        </div>
    );
}
