"use client";

import { format } from "date-fns";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Database,
  Eye,
  FileText,
  Upload,
  User,
  XCircle,
  Zap
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

// UI Components
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

// tRPC
import { api } from "@/trpc/provider";

// LocalStorage File Results Component
const LocalStorageFileResults = () => {
  const [localStorageData, setLocalStorageData] = useState<any[]>([]);

  const loadLocalStorageData = () => {
    if (typeof window === 'undefined') return;

    try {
      const results = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('migration_file_')) {
          const data = localStorage.getItem(key);
          if (data) {
            results.push(JSON.parse(data));
          }
        }
      }
      setLocalStorageData(results);
    } catch (error) {
      console.error('Failed to load localStorage data:', error);
    }
  };

  const clearLocalStorageData = () => {
    if (typeof window === 'undefined') return;

    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('migration_file_')) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(key => localStorage.removeItem(key));
    setLocalStorageData([]);
  };

  // Load data on component mount and when processing completes
  useEffect(() => {
    loadLocalStorageData();

    // Set up interval to check for new data
    const interval = setInterval(loadLocalStorageData, 2000);
    return () => clearInterval(interval);
  }, []);

  if (localStorageData.length === 0) {
    return null;
  }

  return (
    <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-medium text-green-800">Individual File Results ({localStorageData.length} files processed)</h4>
        <div className="flex space-x-2">
          <Button onClick={loadLocalStorageData} variant="outline" size="sm">
            Refresh
          </Button>
          <Button onClick={clearLocalStorageData} variant="outline" size="sm">
            Clear
          </Button>
        </div>
      </div>
      <div className="space-y-2">
        {localStorageData.map((fileData, index) => (
          <div key={index} className="p-2 bg-white rounded border">
            <div className="flex items-center justify-between">
              <span className="font-medium text-sm">{fileData.fileName}</span>
              <span className="text-xs text-gray-500">{new Date(fileData.timestamp).toLocaleTimeString()}</span>
            </div>
            {fileData.result?.categories && (
              <div className="text-xs text-gray-600 mt-1">
                {fileData.result.categories.map((cat: any) => `${cat.category}: ${cat.totalCount || cat.items?.length || 0}`).join(', ')}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// Types - Define enums since they're not in Prisma schema yet
enum MigrationStatus {
  PENDING = "PENDING",
  PROCESSING = "PROCESSING",
  REVIEWING = "REVIEWING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
  CANCELLED = "CANCELLED"
}

enum MigrationPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  URGENT = "URGENT"
}

const statusConfig = {
  [MigrationStatus.PENDING]: {
    label: "Pending",
    icon: Clock,
    color: "text-yellow-600",
    bgColor: "bg-yellow-100",
    description: "Waiting for review"
  },
  [MigrationStatus.PROCESSING]: {
    label: "Processing",
    icon: Upload,
    color: "text-blue-600",
    bgColor: "bg-blue-100",
    description: "AI is analyzing files"
  },
  [MigrationStatus.REVIEWING]: {
    label: "Reviewing",
    icon: Eye,
    color: "text-purple-600",
    bgColor: "bg-purple-100",
    description: "Under manual review"
  },
  [MigrationStatus.COMPLETED]: {
    label: "Completed",
    icon: CheckCircle2,
    color: "text-green-600",
    bgColor: "bg-green-100",
    description: "Migration finished"
  },
  [MigrationStatus.FAILED]: {
    label: "Failed",
    icon: XCircle,
    color: "text-red-600",
    bgColor: "bg-red-100",
    description: "Migration encountered errors"
  },
  [MigrationStatus.CANCELLED]: {
    label: "Cancelled",
    icon: XCircle,
    color: "text-gray-600",
    bgColor: "bg-gray-100",
    description: "Migration was cancelled"
  },
};

const priorityConfig = {
  [MigrationPriority.LOW]: { label: "Low", color: "text-gray-600", bgColor: "bg-gray-100" },
  [MigrationPriority.MEDIUM]: { label: "Medium", color: "text-blue-600", bgColor: "bg-blue-100" },
  [MigrationPriority.HIGH]: { label: "High", color: "text-orange-600", bgColor: "bg-orange-100" },
  [MigrationPriority.URGENT]: { label: "Urgent", color: "text-red-600", bgColor: "bg-red-100" },
};

export default function MigrationDetailPage() {
  const router = useRouter();
  const params = useParams();
  const migrationId = params?.id as string;

  const [activeTab, setActiveTab] = useState("overview");
  const [statusUpdateReason, setStatusUpdateReason] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");

  // Queries and mutations
  const { data: migration, isLoading, refetch } = api.migration.getDetailedById.useQuery({ id: migrationId });

  // Type assertion to handle missing properties
  const migrationData = migration as any;

  // Additional safety check
  if (migration && typeof migration === 'object') {
    // Spread all migration properties to migrationData to maintain compatibility
    Object.assign(migrationData, migration);
  }
  const updateStatusMutation = api.migration.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Migration status updated successfully");
      setStatusUpdateReason("");
      setSelectedStatus("");
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to update status: ${error.message}`);
    }
  });
  const processWithAIMutation = api.migration.processWithAI.useMutation({
    onSuccess: (data) => {
      if (data.extractedData && data.extractedData.totalItems > 0) {
        const categoryText = data.extractedData.categories
          .map(cat => `${cat.count} ${cat.category.toLowerCase()}`)
          .join(', ');
        toast.success(`AI processing completed! Extracted ${data.extractedData.totalItems} items: ${categoryText}.`);
      } else {
        toast.success(data.message || "AI processing completed successfully");
      }
      refetch();
      // Switch to extracted data tab to show results
      setActiveTab("extracted");
    },
    onError: (error) => {
      toast.error(`Failed to process with AI: ${error.message}`);
    }
  });
  const generateSeedMutation = api.migration.generateSeed.useMutation({
    onSuccess: () => {
      toast.success("Database seeding completed successfully");
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to generate seed: ${error.message}`);
    }
  });

  const handleStatusUpdate = async () => {
    if (selectedStatus === "") return;

    const validStatuses = ["PENDING", "PROCESSING", "REVIEWING", "COMPLETED", "FAILED", "CANCELLED"] as const;
    if (!validStatuses.includes(selectedStatus as any)) return;

    await updateStatusMutation.mutateAsync({
      id: migrationId,
      status: selectedStatus as typeof validStatuses[number]
    });
  };

  const handleProcessWithAI = async () => {
    await processWithAIMutation.mutateAsync({ id: migrationId });
  };

  const handleGenerateSeed = async () => {
    await generateSeedMutation.mutateAsync({ id: migrationId });
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;
    const Icon = config.icon;

    return (
      <Badge variant="secondary" className={`${config.bgColor} ${config.color} hover:${config.bgColor}`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  const PriorityBadge = ({ priority }: { priority: string }) => {
    const config = priorityConfig[priority as keyof typeof priorityConfig] || priorityConfig.MEDIUM;

    return (
      <Badge variant="outline" className={`${config.bgColor} ${config.color}`}>
        {config.label}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        {/* Header Skeleton */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <div className="w-20 h-10 bg-gray-200 rounded animate-pulse"></div>
            <div>
              <div className="h-8 w-64 bg-gray-200 rounded animate-pulse mb-2"></div>
              <div className="h-4 w-48 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-20 h-6 bg-gray-200 rounded animate-pulse"></div>
            <div className="w-16 h-6 bg-gray-200 rounded animate-pulse"></div>
          </div>
        </div>

        {/* Action Buttons Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-10 bg-gray-200 rounded animate-pulse"></div>
          ))}
        </div>

        {/* Content Skeleton */}
        <div className="space-y-6">
          <div className="h-12 bg-gray-200 rounded animate-pulse"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[...Array(2)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <div className="h-6 bg-gray-200 rounded animate-pulse"></div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {[...Array(4)].map((_, j) => (
                      <div key={j} className="h-4 bg-gray-200 rounded animate-pulse"></div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!migrationData) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-12 text-center">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-900 mb-2">
              Migration Request Not Found
            </h3>
            <p className="text-gray-600 mb-6">
              The migration request you're looking for doesn't exist or you don't have access to it.
            </p>
            <Button onClick={() => router.back()}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const extractedData = migrationData.parsedData?.aiExtractedData as any;

  // Debug logging
  if (process.env.NODE_ENV === 'development') {
    console.log('Migration Data Debug:', {
      status: migrationData.status,
      hasExtractedData: !!extractedData,
      extractedDataType: typeof extractedData,
      extractedDataStructure: extractedData ? Object.keys(extractedData) : [],
      categories: extractedData?.categories,
      summary: extractedData?.summary,
      aiProcessingStartedAt: migrationData.parsedData?.aiProcessingStartedAt,
      aiProcessingCompletedAt: migrationData.parsedData?.aiProcessingCompletedAt,
      parsedDataKeys: migrationData.parsedData ? Object.keys(migrationData.parsedData) : [],
      fullParsedData: migrationData.parsedData // Show full structure for debugging
    });
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center mb-4">
          <Button variant="ghost" onClick={() => router.push("/superadmin/migrations")} className="mr-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Migrations
          </Button>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between space-y-4 lg:space-y-0">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
              {migrationData.title || 'Migration Request'}
            </h1>
            <div className="flex flex-col sm:flex-row sm:items-center space-y-1 sm:space-y-0 sm:space-x-4 text-gray-600">
              <div className="flex items-center space-x-2">
                <User className="w-4 h-4" />
                <span>Requested by {migrationData.requester?.user?.name || 'Unknown'}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Calendar className="w-4 h-4" />
                <span>{migrationData.createdAt ? format(new Date(migrationData.createdAt), 'MMM d, yyyy') : 'Unknown date'}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-3">
            <StatusBadge status={migrationData.status} />
            <PriorityBadge priority={migrationData.parsedData?.priority || 'MEDIUM'} />
            {extractedData?.summary?.totalItems > 0 && (
              <Badge variant="secondary" className="bg-green-100 text-green-700">
                <Database className="w-3 h-3 mr-1" />
                {extractedData.summary.totalItems} items extracted
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Extraction Success Alert */}
      {extractedData?.summary?.totalItems > 0 && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            <div>
              <p className="font-medium text-green-800">
                AI Successfully Extracted {extractedData.summary.totalItems} Items
              </p>
              <p className="text-sm text-green-700">
                Found: {extractedData.summary.categoriesFound.join(', ')} |
                Confidence: {(extractedData.summary.overallConfidence * 100).toFixed(0)}% |
                <button
                  onClick={() => setActiveTab("extracted")}
                  className="ml-1 underline hover:no-underline"
                >
                  View Extracted Data →
                </button>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <Card className="mb-6">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Dialog>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start h-auto py-3"
                  disabled={updateStatusMutation.isPending}
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-orange-100 rounded-lg">
                      <AlertTriangle className="w-4 h-4 text-orange-600" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium">Update Status</div>
                      <div className="text-xs text-gray-500">Change migration status</div>
                    </div>
                  </div>
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Update Migration Status</DialogTitle>
                  <DialogDescription>
                    Change the status of this migration request and optionally add a reason.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>New Status</Label>
                    <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select new status" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(statusConfig).map(([status, config]) => (
                          <SelectItem key={status} value={status}>
                            <div className="flex items-center space-x-2">
                              <config.icon className="w-3 h-3" />
                              <span>{config.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Reason (optional)</Label>
                    <Textarea
                      placeholder="Provide a reason for the status change..."
                      value={statusUpdateReason}
                      onChange={(e) => setStatusUpdateReason(e.target.value)}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    onClick={handleStatusUpdate}
                    disabled={!selectedStatus || updateStatusMutation.isPending}
                  >
                    {updateStatusMutation.isPending ? "Updating..." : "Update Status"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Button
              onClick={handleProcessWithAI}
              disabled={migrationData.status !== 'PENDING' || processWithAIMutation.isPending || (migrationData.parsedData?.files?.length ?? 0) === 0}
              className="w-full justify-start h-auto py-3"
              variant={migrationData.status === 'PENDING' && (migrationData.parsedData?.files?.length ?? 0) > 0 ? "default" : "outline"}
            >
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-lg ${migrationData.status === 'PENDING' && (migrationData.parsedData?.files?.length ?? 0) > 0 ? 'bg-white/20' : 'bg-blue-100'}`}>
                  {processWithAIMutation.isPending ? (
                    <Upload className="w-4 h-4 animate-spin text-blue-600" />
                  ) : (
                    <Bot className={`w-4 h-4 ${migrationData.status === 'PENDING' && (migrationData.parsedData?.files?.length ?? 0) > 0 ? 'text-white' : 'text-blue-600'}`} />
                  )}
                </div>
                <div className="text-left">
                  <div className="font-medium">
                    {processWithAIMutation.isPending ? "Processing with AI..." : "Process with AI"}
                  </div>
                  <div className={`text-xs ${migrationData.status === 'PENDING' && (migrationData.parsedData?.files?.length ?? 0) > 0 ? 'text-white/70' : 'text-gray-500'}`}>
                    {processWithAIMutation.isPending ? 'This may take up to 2 minutes for image analysis' :
                      migrationData.status !== 'PENDING' ? 'Only available for pending requests' :
                        (migrationData.parsedData?.files?.length ?? 0) === 0 ? 'No files uploaded yet' : `Analyze ${(migrationData.parsedData?.files?.length ?? 0)} uploaded files`}
                  </div>
                </div>
              </div>
            </Button>

            <Button
              onClick={handleGenerateSeed}
              disabled={migrationData.status !== 'REVIEWING' || !extractedData || generateSeedMutation.isPending}
              className="w-full justify-start h-auto py-3"
              variant={migrationData.status === 'REVIEWING' && extractedData ? "default" : "outline"}
            >
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-lg ${migrationData.status === 'REVIEWING' && extractedData ? 'bg-white/20' : 'bg-green-100'}`}>
                  {generateSeedMutation.isPending ? (
                    <Database className="w-4 h-4 animate-spin text-green-600" />
                  ) : (
                    <Database className={`w-4 h-4 ${migrationData.status === 'REVIEWING' && extractedData ? 'text-white' : 'text-green-600'}`} />
                  )}
                </div>
                <div className="text-left">
                  <div className="font-medium">
                    {generateSeedMutation.isPending ? "Generating..." : "Generate Seed"}
                  </div>
                  <div className={`text-xs ${migrationData.status === 'REVIEWING' && extractedData ? 'text-white/70' : 'text-gray-500'}`}>
                    {migrationData.status !== 'REVIEWING' ? 'Only available when reviewing' :
                      !extractedData ? 'No extracted data available' : 'Create database seed'}
                  </div>
                </div>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="border-b border-gray-200">
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 h-auto p-1">
            <TabsTrigger value="overview" className="text-sm py-2">
              <span className="hidden sm:inline">Overview</span>
              <span className="sm:hidden">Info</span>
            </TabsTrigger>
            <TabsTrigger value="files" className="text-sm py-2">
              <div className="flex items-center space-x-1">
                <FileText className="w-3 h-3" />
                <span className="hidden sm:inline">Files</span>
                <span className="sm:hidden">Files</span>
                <Badge variant="secondary" className="ml-1 text-xs h-4 px-1">
                  {migrationData.parsedData?.files?.length ?? 0}
                </Badge>
              </div>
            </TabsTrigger>
            <TabsTrigger value="extracted" className="text-sm py-2">
              <span className="hidden sm:inline">Extracted Data</span>
              <span className="sm:hidden">Data</span>
            </TabsTrigger>
            <TabsTrigger value="activity" className="text-sm py-2">
              <span className="hidden sm:inline">Activity</span>
              <span className="sm:hidden">Log</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Request Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FileText className="w-5 h-5" />
                  <span>Request Details</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Description</Label>
                  <p className="mt-1">{migrationData.parsedData?.description || "No description provided"}</p>
                </div>

                {migrationData.parsedData?.previousSoftwareName && (
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Previous Software</Label>
                    <p className="mt-1">{migrationData.parsedData.previousSoftwareName}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  {migrationData.parsedData?.expectedMemberCount && (
                    <div>
                      <Label className="text-sm font-medium text-gray-600">Expected Members</Label>
                      <p className="mt-1 font-semibold">{migrationData.parsedData.expectedMemberCount}</p>
                    </div>
                  )}
                  {migrationData.parsedData?.expectedPlanCount && (
                    <div>
                      <Label className="text-sm font-medium text-gray-600">Expected Plans</Label>
                      <p className="mt-1 font-semibold">{migrationData.parsedData.expectedPlanCount}</p>
                    </div>
                  )}
                </div>

                {migrationData.parsedData?.additionalNotes && (
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Additional Notes</Label>
                    <p className="mt-1 text-sm text-gray-700">{migrationData.parsedData.additionalNotes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Admin & Gym Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <User className="w-5 h-5" />
                  <span>Admin & Gym Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Admin</Label>
                  <div className="mt-1 flex items-center space-x-3">
                    {migrationData.requester?.user?.imageUrl && (
                      <img
                        src={migrationData.requester.user.imageUrl}
                        alt={migrationData.requester.user.name || 'Admin'}
                        className="w-8 h-8 rounded-full"
                      />
                    )}
                    <div>
                      <p className="font-medium">{migrationData.requester?.user?.name || 'Unknown'}</p>
                      <p className="text-sm text-gray-600">{migrationData.requester?.user?.email || 'No email'}</p>
                    </div>
                  </div>
                </div>

                {migrationData.gym && (
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Target Gym</Label>
                    <div className="mt-1">
                      <p className="font-medium">{migrationData.gym.name}</p>
                      <p className="text-sm text-gray-600">{migrationData.gym.address}</p>
                      <Badge variant="outline" className="mt-1">
                        {migrationData.gym.status}
                      </Badge>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Processing Status */}
          {(migrationData.parsedData?.aiProcessingStartedAt || migrationData.parsedData?.seedGeneratedAt) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Zap className="w-5 h-5" />
                  <span>Processing Timeline</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {migrationData.parsedData?.aiProcessingStartedAt && (
                    <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
                      <Bot className="w-5 h-5 text-blue-600" />
                      <div>
                        <p className="font-medium">AI Processing Started</p>
                        <p className="text-sm text-gray-600">
                          {format(new Date(migrationData.parsedData.aiProcessingStartedAt), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* TODO: Add aiProcessingEndedAt field
                    <div className="flex items-center space-x-3 p-3 bg-purple-50 rounded-lg">
                      <CheckCircle2 className="w-5 h-5 text-purple-600" />
                      <div>
                        <p className="font-medium">AI Processing Completed</p>
                        <p className="text-sm text-gray-600">
                          {format(new Date(migration!.aiProcessingEndedAt), 'MMM d, yyyy h:mm a')}
                          {migration!.aiConfidence && (
                            <span className="ml-2 font-medium">
                              • {(migration!.aiConfidence * 100).toFixed(0)}% confidence
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  */}

                  {/* TODO: Add seedGeneratedAt field
                    <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
                      <Database className="w-5 h-5 text-green-600" />
                      <div>
                        <p className="font-medium">Database Seeding Completed</p>
                        <p className="text-sm text-gray-600">
                          {format(new Date(migration!.seedGeneratedAt), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>
                    </div>
                  */}
                </div>
              </CardContent>
            </Card>
          )}

          {/* AI Summary */}
          {/* TODO: Add aiSummary field
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Bot className="w-5 h-5" />
                  <span>AI Analysis Summary</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700">{migration!.aiSummary}</p>
                {migration!.aiConfidence && (
                  <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium">
                      Processing Confidence: {(migration!.aiConfidence * 100).toFixed(0)}%
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          */}
        </TabsContent>

        <TabsContent value="files" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Uploaded Files ({(migration!.parsedData as any)?.files?.length || 0})</CardTitle>
            </CardHeader>
            <CardContent>
              {((migration!.parsedData as any)?.files?.length || 0) === 0 ? (
                <div className="text-center py-8">
                  <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No files uploaded yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {((migration!.parsedData as any)?.files || []).map((file: any, index: number) => (
                    <div key={file.id || `file-${index}`} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <FileText className="w-8 h-8 text-gray-400" />
                        <div>
                          <p className="font-medium">{file.originalFileName}</p>
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            <span>{(Number(file.fileSizeBytes) / 1024 / 1024).toFixed(2)} MB</span>
                            <Badge variant="outline" className="text-xs">
                              {file.fileType}
                            </Badge>
                            {file.aiProcessed && (
                              <Badge variant="secondary" className="text-xs bg-green-100 text-green-700">
                                AI Processed
                              </Badge>
                            )}
                          </div>
                          {file.description && (
                            <p className="text-sm text-gray-700 mt-1">{file.description}</p>
                          )}
                          <div className="flex space-x-1 mt-1">
                            {file.containsMembers && <Badge variant="secondary" className="text-xs">Members</Badge>}
                            {file.containsPlans && <Badge variant="secondary" className="text-xs">Plans</Badge>}
                            {file.containsPayments && <Badge variant="secondary" className="text-xs">Payments</Badge>}
                            {file.containsClasses && <Badge variant="secondary" className="text-xs">Classes</Badge>}
                          </div>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" asChild>
                        <a href={file.fileUrl} target="_blank" rel="noopener noreferrer">
                          <Eye className="w-4 h-4 mr-2" />
                          View
                        </a>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="extracted" className="space-y-6">
          {/* Extraction Status */}
          <Card className="mb-4">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>AI Extraction Results</span>
                <Button onClick={() => refetch()} variant="outline" size="sm">
                  Refresh Data
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Quick Status Check */}
              <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                <div className="text-sm">
                  <strong>Status:</strong> {migrationData.status} |
                  <strong> Data Available:</strong> {extractedData ? 'Yes' : 'No'} |
                  <strong> Structure:</strong> {extractedData?.categories ? 'New Format' : extractedData ? 'Legacy Format' : 'None'}
                </div>
                {extractedData?.summary && (
                  <div className="text-sm mt-1">
                    <strong>Total Items:</strong> {extractedData.summary.totalItems} |
                    <strong> Categories:</strong> {extractedData.summary.categoriesFound.join(', ')} |
                    <strong> Confidence:</strong> {(extractedData.summary.overallConfidence * 100).toFixed(0)}%
                  </div>
                )}
              </div>

              {/* LocalStorage File Results */}
              <LocalStorageFileResults />
              {/* Dynamic category counters */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                {extractedData?.categories?.slice(0, 4).map((category: any, index: number) => {
                  const colors = ['text-blue-600', 'text-green-600', 'text-purple-600', 'text-orange-600'];
                  return (
                    <div key={category.category} className="text-center">
                      <div className={`text-2xl font-bold ${colors[index % colors.length]}`}>
                        {category.totalCount || category.items?.length || 0}
                      </div>
                      <div className="text-sm text-gray-600">{category.category}</div>
                    </div>
                  );
                })}
                {(!extractedData?.categories || extractedData.categories.length === 0) && (
                  <div className="col-span-full text-center text-gray-500">
                    No data categories found
                  </div>
                )}
              </div>

              {/* Show total if more than 4 categories */}
              {extractedData?.categories?.length > 4 && (
                <div className="text-center mb-4">
                  <div className="text-lg font-semibold text-gray-700">
                    Total: {extractedData.summary?.totalItems || 0} items across {extractedData.categories.length} categories
                  </div>
                </div>
              )}

              <div className="flex items-center space-x-4 text-sm">
                <div className="flex items-center space-x-2">
                  <div className={`w-3 h-3 rounded-full ${migrationData.status === 'REVIEWING' ? 'bg-green-500' : migrationData.status === 'PROCESSING' ? 'bg-blue-500' : 'bg-gray-400'}`}></div>
                  <span>Status: {migrationData.status}</span>
                </div>
                {migrationData.parsedData?.aiConfidence && (
                  <div>Confidence: {(migrationData.parsedData.aiConfidence * 100).toFixed(0)}%</div>
                )}
                {migrationData.parsedData?.aiProcessingCompletedAt && (
                  <div className="text-green-600">✓ AI Processing Complete</div>
                )}
              </div>

              {process.env.NODE_ENV === 'development' && (
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm text-gray-600">Debug Info</summary>
                  <pre className="text-xs bg-gray-100 p-2 rounded overflow-auto max-h-32 mt-2">
                    {JSON.stringify({
                      hasExtractedData: !!extractedData,
                      dataStructure: extractedData ? 'flexible' : 'none',
                      categoriesCount: extractedData?.categories?.length || 0,
                      categories: extractedData?.categories?.map((cat: any) => ({
                        name: cat.category,
                        count: cat.totalCount || cat.items?.length || 0,
                        confidence: cat.confidence
                      })) || [],
                      totalItems: extractedData?.summary?.totalItems || 0,
                      overallConfidence: extractedData?.summary?.overallConfidence || 0,
                      migrationStatus: migrationData.status,
                      aiProcessingCompleted: !!migrationData.parsedData?.aiProcessingCompletedAt
                    }, null, 2)}
                  </pre>
                </details>
              )}
            </CardContent>
          </Card>

          {extractedData?.categories && extractedData.categories.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {extractedData.categories.map((category: any, categoryIndex: number) => {
                const icons = [User, CreditCard, Calendar, Database, FileText, Upload];
                const IconComponent = icons[categoryIndex % icons.length] || User;

                return (
                  <Card key={category.category}>
                    <CardHeader>
                      <CardTitle className="flex items-center space-x-2">
                        <IconComponent className="w-5 h-5" />
                        <span>{category.category} ({category.totalCount || category.items?.length || 0})</span>
                      </CardTitle>
                      {category.description && (
                        <p className="text-sm text-gray-600">{category.description}</p>
                      )}
                    </CardHeader>
                    <CardContent>
                      {category.items && category.items.length > 0 ? (
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                          {category.items.slice(0, 10).map((item: any, index: number) => (
                            <div key={item.id || `${category.category}-${index}`} className="p-3 bg-gray-50 rounded-lg">
                              {/* Dynamic field display */}
                              {Object.entries(item.data || item).map(([key, value]: [string, any]) => {
                                if (key === 'id' || key === 'type' || key === 'confidence') return null;

                                return (
                                  <div key={key} className="mb-1">
                                    {key === 'name' || key === 'title' ? (
                                      <p className="font-medium text-gray-900">{value}</p>
                                    ) : key.includes('email') ? (
                                      <p className="text-sm text-blue-600">{value}</p>
                                    ) : key.includes('phone') ? (
                                      <p className="text-sm text-gray-600">{value}</p>
                                    ) : key.includes('price') || key.includes('amount') || key.includes('salary') ? (
                                      <p className="text-sm font-semibold text-green-600">
                                        {typeof value === 'number' ? `₹${value}` : value}
                                      </p>
                                    ) : key.includes('date') ? (
                                      <p className="text-xs text-gray-500">{value}</p>
                                    ) : (
                                      <p className="text-sm text-gray-700">
                                        <span className="font-medium capitalize">{key.replace(/([A-Z])/g, ' $1').toLowerCase()}:</span> {value}
                                      </p>
                                    )}
                                  </div>
                                );
                              })}

                              {/* Confidence indicator */}
                              {item.confidence && (
                                <div className="mt-2">
                                  <Badge variant="outline" className="text-xs">
                                    {(item.confidence * 100).toFixed(0)}% confidence
                                  </Badge>
                                </div>
                              )}
                            </div>
                          ))}

                          {category.items.length > 10 && (
                            <p className="text-sm text-gray-500 text-center py-2">
                              And {category.items.length - 10} more {category.category.toLowerCase()}...
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-gray-600 text-center py-4">
                          No {category.category.toLowerCase()} found
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <Bot className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No Extracted Data
                </h3>
                <p className="text-gray-600 mb-4">
                  The migration files haven't been processed by AI yet. Process the files first to see extracted data.
                </p>
                <Button onClick={() => refetch()} variant="outline">
                  Refresh Data
                </Button>
              </CardContent>
            </Card>
          )
          }
        </TabsContent >

        <TabsContent value="activity" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status Updates</CardTitle>
            </CardHeader>
            <CardContent>
              {/* TODO: Add statusUpdates field */}
              <div className="text-center py-8">
                <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No status updates yet</p>
              </div>
              {/* 
                <div className="space-y-4">
                  {migration!.statusUpdates?.map((update: any) => (
                    <div key={update.id} className="flex items-start space-x-3 p-3 border-l-4 border-blue-200">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <StatusBadge status={update.toStatus} />
                          <span className="text-sm text-gray-500">
                            {format(new Date(update.changedAt), 'MMM d, yyyy h:mm a')}
                          </span>
                        </div>
                        {update.reason && (
                          <p className="text-sm text-gray-700 mt-1">{update.reason}</p>
                        )}
                        {update.notes && (
                          <p className="text-xs text-gray-600 mt-1">{update.notes}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              */}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs >

      {/* Error Messages */}
      {/* TODO: Add errorMessage field
        <Alert className="mt-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Error:</strong> {migration!.errorMessage}
          </AlertDescription>
        </Alert>
      */}
    </div >
  );
}