"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { X, Upload, File, Image } from "lucide-react";
import { toast } from "sonner";
import { TicketPriority, GymRole } from "@/types/support";
import { useUploadThing } from "@/lib/uploadthing";
import { validateSupportFiles } from "@/lib/support/utils";
import { SUPPORT_CONSTANTS } from "@/lib/support/constants";
import { formatFileSize } from "@/lib/support/fileUpload";
import { EnhancedFileUpload } from "./EnhancedFileUpload";

interface TicketCreateFormProps {
  dashboardContext: "member" | "staff" | "admin";
  originatingRole: GymRole;
  gymId?: string;
  onSuccess?: (ticketId: string) => void;
}

interface AttachmentFile {
  fileName: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
}

export function TicketCreateForm({
  dashboardContext,
  originatingRole,
  gymId,
  onSuccess,
}: TicketCreateFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState({
    subject: "",
    description: "",
    priority: TicketPriority.MEDIUM,
    category: "",
    tags: [] as string[],
  });
  const [newTag, setNewTag] = useState("");
  const [attachments, setAttachments] = useState<AttachmentFile[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const { startUpload } = useUploadThing("supportAttachments", {
    onClientUploadComplete: (res) => {
      const uploadedFiles =
        res?.map((file) => ({
          fileName: file.name,
          fileUrl: file.url,
          fileSize: file.size,
          mimeType: file.type || "application/octet-stream",
        })) || [];

      setAttachments((prev) => [...prev, ...uploadedFiles]);
      setSelectedFiles([]); // Clear selected files after successful upload
      setIsUploading(false);
      toast.success(`${uploadedFiles.length} file(s) uploaded successfully!`);
    },
    onUploadError: (error) => {
      setIsUploading(false);
      toast.error(`Upload failed: ${error.message}`);
    },
  });

  const createTicket = api.support.tickets.create.useMutation({
    onSuccess: (response) => {
      toast.success("Support ticket created successfully!");
      if (response.success && response.data) {
        if (onSuccess) {
          onSuccess(response.data.id);
        } else {
          router.push(
            `/${gymId}/${dashboardContext}/support/${response.data.id}`
          );
        }
      }
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create ticket");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.subject.trim() || !formData.description.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    createTicket.mutate({
      ...formData,
      dashboardContext,
      originatingRole,
      attachments: attachments.length > 0 ? attachments : undefined,
    });
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()],
      }));
      setNewTag("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  };

  const handleFilesSelected = (files: File[]) => {
    setSelectedFiles(files);
  };

  const handleFileUpload = async (files: File[]) => {
    if (files.length === 0) return;

    // Validate files
    const validation = validateSupportFiles(files);
    if (!validation.isValid) {
      validation.errors.forEach((error) => toast.error(error));
      return;
    }

    // Check total file limit
    if (
      attachments.length + files.length >
      SUPPORT_CONSTANTS.MAX_FILES_PER_TICKET
    ) {
      toast.error(
        `Maximum ${SUPPORT_CONSTANTS.MAX_FILES_PER_TICKET} files allowed per ticket`
      );
      return;
    }

    setIsUploading(true);
    try {
      await startUpload(files);
    } catch (error) {
      setIsUploading(false);
      toast.error("Failed to upload files");
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };



  const getFileIcon = (mimeType: string) => {
    // eslint-disable-next-line jsx-a11y/alt-text
    if (mimeType.startsWith("image/")) return <Image className="h-4 w-4" />;
    return <File className="h-4 w-4" />;
  };

  const getContextTitle = () => {
    switch (dashboardContext) {
      case "member":
        return "Member Support Request";
      case "staff":
        return "Staff Support Request";
      case "admin":
        return "Admin Support Request";
      default:
        return "Support Request";
    }
  };

  const getContextDescription = () => {
    switch (dashboardContext) {
      case "member":
        return "Submit a support request for membership-related issues";
      case "staff":
        return "Submit a support request for staff-related issues";
      case "admin":
        return "Submit a support request for administrative issues";
      default:
        return "Submit a support request";
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {getContextTitle()}
          <Badge variant="outline" className="capitalize">
            {dashboardContext}
          </Badge>
        </CardTitle>
        <CardDescription>{getContextDescription()}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="subject">Subject *</Label>
            <Input
              id="subject"
              placeholder="Brief description of your issue"
              value={formData.subject}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, subject: e.target.value }))
              }
              maxLength={200}
              required
            />
            <p className="text-sm text-muted-foreground">
              {formData.subject.length}/200 characters
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              placeholder="Detailed description of your issue..."
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              rows={6}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={formData.priority}
                onValueChange={(value: TicketPriority) =>
                  setFormData((prev) => ({ ...prev, priority: value }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={TicketPriority.LOW}>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-500" />
                      Low
                    </div>
                  </SelectItem>
                  <SelectItem value={TicketPriority.MEDIUM}>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-yellow-500" />
                      Medium
                    </div>
                  </SelectItem>
                  <SelectItem value={TicketPriority.HIGH}>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-orange-500" />
                      High
                    </div>
                  </SelectItem>
                  <SelectItem value={TicketPriority.URGENT}>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-500" />
                      Urgent
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Input
                id="category"
                placeholder="e.g., Technical, Billing, General"
                value={formData.category}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, category: e.target.value }))
                }
                maxLength={100}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Add a tag..."
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) =>
                  e.key === "Enter" && (e.preventDefault(), addTag())
                }
              />
              <Button type="button" onClick={addTag} variant="outline">
                Add
              </Button>
            </div>
            {formData.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="secondary"
                    className="flex items-center gap-1"
                  >
                    {tag}
                    <X
                      className="h-3 w-3 cursor-pointer"
                      onClick={() => removeTag(tag)}
                    />
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label>Attachments (Optional)</Label>
            <EnhancedFileUpload
              onFilesSelected={handleFilesSelected}
              maxFiles={SUPPORT_CONSTANTS.MAX_FILES_PER_TICKET}
              maxFileSize={4 * 1024 * 1024} // 4MB
              allowedTypes={[
                'image/jpeg', 'image/png', 'image/gif', 'image/webp',
                'application/pdf', 'text/plain'
              ]}
              disabled={isUploading}
            />

            {selectedFiles.length > 0 && (
              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                <span className="text-sm text-blue-800">
                  {selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''} ready to upload
                </span>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleFileUpload(selectedFiles)}
                  disabled={isUploading}
                >
                  {isUploading ? "Uploading..." : "Upload Files"}
                </Button>
              </div>
            )}

            {attachments.length > 0 && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Uploaded Files:</Label>
                {attachments.map((attachment, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-2 bg-green-50 rounded-md border border-green-200"
                  >
                    <div className="flex items-center gap-2">
                      {getFileIcon(attachment.mimeType)}
                      <div className="flex flex-col">
                        <span className="text-sm font-medium truncate max-w-[200px]">
                          {attachment.fileName}
                        </span>
                        <span className="text-xs text-green-600">
                          {formatFileSize(attachment.fileSize)} • Uploaded
                        </span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeAttachment(index)}
                      className="h-8 w-8 p-0 text-red-600 hover:bg-red-50"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createTicket.isPending || isUploading}
            >
              {createTicket.isPending
                ? "Creating..."
                : isUploading
                ? "Uploading..."
                : "Create Ticket"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
