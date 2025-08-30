"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RefreshCw, AlertCircle, Clock } from "lucide-react";

interface BatchMessageStatusProps {
  sendingCount: number;
  failedCount: number;
  onRetryAll?: () => void;
}

export const BatchMessageStatus: React.FC<BatchMessageStatusProps> = ({
  sendingCount,
  failedCount,
  onRetryAll
}) => {
  if (sendingCount === 0 && failedCount === 0) {
    return null;
  }

  return (
    <div className="px-4 py-2 border-t bg-gray-50/50">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {sendingCount > 0 && (
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-blue-500 animate-pulse" />
              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                {sendingCount} sending
              </Badge>
            </div>
          )}
          
          {failedCount > 0 && (
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-red-500" />
              <Badge variant="destructive">
                {failedCount} failed
              </Badge>
            </div>
          )}
        </div>

        {failedCount > 0 && onRetryAll && (
          <Button
            size="sm"
            variant="outline"
            onClick={onRetryAll}
            className="text-red-600 border-red-600 hover:bg-red-50"
          >
            <RefreshCw className="w-3 h-3 mr-1" />
            Retry All
          </Button>
        )}
      </div>
    </div>
  );
};