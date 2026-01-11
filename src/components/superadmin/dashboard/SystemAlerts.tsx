"use client";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";
import { AlertCircle, AlertTriangle, Info, Shield, ShieldCheck, X, XCircle } from "lucide-react";
import { useState } from "react";

interface SystemAlert {
    id: number;
    title: string;
    description: string;
    severity: "info" | "warning" | "error";
    timestamp: string;
}

interface SystemAlertsProps {
    alerts: SystemAlert[];
}

export default function SystemAlerts({ alerts: initialAlerts }: SystemAlertsProps) {
    const [alerts, setAlerts] = useState(initialAlerts);
    const [selectedAlert, setSelectedAlert] = useState<SystemAlert | null>(null);

    const getSeverityIcon = (severity: string) => {
        switch (severity) {
            case "warning":
                return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
            case "error":
                return <XCircle className="h-5 w-5 text-red-500" />;
            default:
                return <Info className="h-5 w-5 text-blue-500" />;
        }
    };

    const getBadgeConfig = (severity: string) => {
        switch (severity) {
            case "warning":
                return { variant: "outline" as const, className: "bg-yellow-100 text-yellow-800 border-yellow-300" };
            case "error":
                return { variant: "outline" as const, className: "bg-red-100 text-red-800 border-red-300" };
            default:
                return { variant: "outline" as const, className: "bg-blue-100 text-blue-800 border-blue-300" };
        }
    };

    const getBorderColor = (severity: string) => {
        switch (severity) {
            case "warning":
                return "border-l-yellow-500";
            case "error":
                return "border-l-red-500";
            default:
                return "border-l-blue-500";
        }
    };

    const handleDismissAlert = (alertId: number, e?: React.MouseEvent) => {
        e?.stopPropagation();
        setAlerts(prev => prev.filter(alert => alert.id !== alertId));
        if (selectedAlert?.id === alertId) {
            setSelectedAlert(null);
        }
    };

    const badgeConfig = selectedAlert ? getBadgeConfig(selectedAlert.severity) : null;

    return (
        <>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Shield className="h-5 w-5 text-red-500" />
                        System Alerts
                        {alerts.length > 0 && (
                            <Badge variant="secondary" className="ml-auto">
                                {alerts.length}
                            </Badge>
                        )}
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {alerts.length === 0 ? (
                        <div className="text-center py-8">
                            <ShieldCheck className="h-12 w-12 text-green-500 mx-auto mb-3" />
                            <p className="text-gray-300 font-medium">No active system alerts</p>
                            <p className="text-sm text-gray-500 mt-1">All systems are operating normally</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {alerts.map((alert, index) => (
                                <motion.div
                                    key={alert.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.3, delay: index * 0.05 }}
                                    onClick={() => setSelectedAlert(alert)}
                                    className={`flex items-start gap-3 p-4 rounded-lg bg-gradient-to-br from-gray-800/50 to-gray-900/50 border border-gray-800 border-l-4 ${getBorderColor(alert.severity)} hover:border-red-500/30 transition-all duration-200 cursor-pointer group`}
                                >
                                    <div className="mt-0.5 group-hover:scale-110 transition-transform duration-200">
                                        {getSeverityIcon(alert.severity)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="text-sm font-semibold text-white">{alert.title}</h4>
                                        <p className="text-sm text-gray-400 mt-1 line-clamp-2">{alert.description}</p>
                                        <p className="text-xs text-gray-500 mt-2">{alert.timestamp}</p>
                                    </div>
                                    <div className="flex items-center space-x-2 shrink-0">
                                        <Badge {...getBadgeConfig(alert.severity)}>
                                            {alert.severity}
                                        </Badge>
                                        <button
                                            onClick={(e) => handleDismissAlert(alert.id, e)}
                                            className="text-gray-500 hover:text-red-400 transition-colors p-1 rounded hover:bg-gray-800"
                                            title="Dismiss alert"
                                        >
                                            <X className="h-4 w-4" />
                                        </button>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Alert Details Modal */}
            <Dialog open={!!selectedAlert} onOpenChange={() => setSelectedAlert(null)}>
                <DialogContent className="sm:max-w-[550px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            {selectedAlert && getSeverityIcon(selectedAlert.severity)}
                            Alert Details
                        </DialogTitle>
                        <DialogDescription>
                            {selectedAlert?.timestamp}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        {/* Alert Info */}
                        <Alert>
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium">Title:</span>
                                        <span className="text-sm">{selectedAlert?.title}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium">Severity:</span>
                                        {selectedAlert && badgeConfig && (
                                            <Badge {...badgeConfig}>
                                                {selectedAlert.severity}
                                            </Badge>
                                        )}
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-medium">Alert ID:</span>
                                        <span className="text-sm font-mono">#{selectedAlert?.id}</span>
                                    </div>
                                </div>
                            </AlertDescription>
                        </Alert>

                        {/* Description */}
                        <div className="space-y-2">
                            <Label>Description</Label>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                {selectedAlert?.description}
                            </p>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setSelectedAlert(null)}
                        >
                            Close
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                if (selectedAlert) {
                                    handleDismissAlert(selectedAlert.id);
                                }
                            }}
                        >
                            <X className="mr-2 h-4 w-4" />
                            Dismiss Alert
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
