"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  Wifi, 
  WifiOff,
  Bell,
  BellOff,
  Clock,
  Activity
} from "lucide-react";

interface BridgeNotificationsProps {
  gymId: string;
  bridgeStatus?: string;
  lastHeartbeat?: string;
  onStatusChange?: (status: string) => void;
}

export default function BridgeNotifications({ 
  gymId, 
  bridgeStatus, 
  lastHeartbeat,
  onStatusChange 
}: BridgeNotificationsProps) {
  const [previousStatus, setPreviousStatus] = useState<string>("");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [connectionIssues, setConnectionIssues] = useState(false);

  // Check for status changes
  useEffect(() => {
    if (bridgeStatus && previousStatus && bridgeStatus !== previousStatus && notificationsEnabled) {
      const statusMessage = getStatusChangeMessage(previousStatus, bridgeStatus);
      const statusType = getStatusType(bridgeStatus);
      
      // Show toast notification
      if (statusType === 'success') {
        toast.success(statusMessage, {
          icon: <CheckCircle className="h-4 w-4" />,
          duration: 5000,
        });
      } else if (statusType === 'warning') {
        toast.warning(statusMessage, {
          icon: <AlertTriangle className="h-4 w-4" />,
          duration: 8000,
        });
      } else if (statusType === 'error') {
        toast.error(statusMessage, {
          icon: <XCircle className="h-4 w-4" />,
          duration: 10000,
        });
      }

      // Trigger callback
      onStatusChange?.(bridgeStatus);
    }
    
    setPreviousStatus(bridgeStatus || "");
  }, [bridgeStatus, previousStatus, notificationsEnabled, onStatusChange]);

  // Check for connection issues (no heartbeat for > 5 minutes)
  useEffect(() => {
    if (lastHeartbeat && bridgeStatus === 'active') {
      const lastHeartbeatTime = new Date(lastHeartbeat);
      const now = new Date();
      const timeDiff = now.getTime() - lastHeartbeatTime.getTime();
      const minutesDiff = timeDiff / (1000 * 60);

      if (minutesDiff > 5 && !connectionIssues) {
        setConnectionIssues(true);
        if (notificationsEnabled) {
          toast.error("Bridge connection issue detected", {
            description: `No heartbeat received for ${Math.floor(minutesDiff)} minutes`,
            icon: <WifiOff className="h-4 w-4" />,
            duration: 15000,
          });
        }
      } else if (minutesDiff <= 2 && connectionIssues) {
        setConnectionIssues(false);
        if (notificationsEnabled) {
          toast.success("Bridge connection restored", {
            icon: <Wifi className="h-4 w-4" />,
            duration: 5000,
          });
        }
      }
    }
  }, [lastHeartbeat, bridgeStatus, connectionIssues, notificationsEnabled]);

  const getStatusChangeMessage = (fromStatus: string, toStatus: string) => {
    switch (toStatus.toLowerCase()) {
      case 'active':
        return fromStatus === 'pending' 
          ? "🎉 Bridge connected successfully! Your gym is now online." 
          : "✅ Bridge is now active and responding.";
      case 'pending':
        return "⏳ Bridge deployment created. Install the bridge software to activate.";
      case 'offline':
        return "⚠️ Bridge has gone offline. Check your gym's internet connection.";
      case 'error':
        return "❌ Bridge encountered an error. Check the Management tab for details.";
      default:
        return `Bridge status changed to ${toStatus}`;
    }
  };

  const getStatusType = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'success';
      case 'pending': return 'info';
      case 'offline': return 'warning';
      case 'error': return 'error';
      default: return 'info';
    }
  };

  const getConnectionHealthMessage = () => {
    if (!lastHeartbeat) return null;

    const lastHeartbeatTime = new Date(lastHeartbeat);
    const now = new Date();
    const timeDiff = now.getTime() - lastHeartbeatTime.getTime();
    const minutesDiff = timeDiff / (1000 * 60);

    if (minutesDiff < 2) {
      return {
        type: 'healthy',
        message: 'Excellent connection - receiving real-time updates',
        icon: <Wifi className="h-4 w-4 text-green-400" />
      };
    } else if (minutesDiff < 5) {
      return {
        type: 'warning',
        message: `Last update ${Math.floor(minutesDiff)} minutes ago - connection may be slow`,
        icon: <Clock className="h-4 w-4 text-yellow-400" />
      };
    } else {
      return {
        type: 'error',
        message: `Connection issue - no updates for ${Math.floor(minutesDiff)} minutes`,
        icon: <WifiOff className="h-4 w-4 text-red-400" />
      };
    }
  };

  const connectionHealth = getConnectionHealthMessage();

  if (!bridgeStatus) return null;

  return (
    <div className="space-y-4">
      {/* Real-time Connection Status */}
      {connectionHealth && (
        <Alert 
          className={`
            ${connectionHealth.type === 'healthy' ? 'border-green-500/20 bg-green-500/10' : ''}
            ${connectionHealth.type === 'warning' ? 'border-yellow-500/20 bg-yellow-500/10' : ''}
            ${connectionHealth.type === 'error' ? 'border-red-500/20 bg-red-500/10' : ''}
          `}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {connectionHealth.icon}
              <AlertDescription>{connectionHealth.message}</AlertDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                Last: {new Date(lastHeartbeat!).toLocaleTimeString()}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setNotificationsEnabled(!notificationsEnabled)}
                className={notificationsEnabled ? "text-blue-400" : "text-gray-400"}
              >
                {notificationsEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        </Alert>
      )}

      {/* Status-specific guidance */}
      {bridgeStatus === 'pending' && (
        <Alert className="border-blue-500/20 bg-blue-500/10">
          <Activity className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-3">
              <p className="font-medium">Bridge deployment ready for installation</p>
              
              <div className="space-y-2 text-sm">
                <div>
                  <p className="font-semibold text-blue-400">🚀 If you haven't installed yet:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4 mt-1">
                    <li>Go to the Installation tab to get the setup command</li>
                    <li>Run it on your gym's Windows computer as Administrator</li>
                    <li>The new installer handles permissions and pairing automatically!</li>
                  </ul>
                </div>
                
                <div>
                  <p className="font-semibold text-yellow-400">⏳ If you already ran the installer:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4 mt-1">
                    <li>Wait 1-2 minutes for the bridge to connect automatically</li>
                    <li>Status will change to "ACTIVE" when connection is established</li>
                    <li>If still pending after 5 minutes, check Windows Event Viewer</li>
                    <li>Verify the bridge service is running in Windows Services</li>
                  </ul>
                </div>
                
                <div className="bg-blue-900/30 p-3 rounded border border-blue-500/30">
                  <p className="font-medium text-blue-300">✨ New & Improved!</p>
                  <p className="text-blue-200">
                    The latest installer automatically fixes common issues like database permissions 
                    and handles the pairing process with retries, making setup much more reliable.
                  </p>
                </div>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {connectionIssues && bridgeStatus === 'active' && (
        <Alert className="border-red-500/20 bg-red-500/10">
          <WifiOff className="h-4 w-4" />
          <AlertDescription>
            <div className="space-y-2">
              <p className="font-medium">Connection Issue Detected</p>
              <p className="text-sm">
                The bridge hasn't sent updates recently. This could mean:
              </p>
              <ul className="text-sm list-disc list-inside space-y-1">
                <li>Internet connection issue at your gym</li>
                <li>Bridge software stopped running</li>
                <li>Computer was restarted or shut down</li>
              </ul>
              <p className="text-sm">
                Check your gym's computer and internet connection, or use the Management tab to send a restart command.
              </p>
            </div>
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}