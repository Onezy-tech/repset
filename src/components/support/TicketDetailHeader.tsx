"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Edit,
  Save,
  X,
  Calendar,
  User,
  Clock,
  AlertCircle,
  Tag,
  Settings,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { TicketStatus, TicketPriority, GymRole } from "@/types/support";
import type { TicketStatus as PrismaTicketStatus, TicketPriority as PrismaTicketPriority, GymRole as PrismaGymRole } from "@prisma/client";

interface TicketDetailHeaderProps {
  ticket: {
    id: string;
    ticketNumber: string;
    subject: string;
    description: string;
    status: PrismaTicketStatus;
    priority: PrismaTicketPriority;
    category?: string | null;
    tags: string[];
    createdAt: Date;
    updatedAt: Date;
    originatingRole: PrismaGymRole;
    dashboardContext: string;
    createdByUser: {
      name: string | null;
      email: string;
    };
    satisfactionScore?: number | null;
  };
  currentUser: {
    id: string;
    platformRoles: string;
  };
  onUpdate?: (updates: {
    subject?: string;
    description?: string;
    status?: PrismaTicketStatus;
    priority?: PrismaTicketPriority;
    category?: string | null;
    tags?: string[];
    satisfactionScore?: number | null;
  }) => Promise<void>;
  isUpdating?: boolean;
  canEdit?: boolean;
  canChangeStatus?: boolean;
}

