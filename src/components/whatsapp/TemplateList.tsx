/**
 * Template List Component
 * 
 * Displays and manages WhatsApp templates
 * Requirements: 3.6, 4.6, 14.1, 14.5
 */

'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { api } from '@/lib/api';
import { Copy, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';

type TemplateStatus = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';

interface Template {
    id: string;
    name: string;
    category: string;
    status: string;
    variables: string[];
    createdAt: Date;
    isMapped: boolean;
}

export function TemplateList() {
    const [statusFilter, setStatusFilter] = useState<TemplateStatus>('ALL');
    const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; templateId: string; name: string; isMapped: boolean }>({
        open: false,
        templateId: '',
        name: '',
        isMapped: false,
    });

    const utils = api.useUtils();

    // Queries
    const { data: templatesData, isLoading } = api.admin.whatsappTemplate.listTemplates.useQuery();

    // Mutations
    const syncMutation = api.admin.whatsappTemplate.syncTemplateStatus.useMutation({
        onSuccess: () => {
            void utils.admin.whatsappTemplate.listTemplates.invalidate();
        },
    });

    const deleteMutation = api.admin.whatsappTemplate.deleteTemplate.useMutation({
        onSuccess: () => {
            void utils.admin.whatsappTemplate.listTemplates.invalidate();
            setDeleteDialog({ open: false, templateId: '', name: '', isMapped: false });
        },
    });

    const templates = (templatesData?.data?.templates || []) as Template[];
    const filteredTemplates =
        statusFilter === 'ALL'
            ? templates
            : templates.filter((t: Template) => t.status === statusFilter);

    const handleSync = async () => {
        await syncMutation.mutateAsync({});
    };

    const handleDelete = (templateId: string, name: string, isMapped: boolean) => {
        setDeleteDialog({ open: true, templateId, name, isMapped });
    };

    const confirmDelete = async () => {
        await deleteMutation.mutateAsync({ templateId: deleteDialog.templateId });
    };

    const getStatusBadge = (status: string) => {
        const variants: Record<string, 'default' | 'secondary' | 'destructive'> = {
            PENDING: 'secondary',
            APPROVED: 'default',
            REJECTED: 'destructive',
        };
        return <Badge variant={variants[status] || 'secondary'}>{status}</Badge>;
    };

    if (isLoading) {
        return <div>Loading templates...</div>;
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as TemplateStatus)}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="ALL">All Templates</SelectItem>
                            <SelectItem value="PENDING">Pending</SelectItem>
                            <SelectItem value="APPROVED">Approved</SelectItem>
                            <SelectItem value="REJECTED">Rejected</SelectItem>
                        </SelectContent>
                    </Select>
                    <span className="text-sm text-muted-foreground">
                        {filteredTemplates.length} template(s)
                    </span>
                </div>

                <Button onClick={handleSync} disabled={syncMutation.isPending} variant="outline">
                    {syncMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <RefreshCw className="mr-2 h-4 w-4" />
                    )}
                    Sync Status
                </Button>
            </div>

            <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Variables</TableHead>
                            <TableHead>Created</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredTemplates.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center text-muted-foreground">
                                    No templates found
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredTemplates.map((template: Template) => (
                                <TableRow key={template.id}>
                                    <TableCell className="font-medium">{template.name}</TableCell>
                                    <TableCell>{template.category}</TableCell>
                                    <TableCell>{getStatusBadge(template.status)}</TableCell>
                                    <TableCell>{template.variables.length}</TableCell>
                                    <TableCell>{new Date(template.createdAt).toLocaleDateString()}</TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button size="sm" variant="ghost" title="Duplicate">
                                                <Copy className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => handleDelete(template.id, template.name, template.isMapped)}
                                                title="Delete"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Template?</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete the template "{deleteDialog.name}"?
                            {deleteDialog.isMapped && (
                                <span className="block mt-2 text-yellow-600 font-medium">
                                    Warning: This template is currently mapped to event triggers. Deleting it will
                                    remove those mappings.
                                </span>
                            )}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setDeleteDialog({ open: false, templateId: '', name: '', isMapped: false })}
                        >
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={confirmDelete} disabled={deleteMutation.isPending}>
                            {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
