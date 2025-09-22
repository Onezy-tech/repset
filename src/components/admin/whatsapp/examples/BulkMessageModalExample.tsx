/**
 * BulkMessageModal Usage Example
 * 
 * Example implementation showing how to use the BulkMessageModal component
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 10.5, 10.6
 */

"use client";

import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { BulkMessageModal } from '../index';

interface Member {
    id: string;
    name: string;
    phone?: string;
}

interface BulkMessageModalExampleProps {
    gymId: string;
    members: Member[];
}

export default function BulkMessageModalExample({ gymId, members }: BulkMessageModalExampleProps) {
    const [selectedMembers, setSelectedMembers] = useState<Member[]>([]);
    const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

    const handleMemberSelection = (member: Member, isSelected: boolean) => {
        if (isSelected) {
            setSelectedMembers(prev => [...prev, member]);
        } else {
            setSelectedMembers(prev => prev.filter(m => m.id !== member.id));
        }
    };

    const handleSelectAll = () => {
        setSelectedMembers(members);
    };

    const handleDeselectAll = () => {
        setSelectedMembers([]);
    };

    const handleOpenBulkModal = () => {
        if (selectedMembers.length > 0) {
            setIsBulkModalOpen(true);
        }
    };

    const handleCloseBulkModal = () => {
        setIsBulkModalOpen(false);
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-white">Members</h2>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleSelectAll}
                        disabled={selectedMembers.length === members.length}
                    >
                        Select All
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleDeselectAll}
                        disabled={selectedMembers.length === 0}
                    >
                        Deselect All
                    </Button>
                    <Button
                        onClick={handleOpenBulkModal}
                        disabled={selectedMembers.length === 0}
                        className="bg-blue-600 hover:bg-blue-700"
                    >
                        Send Bulk WhatsApp ({selectedMembers.length})
                    </Button>
                </div>
            </div>

            {/* Members List */}
            <div className="grid gap-2">
                {members.map((member) => {
                    const isSelected = selectedMembers.some(m => m.id === member.id);
                    return (
                        <div
                            key={member.id}
                            className={`p-3 rounded-lg border cursor-pointer transition-colors ${isSelected
                                    ? 'bg-blue-500/20 border-blue-500/50'
                                    : 'bg-gray-800/50 border-gray-600 hover:bg-gray-800'
                                }`}
                            onClick={() => handleMemberSelection(member, !isSelected)}
                        >
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-white font-medium">{member.name}</p>
                                    {member.phone ? (
                                        <p className="text-gray-400 text-sm">{member.phone}</p>
                                    ) : (
                                        <p className="text-orange-400 text-sm">No phone number</p>
                                    )}
                                </div>
                                <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={(e) => handleMemberSelection(member, e.target.checked)}
                                    className="w-4 h-4"
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Bulk Message Modal */}
            <BulkMessageModal
                isOpen={isBulkModalOpen}
                onClose={handleCloseBulkModal}
                gymId={gymId}
                selectedMembers={selectedMembers}
            />
        </div>
    );
}

/**
 * Example usage in a page component:
 * 
 * ```tsx
 * import BulkMessageModalExample from '@/components/admin/whatsapp/examples/BulkMessageModalExample';
 * 
 * export default function MembersPage() {
 *     const gymId = "your-gym-id";
 *     const members = [
 *         { id: "1", name: "John Doe", phone: "+919876543210" },
 *         { id: "2", name: "Jane Smith", phone: "+919876543211" },
 *         { id: "3", name: "Bob Wilson" }, // No phone number
 *     ];
 * 
 *     return (
 *         <div className="container mx-auto p-6">
 *             <BulkMessageModalExample gymId={gymId} members={members} />
 *         </div>
 *     );
 * }
 * ```
 */