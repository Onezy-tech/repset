'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';

interface CollapsibleProps {
  children: React.ReactNode;
  className?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

interface CollapsibleTriggerProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  asChild?: boolean;
}

interface CollapsibleContentProps {
  children: React.ReactNode;
  className?: string;
}

const CollapsibleContext = React.createContext<{
  isOpen: boolean;
  toggle: () => void;
}>({
  isOpen: false,
  toggle: () => {},
});

export const Collapsible: React.FC<CollapsibleProps> = ({ 
  children, 
  className, 
  open, 
  onOpenChange 
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;
  
  const toggle = () => {
    const newOpen = !isOpen;
    if (isControlled) {
      onOpenChange?.(newOpen);
    } else {
      setInternalOpen(newOpen);
    }
  };
  
  return (
    <CollapsibleContext.Provider value={{ isOpen, toggle }}>
      <div className={cn('', className)}>
        {children}
      </div>
    </CollapsibleContext.Provider>
  );
};

export const CollapsibleTrigger: React.FC<CollapsibleTriggerProps> = ({ 
  children, 
  className, 
  onClick,
  asChild = false
}) => {
  const { toggle } = React.useContext(CollapsibleContext);
  
  if (asChild) {
    return React.cloneElement(children as React.ReactElement, {
      onClick: () => {
        toggle();
        onClick?.();
      }
    });
  }
  
  return (
    <button
      type="button"
      onClick={() => {
        toggle();
        onClick?.();
      }}
      className={cn('w-full text-left', className)}
    >
      {children}
    </button>
  );
};

export const CollapsibleContent: React.FC<CollapsibleContentProps> = ({ 
  children, 
  className 
}) => {
  const { isOpen } = React.useContext(CollapsibleContext);
  
  if (!isOpen) return null;
  
  return (
    <div className={cn('', className)}>
      {children}
    </div>
  );
};