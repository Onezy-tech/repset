"use client";
import React, { useRef } from "react";
import { X, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useState } from "react";

// List of default options
const DEFAULT_AMENITIES = [
  "Pool",
  "Sauna",
  "Free Weights",
  "Yoga",
  "Cardio",
  "Personal Training",
  "Parking",
];

type AmenitiesMultiInputProps = {
  value: string[];
  onChange: (value: string[]) => void;
};

export const AmenitiesMultiInput: React.FC<AmenitiesMultiInputProps> = ({
  value,
  onChange,
}) => {
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const available = DEFAULT_AMENITIES.filter((a) => !value.includes(a)).filter(
    (a) => a.toLowerCase().includes(input.trim().toLowerCase())
  );

  // Add amenity
  const handleAdd = (item: string) => {
    if (!item.trim() || value.includes(item)) return;
    onChange([...value, item]);
    setInput("");
    inputRef.current?.focus();
  };

  // Remove amenity
  const handleRemove = (item: string) => {
    onChange(value.filter((v) => v !== item));
  };

  // Enter key to add
  const onInputKeyDown = (e: React.KeyboardEvent) => {
    if (
      (e.key === "Enter" || e.key === ",") &&
      input.trim() &&
      !value.includes(input.trim())
    ) {
      e.preventDefault();
      handleAdd(input.trim());
    }
    if (e.key === "Backspace" && !input && value.length > 0) {
      handleRemove(value[value.length - 1]);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-2">
        {value.map((v) => (
          <span
            key={v}
            className="flex items-center bg-red-50 border border-red-300 px-2 py-1 rounded-full text-red-600 text-xs"
          >
            {v}
            <button
              type="button"
              className="ml-1 p-0.5 hover:bg-red-100 rounded-full"
              onClick={() => handleRemove(v)}
              tabIndex={-1}
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <Input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onInputKeyDown}
          placeholder="Add amenity or choose from list..."
          className="flex-1"
        />
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="px-2"
          onClick={() => handleAdd(input.trim())}
          disabled={!input.trim() || value.includes(input.trim())}
          aria-label="Add custom amenity"
        >
          <Plus className="w-4 h-4" />
        </Button>
      </div>
      {available.length > 0 && (
        <div className="flex flex-wrap mt-2 gap-2">
          {available.map((a) => (
            <button
              type="button"
              key={a}
              onClick={() => handleAdd(a)}
              className={cn(
                "text-xs border px-2 py-1 rounded-full hover:bg-orange-100 hover:border-orange-400 transition",
                "bg-orange-50 border-orange-200 text-orange-700"
              )}
            >
              {a}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
