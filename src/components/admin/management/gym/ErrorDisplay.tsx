"use client";
import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

type Props = {
  error: any;
  title?: string;
  onRetry?: () => void;
  showRetry?: boolean;
};
export const ErrorDisplay: React.FC<Props> = ({
  error,
  title = "Oops! Something went wrong",
  onRetry,
  showRetry = true,
}) => {
  const msg = typeof error === "string" ? error : error?.message || "";
  return (
    <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center max-w-xl mx-auto">
      <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
      <h3 className="text-lg font-semibold text-red-900 mb-2">{title}</h3>
      <p className="text-red-800 mb-4">{msg}</p>
      <div className="flex justify-center gap-3">
        {showRetry && onRetry && (
          <button
            onClick={onRetry}
            className="inline-flex items-center bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
          >
            <RefreshCw className="w-4 h-4 mr-1" /> Try Again
          </button>
        )}
        <button
          onClick={() => (window.location.href = "/admin/dashboard")}
          className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200"
        >
          Go to Dashboard
        </button>
      </div>
    </div>
  );
};
