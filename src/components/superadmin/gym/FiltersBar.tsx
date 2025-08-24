"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Filter } from "lucide-react";
import { GymStatus } from "@prisma/client";
import { cn } from "@/lib/utils";

export type Filters = { search: string; status: string };

export function FiltersBar({
  value,
  onChange,
}: {
  value: Filters;
  onChange: (v: Filters) => void;
}) {
  const [local, setLocal] = useState(value);

  // Debounce search to avoid spamming the API
  useEffect(() => {
    const id = setTimeout(() => onChange(local), 300);
    return () => clearTimeout(id);
  }, [local, onChange]);

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between text-black">
      <div className="flex flex-1 gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search
            className={cn("absolute left-2 top-2.5 h-4 w-4 opacity-70")}
          />
          <Input
            className="pl-8 text-black"
            placeholder="Search gyms..."
            value={local.search}
            onChange={(e) =>
              setLocal((s) => ({ ...s, search: e.target.value }))
            }
          />
        </div>

        <Select
          value={local.status}
          onValueChange={(val) => setLocal((s) => ({ ...s, status: val }))}
        >
          <SelectTrigger className="w-[180px]">
            <Filter className="h-4 w-4 mr-2 text-black" />
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value={GymStatus.PENDING_APPROVAL}>Pending</SelectItem>
            <SelectItem value={GymStatus.ACTIVE}>Active</SelectItem>
            <SelectItem value={GymStatus.SUSPENDED}>Suspended</SelectItem>
            <SelectItem value={GymStatus.CLOSED}>Closed</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