export function TicketDetailHeader({
  ticket,
  currentUser,
  onUpdate,
  isUpdating = false,
  canEdit = false,
  canChangeStatus = false,
}: TicketDetailHeaderProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    subject: ticket.subject,
    description: ticket.description,
    priority: ticket.priority,
    category: ticket.category || "",
    tags: [...ticket.tags],
  });
  const [newTag, setNewTag] = useState("");

  // Check if current user is the ticket creator
  const isCreator = currentUser.id === ticket.createdByUser.email; // Assuming email is used as ID
  const isSuperAdmin = currentUser.platformRoles === "SUPERADMIN";

  // Determine permissions
  const canEditTicket = canEdit || isCreator || isSuperAdmin;
  const canManageStatus = canChangeStatus || isSuperAdmin;

  const getPriorityColor = (priority: PrismaTicketPriority) => {
    switch (priority) {
      case "LOW":
        return "bg-green-100 text-green-800 border-green-200";
      case "MEDIUM":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "HIGH":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "URGENT":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusColor = (status: PrismaTicketStatus) => {
    switch (status) {
      case "OPEN":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "PENDING":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "RESOLVED":
        return "bg-green-100 text-green-800 border-green-200";
      case "CLOSED":
        return "bg-gray-100 text-gray-800 border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getRoleColor = (role: PrismaGymRole) => {
    switch (role) {
      case "MEMBER":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "STAFF":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "ADMIN":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const handleStatusChange = async (newStatus: PrismaTicketStatus) => {
    if (!onUpdate) return;

    try {
      await onUpdate({ status: newStatus });
      toast.success("Ticket status updated successfully");
    } catch (error) {
      toast.error("Failed to update ticket status");
    }
  };

  const handleEditSubmit = async () => {
    if (!onUpdate) return;

    try {
      await onUpdate({
        subject: editForm.subject,
        description: editForm.description,
        priority: editForm.priority,
        category: editForm.category || undefined,
        tags: editForm.tags,
      });
      setIsEditDialogOpen(false);
      toast.success("Ticket updated successfully");
    } catch (error) {
      toast.error("Failed to update ticket");
    }
  };

  const addTag = () => {
    if (newTag.trim() && !editForm.tags.includes(newTag.trim())) {
      setEditForm((prev) => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()],
      }));
      setNewTag("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setEditForm((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }));
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <CardTitle className="text-2xl font-bold">
                {ticket.ticketNumber}
              </CardTitle>
              <Badge
                variant="outline"
                className={`${getStatusColor(ticket.status)} border`}
              >
                {ticket.status}
              </Badge>
              <Badge
                variant="outline"
                className={`${getPriorityColor(ticket.priority)} border`}
              >
                <AlertCircle className="w-3 h-3 mr-1" />
                {ticket.priority}
              </Badge>
            </div>
            <h1 className="text-xl font-semibold text-gray-900 mb-2">
              {ticket.subject}
            </h1>
            <p className="text-gray-600 leading-relaxed">
              {ticket.description}
            </p>
          </div>
          <div className="flex items-center gap-2 ml-4">
            {canEditTicket && (
              <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Edit className="w-4 h-4 mr-1" />
                    Edit
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Edit Ticket</DialogTitle>
                    <DialogDescription>
                      Update the ticket details below.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-subject">Subject</Label>
                      <Input
                        id="edit-subject"
                        value={editForm.subject}
                        onChange={(e) =>
                          setEditForm((prev) => ({
                            ...prev,
                            subject: e.target.value,
                          }))
                        }
                        maxLength={200}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="edit-description">Description</Label>
                      <Textarea
                        id="edit-description"
                        value={editForm.description}
                        onChange={(e) =>
                          setEditForm((prev) => ({
                            ...prev,
                            description: e.target.value,
                          }))
                        }
                        rows={4}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="edit-priority">Priority</Label>
                        <Select
                          value={editForm.priority}
                          onValueChange={(value: PrismaTicketPriority) =>
                            setEditForm((prev) => ({
                              ...prev,
                              priority: value,
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="LOW">
                              Low
                            </SelectItem>
                            <SelectItem value="MEDIUM">
                              Medium
                            </SelectItem>
                            <SelectItem value="HIGH">
                              High
                            </SelectItem>
                            <SelectItem value="URGENT">
                              Urgent
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit-category">Category</Label>
                        <Input
                          id="edit-category"
                          value={editForm.category}
                          onChange={(e) =>
                            setEditForm((prev) => ({
                              ...prev,
                              category: e.target.value,
                            }))
                          }
                          placeholder="e.g., Technical, Billing"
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
                      {editForm.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {editForm.tags.map((tag) => (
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
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setIsEditDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button onClick={handleEditSubmit} disabled={isUpdating}>
                      {isUpdating ? "Saving..." : "Save Changes"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
            {canManageStatus && (
              <Select
                value={ticket.status}
                onValueChange={(value: PrismaTicketStatus) =>
                  handleStatusChange(value)
                }
                disabled={isUpdating}
              >
                <SelectTrigger className="w-32">
                  <Settings className="w-4 h-4 mr-1" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="OPEN">Open</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="RESOLVED">Resolved</SelectItem>
                  <SelectItem value="CLOSED">Closed</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <User className="w-4 h-4" />
            <span className="font-medium">Created by:</span>
            <span>{ticket.createdByUser.name || ticket.createdByUser.email}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Calendar className="w-4 h-4" />
            <span className="font-medium">Created:</span>
            <span>{format(new Date(ticket.createdAt), "MMM d, yyyy")}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Clock className="w-4 h-4" />
            <span className="font-medium">Updated:</span>
            <span>{format(new Date(ticket.updatedAt), "MMM d, yyyy")}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Badge
              variant="outline"
              className={`${getRoleColor(ticket.originatingRole)} border text-xs`}
            >
              {ticket.originatingRole}
            </Badge>
            <span className="text-xs text-gray-500">
              ({ticket.dashboardContext})
            </span>
          </div>
        </div>

        {/* Category and Tags */}
        <div className="flex flex-wrap items-center gap-2">
          {ticket.category && (
            <div className="flex items-center gap-1">
              <span className="text-sm font-medium text-gray-600">Category:</span>
              <Badge variant="outline" className="text-xs">
                {ticket.category}
              </Badge>
            </div>
          )}
          {ticket.tags.length > 0 && (
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-gray-500" />
              <div className="flex flex-wrap gap-1">
                {ticket.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Satisfaction Score */}
        {ticket.satisfactionScore && (
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-green-800">
                Satisfaction Score:
              </span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <div
                    key={star}
                    className={`w-4 h-4 ${
                      star <= ticket.satisfactionScore!
                        ? "text-yellow-400"
                        : "text-gray-300"
                    }`}
                  >
                    ★
                  </div>
                ))}
                <span className="text-sm text-green-700 ml-1">
                  ({ticket.satisfactionScore}/5)
                </span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}