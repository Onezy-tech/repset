'use client';

import { cn } from '@/lib/utils';
import React, { useState } from 'react';

interface CollapsibleProps {
  children: React.ReactNode | ((props: { isOpen: boolean; toggle: () => void }) => React.ReactNode);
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
  toggle: () => { },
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
        {typeof children === 'function' ? children({ isOpen, toggle }) : children}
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
  const [shouldRender, setShouldRender] = useState(isOpen);
  const contentRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
    }
  }, [isOpen]);

  React.useEffect(() => {
    const element = contentRef.current;
    if (!element) return;

    if (isOpen) {
      // Opening animation
      element.style.height = '0px';
      element.style.opacity = '0';
      element.style.overflow = 'hidden';

      // Force reflow
      element.offsetHeight;

      // Animate to full height
      element.style.transition = 'height 300ms cubic-bezier(0.4, 0, 0.2, 1), opacity 200ms cubic-bezier(0.4, 0, 0.2, 1)';
      element.style.height = `${element.scrollHeight}px`;
      element.style.opacity = '1';

      // Clean up after animation
      const cleanup = () => {
        element.style.height = 'auto';
        element.style.overflow = 'visible';
        element.removeEventListener('transitionend', cleanup);
      };
      element.addEventListener('transitionend', cleanup);
    } else {
      // Closing animation
      element.style.height = `${element.scrollHeight}px`;
      element.style.opacity = '1';
      element.style.overflow = 'hidden';

      // Force reflow
      element.offsetHeight;

      // Animate to zero height
      element.style.transition = 'height 250ms cubic-bezier(0.4, 0, 0.2, 1), opacity 150ms cubic-bezier(0.4, 0, 0.2, 1)';
      element.style.height = '0px';
      element.style.opacity = '0';

      // Remove from DOM after animation
      const cleanup = () => {
        setShouldRender(false);
        element.removeEventListener('transitionend', cleanup);
      };
      element.addEventListener('transitionend', cleanup);
    }
  }, [isOpen]);

  if (!shouldRender) return null;

  return (
    <div
      ref={contentRef}
      className={cn('overflow-hidden', className)}
      style={{
        willChange: 'height, opacity',
        transform: 'translateZ(0)' // Force hardware acceleration
      }}
    >
      {children}
    </div>
  );
};
