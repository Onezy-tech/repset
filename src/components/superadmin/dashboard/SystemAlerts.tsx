"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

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

export default function SystemAlerts({ alerts }: SystemAlertsProps) {
  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "warning":
        return "ri-alert-line text-yellow-500";
      case "error":
        return "ri-error-warning-line text-red-500";
      default:
        return "ri-information-line text-blue-500";
    }
  };

  const getBadgeVariant = (severity: string) => {
    switch (severity) {
      case "warning":
        return "secondary";
      case "error":
        return "destructive";
      default:
        return "outline";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <i className="ri-shield-line mr-2 text-purple-600"></i>
          System Alerts
          {alerts.length > 0 && (
            <Badge variant="secondary" className="ml-2">
              {alerts.length}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <div className="text-center py-8">
            <i className="ri-shield-check-line text-4xl text-green-500 mb-2"></i>
            <p className="text-gray-500">No active system alerts</p>
            <p className="text-sm text-gray-400">All systems are operating normally</p>
          </div>
        ) : (
          <div className="space-y-4">
            {alerts.map((alert) => (
              <div key={alert.id} className="flex items-start space-x-3 p-4 rounded-lg border border-l-4 border-l-gray-300 hover:bg-gray-50 transition-colors">
                <i className={`${getSeverityIcon(alert.severity)} text-lg mt-0.5`}></i>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-medium text-gray-900">{alert.title}</h4>
                  <p className="text-sm text-gray-600 mt-1">{alert.description}</p>
                  <p className="text-xs text-gray-500 mt-2">{alert.timestamp}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant={getBadgeVariant(alert.severity)}>
                    {alert.severity}
                  </Badge>
                  <button className="text-gray-400 hover:text-gray-600">
                    <i className="ri-close-line"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
