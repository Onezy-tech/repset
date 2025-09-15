"use client"

import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import * as React from "react";

interface CheckboxProps {
    checked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    disabled?: boolean;
    className?: string;
    id?: string;
}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
    ({ className, checked, onCheckedChange, disabled, id, ...props }, ref) => {
        return (
            <div className="relative">
                <input
                    type="checkbox"
                    ref={ref}
                    id={id}
                    checked={checked}
                    onChange={(e) => onCheckedChange?.(e.target.checked)}
                    disabled={disabled}
                    className="sr-only"
                    {...props}
                />
                <div
                    className={cn(
                        "peer h-4 w-4 shrink-0 rounded-sm border border-primary ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
                        checked ? "bg-primary text-primary-foreground" : "bg-background",
                        disabled && "cursor-not-allowed opacity-50",
                        className
                    )}
                    onClick={() => !disabled && onCheckedChange?.(!checked)}
                >
                    {checked && (
                        <div className="flex items-center justify-center text-current">
                            <Check className="h-4 w-4" />
                        </div>
                    )}
                </div>
            </div>
        )
    }
)
Checkbox.displayName = "Checkbox"

export { Checkbox };

