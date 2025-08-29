"use client";

import { useState, useCallback, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { 
  Search, 
  Filter, 
  X, 
  Calendar as CalendarIcon,
  SlidersHorizontal
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { TicketStatus, TicketPriority, GymRole } from "@/types/support";

interface TicketSearchProps {
  onSearch: (filters: TicketSearchFilters) => void;
  onClear: () => void;
  isLoading?: boolean;
  className?: string;
  defaultFilters?: Partial<TicketSearchFilters>;
}

export interface TicketSearchFilters {
  query?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  originatingRole?: GymRole;
  category?: string;
  createdByUserId?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  sortBy?: "newest" | "oldest" | "updated" | "priority" | "role";
}

export function TicketSearch({
  onSearch,
  onClear,
  isLoading = false,
  className,
  defaultFilters = {},
}: TicketSearchProps) {
  const [filters, setFilters] = useState<TicketSearchFilters>(defaultFilters);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [dateRange, setDateRange] = useState<{
    from?: Date;
    to?: Date;
  }>({
    from: defaultFilters.dateRange?.start,
    to: defaultFilters.dateRange?.end,
  });

  const handleSearch = useCallback(() => {
    const searchFilters: TicketSearchFilters = {
      ...filters,
      ...(dateRange.from && dateRange.to && {
        dateRange: {
          start: dateRange.from,
          end: dateRange.to,
        },
      }),
    };
    onSearch(searchFilters);
  }, [filters, dateRange, onSearch]);

  const handleClear = useCallback(() => {
    setFilters({});
    setDateRange({});
    onClear();
  }, [onClear]);

  const updateFilter = useCallback((key: keyof TicketSearchFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  const removeFilter = useCallback((key: keyof TicketSearchFilters) => {
    setFilters(prev => {
      const newFilters = { ...prev };
      delete newFilters[key];
      return newFilters;
    });
  }, []);

  // Count active filters
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.query) count++;
    if (filters.status) count++;
    if (filters.priority) count++;
    if (filters.originatingRole) count++;
    if (filters.category) count++;
    if (dateRange.from && dateRange.to) count++;
    return count;
  }, [filters, dateRange]);

  const getStatusColor = (status: TicketStatus) => {
    switch (status) {
      case TicketStatus.OPEN:
        return "bg-orange-100 text-orange-800";
      case TicketStatus.PENDING:
        return "bg-yellow-100 text-yellow-800";
      case TicketStatus.RESOLVED:
        return "bg-green-100 text-green-800";
      case TicketStatus.CLOSED:
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityColor = (priority: TicketPriority) => {
    switch (priority) {
      case TicketPriority.LOW:
        return "bg-green-100 text-green-800";
      case TicketPriority.MEDIUM:
        return "bg-yellow-100 text-yellow-800";
      case TicketPriority.HIGH:
        return "bg-orange-100 text-orange-800";
      case TicketPriority.URGENT:
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Main Search Bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search tickets by subject, description, or ticket number..."
            value={filters.query || ""}
            onChange={(e) => updateFilter("query", e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="pl-10"
          />
        </div>
        
        <Button
          variant="outline"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className={cn(
            "flex items-center gap-2",
            activeFilterCount > 0 && "border-blue-500 text-blue-600"
          )}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filters
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="ml-1">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
        
        <Button onClick={handleSearch} disabled={isLoading}>
          <Search className="h-4 w-4 mr-2" />
          Search
        </Button>
      </div>

      {/* Advanced Filters */}
      {showAdvanced && (
        <div className="p-4 border rounded-lg bg-gray-50 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Status Filter */}
            <div>
              <label className="text-sm font-medium mb-2 block">Status</label>
              <Select
                value={filters.status || ""}
                onValueChange={(value) => 
                  updateFilter("status", value || undefined)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Any status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Any status</SelectItem>
                  <SelectItem value={TicketStatus.OPEN}>Open</SelectItem>
                  <SelectItem value={TicketStatus.PENDING}>Pending</SelectItem>
                  <SelectItem value={TicketStatus.RESOLVED}>Resolved</SelectItem>
                  <SelectItem value={TicketStatus.CLOSED}>Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Priority Filter */}
            <div>
              <label className="text-sm font-medium mb-2 block">Priority</label>
              <Select
                value={filters.priority || ""}
                onValueChange={(value) => 
                  updateFilter("priority", value || undefined)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Any priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Any priority</SelectItem>
                  <SelectItem value={TicketPriority.LOW}>Low</SelectItem>
                  <SelectItem value={TicketPriority.MEDIUM}>Medium</SelectItem>
                  <SelectItem value={TicketPriority.HIGH}>High</SelectItem>
                  <SelectItem value={TicketPriority.URGENT}>Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Role Filter */}
            <div>
              <label className="text-sm font-medium mb-2 block">Role</label>
              <Select
                value={filters.originatingRole || ""}
                onValueChange={(value) => 
                  updateFilter("originatingRole", value || undefined)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Any role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Any role</SelectItem>
                  <SelectItem value={GymRole.MEMBER}>Member</SelectItem>
                  <SelectItem value={GymRole.STAFF}>Staff</SelectItem>
                  <SelectItem value={GymRole.ADMIN}>Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Sort By */}
            <div>
              <label className="text-sm font-medium mb-2 block">Sort By</label>
              <Select
                value={filters.sortBy || "newest"}
                onValueChange={(value) => 
                  updateFilter("sortBy", value)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                  <SelectItem value="updated">Recently updated</SelectItem>
                  <SelectItem value="priority">Priority</SelectItem>
                  <SelectItem value="role">Role</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Date Range */}
          <div>
            <label className="text-sm font-medium mb-2 block">Date Range</label>
            <div className="flex gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "justify-start text-left font-normal",
                      !dateRange.from && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateRange.from ? (
                      format(dateRange.from, "PPP")
                    ) : (
                      "Start date"
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={dateRange.from}
                    onSelect={(date) => setDateRange(prev => ({ ...prev, from: date }))}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>

              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "justify-start text-left font-normal",
                      !dateRange.to && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateRange.to ? (
                      format(dateRange.to, "PPP")
                    ) : (
                      "End date"
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={dateRange.to}
                    onSelect={(date) => setDateRange(prev => ({ ...prev, to: date }))}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-between">
            <Button variant="outline" onClick={handleClear}>
              Clear All Filters
            </Button>
            <Button onClick={handleSearch} disabled={isLoading}>
              Apply Filters
            </Button>
          </div>
        </div>
      )}

      {/* Active Filters Display */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2">
          {filters.query && (
            <Badge variant="secondary" className="flex items-center gap-1">
              Search: "{filters.query}"
              <X 
                className="h-3 w-3 cursor-pointer" 
                onClick={() => removeFilter("query")}
              />
            </Badge>
          )}
          
          {filters.status && (
            <Badge className={cn("flex items-center gap-1", getStatusColor(filters.status))}>
              Status: {filters.status}
              <X 
                className="h-3 w-3 cursor-pointer" 
                onClick={() => removeFilter("status")}
              />
            </Badge>
          )}
          
          {filters.priority && (
            <Badge className={cn("flex items-center gap-1", getPriorityColor(filters.priority))}>
              Priority: {filters.priority}
              <X 
                className="h-3 w-3 cursor-pointer" 
                onClick={() => removeFilter("priority")}
              />
            </Badge>
          )}
          
          {filters.originatingRole && (
            <Badge variant="secondary" className="flex items-center gap-1">
              Role: {filters.originatingRole}
              <X 
                className="h-3 w-3 cursor-pointer" 
                onClick={() => removeFilter("originatingRole")}
              />
            </Badge>
          )}
          
          {dateRange.from && dateRange.to && (
            <Badge variant="secondary" className="flex items-center gap-1">
              {format(dateRange.from, "MMM d")} - {format(dateRange.to, "MMM d")}
              <X 
                className="h-3 w-3 cursor-pointer" 
                onClick={() => setDateRange({})}
              />
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}

// Quick search component for simpler use cases
export function QuickTicketSearch({
  onSearch,
  placeholder = "Search tickets...",
  className,
}: {
  onSearch: (query: string) => void;
  placeholder?: string;
  className?: string;
}) {
  const [query, setQuery] = useState("");

  const handleSearch = () => {
    onSearch(query);
  };

  return (
    <div className={cn("relative", className)}>
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
      <Input
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
        className="pl-10 pr-10"
      />
      {query && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setQuery("");
            onSearch("");
          }}
          className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
        >
          <X className="h-3 w-3" />
        </Button>
      )}
    </div>
  );
}