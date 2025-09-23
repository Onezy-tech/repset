import React from 'react';
import { SmallLoader } from '@/components/ui/UnifiedLoader';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  text?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ 
  size = 'md', 
  className = '',
  text 
}) => {
  // Map sizes to unified loader sizes
  const sizeMap = {
    sm: 'xs' as const,
    md: 'sm' as const,
    lg: 'md' as const
  };

  return (
    <SmallLoader 
      size={sizeMap[size]}
      customText={text}
      showText={!!text}
      className={className}
      duration={0} // Don't auto-hide
    />
  );
};

export const InlineLoadingSpinner: React.FC<{ className?: string }> = ({ className = '' }) => (
  <SmallLoader 
    size="xs"
    showText={false}
    className={`inline-block ${className}`}
    duration={0} // Don't auto-hide
  />
);
