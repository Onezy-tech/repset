"use client";

import React, { useRef } from "react";
import { Button } from "@/components/ui/button";
import { ImagePlus, Trash2 } from "lucide-react";

type ImageObj = {
  url: string;
  order?: number;
  caption?: string;
};

type Props = {
  value: ImageObj[];
  onChange: (val: ImageObj[]) => void;
};

export function UploadImageInput({ value = [], onChange }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const newImgs: ImageObj[] = Array.from(files).map((file, i) => ({
      url: URL.createObjectURL(file),
      order: value.length + i,
    }));
    onChange([...(value || []), ...newImgs]);
  };

  const removeImage = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx));
  };

  return (
    <div>
      <div className="flex gap-2 flex-wrap mb-2">
        {value &&
          value.length > 0 &&
          value.map((img, idx) => (
            <div
              key={img.url}
              className="relative w-24 h-24 rounded-md overflow-hidden border "
            >
              <img
                src={img.url}
                alt={`Gym image ${idx + 1}`}
                className="w-full h-full object-cover"
              />
              <Button
                type="button"
                size="icon"
                variant="destructive"
                onClick={() => removeImage(idx)}
                className="absolute top-1 right-1 p-1 w-6 h-6"
                aria-label="Remove image"
              >
                <Trash2 size={16} />
              </Button>
            </div>
          ))}
        {/* Add Image Button */}
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          className="w-24 h-24 flex flex-col items-center justify-center gap-1 border-dashed border-2 border-gray-300 bg-white"
        >
          <ImagePlus size={32} />
          <span className="text-xs">Add</span>
        </Button>
      </div>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
      />
    </div>
  );
}
