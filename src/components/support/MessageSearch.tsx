"use client";

import { useState, useCallback, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  X, 
  Calendar as CalendarIcon,
  Filter,
  MessageSquare,
  User,
  Paperclip,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { MessageType } from "@/types/support";
import { api } from "@/lib/api";

interface MessageSearchProps {
  ticketId: string;
  onMessageSelect?: (messageId: string) => void;
  className?: string;
}

interface MessageSearchFilters {
  query: string;
  messageType?: MessageType;
  senderId?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  hasAttachments?: boolean;
}

export function MessageSearch({
  ticketId,
  onMessageSelect,
  className,
}: MessageSearchProps) {
  const [filters, setFilters] = useState<MessageSearchFilters>({
    query: "",
  });
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [dateRange, setDateRange] = useState<{
    from?: Date;
    to?: Date;
  }>({});
  const [isSearching, setIsSearching] = useState(false);

  // Search messages
  const { data: searchResults, refetch: performSearch, isFetching } = api.messages.search.useQuery(
    {
      ticketId,
      query: filters.query,
      messageType: filters.messageType,
      senderId: filters.senderId,
      hasAttachments: filters.hasAttachments,
      ...(dateRange.from && dateRange.to && {
        dateRange: {
          start: dateRange.from,
          end: dateRange.to,
        },
      }),
    },
    {
      enabled: false, // Only search when explicitly triggered
      onSuccess: () => setIsSearching(false),
      onError: () => setIsSearching(false),
    }
  );

  const handleSearch = useCallback(async () => {
    if (!filters.query.trim()) return;
    
    setIsSearching(true);
    await performSearch();
  }, [filters.query, performSearch]);

  const handleClear = useCallback(() => {
    setFilters({ query: "" });
    setDateRange({});
    setIsSearching(false);
  }, []);

  const updateFilter = useCallback((key: keyof MessageSearchFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
    }));
  }, []);

  const handleMessageClick = useCallback((messageId: string) => {
    onMessageSelect?.(messageId);
  }, [onMessageSelect]);

  // Count active filters
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.messageType) count++;
    if (filters.senderId) count++;
    if (filters.hasAttachments !== undefined) count++;
    if (dateRange.from && dateRange.to) count++;
    return count;
  }, [filters, dateRange]);

  const getMessageTypeIcon = (type: MessageType) => {
    switch (type) {
      case MessageType.TEXT:
        return <MessageSquare className="h-3 w-3" />;
      case MessageType.SYSTEM:
        return <User className="h-3 w-3" />;
      case MessageType.ATTACHMENT:
        return <Paperclip className="h-3 w-3" />;
      default:
        return <MessageSquare className="h-3 w-3" />;
    }
  };

  const formatMessagePreview = (content: string, maxLength = 100) => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + "...";
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Search Input */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search messages in this ticket..."
            value={filters.query}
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
          <Filter className="h-4 w-4" />
          {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="ml-1">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
        
        <Button 
          onClick={handleSearch} 
          disabled={!filters.query.trim() || isFetching}
        >
          <Search className="h-4 w-4 mr-2" />
          Search
        </Button>
      </div>

      {/* Advanced Filters */}
      {showAdvanced && (
        <div className="p-4 border rounded-lg bg-gray-50 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Message Type Filter */}
            <div>
              <label className="text-sm font-medium mb-2 block">Message Type</label>
              <Select
                value={filters.messageType || ""}
                onValueChange={(value) => 
                  updateFilter("messageType", value || undefined)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Any type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Any type</SelectItem>
                  <SelectItem value={MessageType.TEXT}>Text</SelectItem>
                  <SelectItem value={MessageType.SYSTEM}>System</SelectItem>
                  <SelectItem value={MessageType.ATTACHMENT}>Attachment</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Attachments Filter */}
            <div>
              <label className="text-sm font-medium mb-2 block">Attachments</label>
              <Select
                value={filters.hasAttachments?.toString() || ""}
                onValueChange={(value) => 
                  updateFilter("hasAttachments", value === "" ? undefined : value === "true")
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Any" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Any</SelectItem>
                  <SelectItem value="true">With attachments</SelectItem>
                  <SelectItem value="false">Without attachments</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Date Range */}
            <div>
              <label className="text-sm font-medium mb-2 block">Date Range</label>
              <div className="flex gap-1">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className={cn(
                        "justify-start text-left font-normal flex-1",
                        !dateRange.from && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-1 h-3 w-3" />
                      {dateRange.from ? (
                        format(dateRange.from, "MMM d")
                      ) : (
                        "From"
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
                      size="sm"
                      className={cn(
                        "justify-start text-left font-normal flex-1",
                        !dateRange.to && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-1 h-3 w-3" />
                      {dateRange.to ? (
                        format(dateRange.to, "MMM d")
                      ) : (
                        "To"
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
          </div>

          <div className="flex justify-between">
            <Button variant="outline" onClick={handleClear}>
              Clear Filters
            </Button>
            <Button onClick={handleSearch} disabled={!filters.query.trim() || isFetching}>
              Apply Filters
            </Button>
          </div>
        </div>
      )}

      {/* Search Results */}
      {searchResults?.success && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">
              Search Results ({searchResults.data.total} found)
            </h4>
            {searchResults.data.total > 0 && (
              <Button variant="ghost" size="sm" onClick={handleClear}>
                <X className="h-3 w-3 mr-1" />
                Clear
              </Button>
            )}
          </div>

          {searchResults.data.total === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No messages found matching your search.</p>
            </div>
          ) : (
            <ScrollArea className="h-[400px]">
              <div className="space-y-2">
                {searchResults.data.messages.map((message) => (
                  <div
                    key={message.id}
                    onClick={() => handleMessageClick(message.id)}
                    className="p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0">
                        {getMessageTypeIcon(message.messageType)}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium">
                            {message.sender.name}
                          </span>
                          <span className="text-xs text-gray-500">
                            {format(new Date(message.createdAt), "MMM d, h:mm a")}
                          </span>
                          {message.attachments.length > 0 && (
                            <Badge variant="secondary" className="text-xs">
                              <Paperclip className="h-2 w-2 mr-1" />
                              {message.attachments.length}
                            </Badge>
                          )}
                        </div>
                        
                        <div 
                          className="text-sm text-gray-700"
                          dangerouslySetInnerHTML={{
                            __html: (message as any).highlightedContent || formatMessagePreview(message.content)
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      )}

      {/* Loading State */}
      {(isFetching || isSearching) && (
        <div className="text-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-sm text-gray-500 mt-2">Searching messages...</p>
        </div>
      )}
    </div>
  );
}

// Compact message search for inline use
export function CompactMessageSearch({
  ticketId,
  onMessageSelect,
  className,
}: {
  ticketId: string;
  onMessageSelect?: (messageId: string) => void;
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const { data: searchResults, refetch } = api.messages.search.useQuery(
    {
      ticketId,
      query,
      limit: 5, // Limit results for compact view
    },
    {
      enabled: false,
    }
  );

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return;
    await refetch();
    setIsOpen(true);
  }, [query, refetch]);

  const handleMessageClick = useCallback((messageId: string) => {
    onMessageSelect?.(messageId);
    setIsOpen(false);
    setQuery("");
  }, [onMessageSelect]);

  return (
    <div className={cn("relative", className)}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search in conversation..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          onFocus={() => query && searchResults?.success && setIsOpen(true)}
          className="pl-10 pr-10"
        />
        {query && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setQuery("");
              setIsOpen(false);
            }}
            className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
          >
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>

      {/* Search Results Dropdown */}
      {isOpen && searchResults?.success && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
          {searchResults.data.total === 0 ? (
            <div className="p-3 text-sm text-gray-500 text-center">
              No messages found
            </div>
          ) : (
            <div className="py-1">
              {searchResults.data.messages.map((message) => (
                <div
                  key={message.id}
                  onClick={() => handleMessageClick(message.id)}
                  className="px-3 py-2 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-medium">
                      {message.sender.name}
                    </span>
                    <span className="text-xs text-gray-500">
                      {format(new Date(message.createdAt), "MMM d")}
                    </span>
                  </div>
                  <div 
                    className="text-xs text-gray-700 truncate"
                    dangerouslySetInnerHTML={{
                      __html: (message as any).highlightedContent || message.content
                    }}
                  />
                </div>
              ))}
              
              {searchResults.data.total > 5 && (
                <div className="px-3 py-2 text-xs text-gray-500 text-center border-t">
                  {searchResults.data.total - 5} more results...
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}