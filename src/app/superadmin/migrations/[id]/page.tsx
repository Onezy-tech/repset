"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { format } from "date-fns";
import { 
  ArrowLeft,
  FileText, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  XCircle, 
  Eye,
  Download,
  Upload,
  Bot,
  Database,
  User,
  Building2,
  CreditCard,
  Calendar,
  Zap,
  Play,
  AlertTriangle
} from "lucide-react";
import { toast } from "sonner";

// UI Components
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

// tRPC
import { api } from "@/trpc/provider";

// Types
import { MigrationStatus, MigrationPriority } from "@prisma/client";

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
  [MigrationPriority.NORMAL]: { label: "Normal", color: "text-blue-600", bgColor: "bg-blue-100" },
  [MigrationPriority.HIGH]: { label: "High", color: "text-orange-600", bgColor: "bg-orange-100" },
  [MigrationPriority.URGENT]: { label: "Urgent", color: "text-red-600", bgColor: "bg-red-100" },
};

export default function MigrationDetailPage() {
  const router = useRouter();
  const params = useParams();
  const migrationId = params?.id as string;

  const [activeTab, setActiveTab] = useState("overview");
  const [statusUpdateReason, setStatusUpdateReason] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<MigrationStatus | "">("");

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
    onSuccess: () => {
      toast.success("AI processing started successfully");
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to start AI processing: ${error.message}`);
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
    if (!selectedStatus) return;

    await updateStatusMutation.mutateAsync({
      migrationRequestId: migrationId,
      status: selectedStatus,
      reason: statusUpdateReason || undefined
    });
  };

  const handleProcessWithAI = async () => {
    await processWithAIMutation.mutateAsync({ migrationRequestId: migrationId });
  };

  const handleGenerateSeed = async () => {
    await generateSeedMutation.mutateAsync({ migrationRequestId: migrationId });
  };

  const StatusBadge = ({ status }: { status: MigrationStatus }) => {
    const config = statusConfig[status];
    const Icon = config.icon;
    
    return (
      <Badge variant="secondary" className={`${config.bgColor} ${config.color} hover:${config.bgColor}`}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  const PriorityBadge = ({ priority }: { priority: MigrationPriority }) => {
    const config = priorityConfig[priority];
    
    return (
      <Badge variant="outline" className={`${config.bgColor} ${config.color}`}>
        {config.label}
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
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

  const extractedData = migrationData.aiExtractedData as any;

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" onClick={() => router.push("/superadmin/migrations")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Migrations
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {migrationData.title || 'Migration Request'}
            </h1>
            <p className="text-gray-600">
              Requested by {migrationData.requester?.user?.name || 'Unknown'} on {migrationData.createdAt ? format(new Date(migrationData.createdAt), 'MMM d, yyyy') : 'Unknown date'}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <StatusBadge status={migrationData.status} />
          <PriorityBadge priority={migrationData.priority} />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Dialog>
          <DialogTrigger asChild>
            <Button 
              variant="outline" 
              className="w-full"
              disabled={updateStatusMutation.isPending}
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              Update Status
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
                <Select value={selectedStatus} onValueChange={(value) => setSelectedStatus(value as MigrationStatus)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select new status" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(statusConfig).map(([status, config]) => (
                      <SelectItem key={status} value={status}>
                        {config.label}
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
          disabled={migrationData.status !== 'PENDING' || processWithAIMutation.isPending || (migrationData._count?.uploadedFiles ?? 0) === 0}
          className="w-full"
        >
          {processWithAIMutation.isPending ? (
            <>
              <Upload className="w-4 h-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Bot className="w-4 h-4 mr-2" />
              Process with AI
            </>
          )}
        </Button>

        <Button 
          onClick={handleGenerateSeed}
          disabled={migrationData.status !== 'REVIEWING' || !extractedData || generateSeedMutation.isPending}
          className="w-full"
        >
          {generateSeedMutation.isPending ? (
            <>
              <Database className="w-4 h-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Database className="w-4 h-4 mr-2" />
              Generate Seed
            </>
          )}
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="files">Files ({migrationData._count?.uploadedFiles ?? 0})</TabsTrigger>
          <TabsTrigger value="extracted">Extracted Data</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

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
                  <p className="mt-1">{migrationData.description || "No description provided"}</p>
                </div>
                
                {migrationData.previousSoftwareName && (
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Previous Software</Label>
                    <p className="mt-1">{migrationData.previousSoftwareName}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  {migrationData.expectedMemberCount && (
                    <div>
                      <Label className="text-sm font-medium text-gray-600">Expected Members</Label>
                      <p className="mt-1 font-semibold">{migrationData.expectedMemberCount}</p>
                    </div>
                  )}
                  {migrationData.expectedPlanCount && (
                    <div>
                      <Label className="text-sm font-medium text-gray-600">Expected Plans</Label>
                      <p className="mt-1 font-semibold">{migrationData.expectedPlanCount}</p>
                    </div>
                  )}
                </div>

                {migrationData.additionalNotes && (
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Additional Notes</Label>
                    <p className="mt-1 text-sm text-gray-700">{migrationData.additionalNotes}</p>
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
          {(migrationData.aiProcessingStartedAt || migrationData.seedGeneratedAt) && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Zap className="w-5 h-5" />
                  <span>Processing Timeline</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {migrationData.aiProcessingStartedAt && (
                    <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
                      <Bot className="w-5 h-5 text-blue-600" />
                      <div>
                        <p className="font-medium">AI Processing Started</p>
                        <p className="text-sm text-gray-600">
                          {format(new Date(migrationData.aiProcessingStartedAt), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>
                    </div>
                  )}
                  
                  {migration!.aiProcessingEndedAt && (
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
                  )}
                  
                  {migration!.seedGeneratedAt && (
                    <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
                      <Database className="w-5 h-5 text-green-600" />
                      <div>
                        <p className="font-medium">Database Seeding Completed</p>
                        <p className="text-sm text-gray-600">
                          {format(new Date(migration!.seedGeneratedAt), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* AI Summary */}
          {migration!.aiSummary && (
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
          )}
        </TabsContent>

        <TabsContent value="files" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Uploaded Files ({migration!.uploadedFiles?.length || 0})</CardTitle>
            </CardHeader>
            <CardContent>
              {(migration!.uploadedFiles?.length || 0) === 0 ? (
                <div className="text-center py-8">
                  <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No files uploaded yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {migration!.uploadedFiles?.map((file: any) => (
                    <div key={file.id} className="flex items-center justify-between p-4 border rounded-lg">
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
          {extractedData ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Members */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <User className="w-5 h-5" />
                    <span>Members ({extractedData.members?.length || 0})</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {extractedData.members?.length > 0 ? (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {extractedData.members.slice(0, 10).map((member: any, index: number) => (
                        <div key={index} className="p-2 bg-gray-50 rounded">
                          <p className="font-medium">{member.name}</p>
                          {member.email && <p className="text-sm text-gray-600">{member.email}</p>}
                          {member.membershipType && (
                            <Badge variant="outline" className="text-xs mt-1">
                              {member.membershipType}
                            </Badge>
                          )}
                        </div>
                      ))}
                      {extractedData.members.length > 10 && (
                        <p className="text-sm text-gray-500 text-center">
                          And {extractedData.members.length - 10} more...
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-gray-600 text-center py-4">No members found</p>
                  )}
                </CardContent>
              </Card>

              {/* Plans */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <CreditCard className="w-5 h-5" />
                    <span>Plans ({extractedData.plans?.length || 0})</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {extractedData.plans?.length > 0 ? (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {extractedData.plans.map((plan: any, index: number) => (
                        <div key={index} className="p-2 bg-gray-50 rounded">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium">{plan.name}</p>
                              {plan.description && <p className="text-sm text-gray-600">{plan.description}</p>}
                            </div>
                            <p className="font-semibold text-green-600">₹{plan.price}</p>
                          </div>
                          {plan.duration && (
                            <Badge variant="outline" className="text-xs mt-1">
                              {plan.duration} {plan.durationType || 'days'}
                            </Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-600 text-center py-4">No plans found</p>
                  )}
                </CardContent>
              </Card>

              {/* Payments */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <CreditCard className="w-5 h-5" />
                    <span>Payments ({extractedData.payments?.length || 0})</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {extractedData.payments?.length > 0 ? (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {extractedData.payments.slice(0, 10).map((payment: any, index: number) => (
                        <div key={index} className="p-2 bg-gray-50 rounded">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium">₹{payment.amount}</p>
                              {payment.memberName && <p className="text-sm text-gray-600">{payment.memberName}</p>}
                              {payment.date && <p className="text-xs text-gray-500">{payment.date}</p>}
                            </div>
                            {payment.status && (
                              <Badge variant="outline" className="text-xs">
                                {payment.status}
                              </Badge>
                            )}
                          </div>
                        </div>
                      ))}
                      {extractedData.payments.length > 10 && (
                        <p className="text-sm text-gray-500 text-center">
                          And {extractedData.payments.length - 10} more...
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-gray-600 text-center py-4">No payments found</p>
                  )}
                </CardContent>
              </Card>

              {/* Classes */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Calendar className="w-5 h-5" />
                    <span>Classes ({extractedData.classes?.length || 0})</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {extractedData.classes?.length > 0 ? (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {extractedData.classes.map((classItem: any, index: number) => (
                        <div key={index} className="p-2 bg-gray-50 rounded">
                          <p className="font-medium">{classItem.name}</p>
                          {classItem.instructor && <p className="text-sm text-gray-600">Instructor: {classItem.instructor}</p>}
                          {classItem.schedule && <p className="text-xs text-gray-500">{classItem.schedule}</p>}
                          {classItem.capacity && (
                            <Badge variant="outline" className="text-xs mt-1">
                              Capacity: {classItem.capacity}
                            </Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-600 text-center py-4">No classes found</p>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <Bot className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No Extracted Data
                </h3>
                <p className="text-gray-600">
                  The migration files haven't been processed by AI yet. Process the files first to see extracted data.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="activity" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Status Updates</CardTitle>
            </CardHeader>
            <CardContent>
              {(migration!.statusUpdates?.length || 0) === 0 ? (
                <div className="text-center py-8">
                  <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No status updates yet</p>
                </div>
              ) : (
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
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Error Messages */}
      {migration!.errorMessage && (
        <Alert className="mt-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Error:</strong> {migration!.errorMessage}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}