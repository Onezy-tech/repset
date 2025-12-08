"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc";
import { Download, Printer, QrCode } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { toast } from "sonner";

interface QRCodeGeneratorProps {
    gymId: string;
    onSuccess?: () => void;
}

export function QRCodeGenerator({ gymId, onSuccess }: QRCodeGeneratorProps) {
    const [formData, setFormData] = useState({
        name: "",
        description: "",
    });
    const [generatedQRCode, setGeneratedQRCode] = useState<{
        qrCode: any;
        url: string;
        images: { pngDataUrl: string; svgDataUrl: string };
    } | null>(null);

    const utils = api.useUtils();

    const generateQRCodeMutation = api.admin.qrAttendance.generateQRCode.useMutation({
        onSuccess: (data) => {
            setGeneratedQRCode(data);
            toast.success("QR code generated successfully!");

            // Invalidate QR codes list to refresh
            utils.admin.qrAttendance.listQRCodes.invalidate({ gymId });

            // Call onSuccess callback if provided
            onSuccess?.();
        },
        onError: (error) => {
            toast.error(error.message || "Failed to generate QR code");
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        generateQRCodeMutation.mutate({
            gymId,
            name: formData.name || undefined,
            description: formData.description || undefined,
        });
    };

    const handleDownloadPNG = () => {
        if (!generatedQRCode) return;

        const link = document.createElement("a");
        link.href = generatedQRCode.images.pngDataUrl;
        link.download = `qr-code-${formData.name || "gym"}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("QR code downloaded as PNG");
    };

    const handleDownloadSVG = () => {
        if (!generatedQRCode) return;

        const link = document.createElement("a");
        link.href = generatedQRCode.images.svgDataUrl;
        link.download = `qr-code-${formData.name || "gym"}.svg`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("QR code downloaded as SVG");
    };

    const handlePrint = () => {
        if (!generatedQRCode) return;

        const printWindow = window.open("", "_blank");
        if (!printWindow) {
            toast.error("Please allow pop-ups to print");
            return;
        }

        printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print QR Code</title>
          <style>
            body {
              margin: 0;
              padding: 20px;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              font-family: system-ui, -apple-system, sans-serif;
            }
            .container {
              text-align: center;
              max-width: 600px;
            }
            h1 {
              margin-bottom: 10px;
              font-size: 24px;
            }
            p {
              margin-bottom: 20px;
              color: #666;
            }
            img {
              max-width: 400px;
              height: auto;
            }
            @media print {
              body {
                padding: 0;
              }
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>${formData.name || "Gym Check-in QR Code"}</h1>
            ${formData.description ? `<p>${formData.description}</p>` : ""}
            <img src="${generatedQRCode.images.pngDataUrl}" alt="QR Code" />
            <p style="margin-top: 20px; font-size: 14px;">Scan this QR code to check in</p>
          </div>
        </body>
      </html>
    `);
        printWindow.document.close();
        printWindow.focus();

        // Wait for image to load before printing
        setTimeout(() => {
            printWindow.print();
            printWindow.close();
        }, 250);

        toast.success("Opening print dialog");
    };

    const handleReset = () => {
        setFormData({ name: "", description: "" });
        setGeneratedQRCode(null);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <QrCode className="h-5 w-5" />
                    Generate QR Code
                </CardTitle>
                <CardDescription>
                    Create a new QR code for member and staff check-ins at this gym location
                </CardDescription>
            </CardHeader>
            <CardContent>
                {!generatedQRCode ? (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">
                                QR Code Name <span className="text-muted-foreground text-xs">(Optional)</span>
                            </Label>
                            <Input
                                id="name"
                                placeholder="e.g., Main Entrance, Side Door"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                disabled={generateQRCodeMutation.isPending}
                            />
                            <p className="text-xs text-muted-foreground">
                                Give this QR code a descriptive name to identify its location
                            </p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">
                                Description <span className="text-muted-foreground text-xs">(Optional)</span>
                            </Label>
                            <Textarea
                                id="description"
                                placeholder="e.g., QR code for main entrance check-in"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                disabled={generateQRCodeMutation.isPending}
                                rows={3}
                            />
                            <p className="text-xs text-muted-foreground">
                                Add additional details about this QR code
                            </p>
                        </div>

                        <Button
                            type="submit"
                            disabled={generateQRCodeMutation.isPending}
                            className="w-full"
                        >
                            {generateQRCodeMutation.isPending ? (
                                <>
                                    <span className="animate-spin mr-2">⏳</span>
                                    Generating...
                                </>
                            ) : (
                                <>
                                    <QrCode className="mr-2 h-4 w-4" />
                                    Generate QR Code
                                </>
                            )}
                        </Button>
                    </form>
                ) : (
                    <div className="space-y-6">
                        {/* QR Code Preview */}
                        <div className="flex flex-col items-center justify-center p-6 bg-white rounded-lg">
                            <Image
                                src={generatedQRCode.images.pngDataUrl}
                                alt="Generated QR Code"
                                width={300}
                                height={300}
                                className="rounded-lg"
                            />
                            {formData.name && (
                                <p className="mt-4 text-sm font-medium text-gray-900">
                                    {formData.name}
                                </p>
                            )}
                            {formData.description && (
                                <p className="mt-1 text-xs text-gray-600 text-center max-w-xs">
                                    {formData.description}
                                </p>
                            )}
                        </div>

                        {/* QR Code Info */}
                        <div className="space-y-2 p-4 bg-muted rounded-lg">
                            <div>
                                <Label className="text-xs text-muted-foreground">QR Code ID</Label>
                                <p className="text-sm font-mono">{generatedQRCode.qrCode.code}</p>
                            </div>
                            <div>
                                <Label className="text-xs text-muted-foreground">Check-in URL</Label>
                                <p className="text-xs font-mono break-all">{generatedQRCode.url}</p>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <Button
                                variant="outline"
                                onClick={handleDownloadPNG}
                                className="w-full"
                            >
                                <Download className="mr-2 h-4 w-4" />
                                Download PNG
                            </Button>
                            <Button
                                variant="outline"
                                onClick={handleDownloadSVG}
                                className="w-full"
                            >
                                <Download className="mr-2 h-4 w-4" />
                                Download SVG
                            </Button>
                            <Button
                                variant="outline"
                                onClick={handlePrint}
                                className="w-full"
                            >
                                <Printer className="mr-2 h-4 w-4" />
                                Print
                            </Button>
                        </div>

                        {/* Generate Another */}
                        <Button
                            variant="secondary"
                            onClick={handleReset}
                            className="w-full"
                        >
                            Generate Another QR Code
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
