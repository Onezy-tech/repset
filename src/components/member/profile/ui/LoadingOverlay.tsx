import React from 'react';
import { OverlayLoader, SmallLoader } from '@/components/ui/UnifiedLoader';

interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
  className?: string;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isVisible,
  message = "Saving changes...",
  className = ''
}) => {
  if (!isVisible) return null;

  return (
    <OverlayLoader 
      customText={message}
      textType="saving"
      size="md"
      className={className}
      duration={0} // Don't auto-hide
    />
  );
};

export const SectionLoadingOverlay: React.FC<LoadingOverlayProps> = ({
  isVisible,
  message = "Loading...",
  className = ''
}) => {
  if (!isVisible) return null;

  return (
    <div className={`absolute inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center rounded-xl z-10 ${className}`}>
      <div className="bg-gradient-to-br from-gray-800/90 to-gray-900/90 backdrop-blur-lg rounded-lg p-4 border border-gray-700/50">
        <SmallLoader 
          size="sm"
          customText={message}
          showText={!!message}
          duration={0} // Don't auto-hide
        />
      </div>
    </div>
  );
};
