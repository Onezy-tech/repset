'use client';

import { LegalPageData, LegalPageType } from '@/lib/legal-data';
import { useState } from 'react';

interface LegalContentManagerProps {
    pageType: LegalPageType;
    initialData: LegalPageData;
    onSave?: (data: LegalPageData) => void;
}

/**
 * Admin component for managing legal page content
 * This would typically be used in an admin dashboard
 */
export default function LegalContentManager({
    pageType,
    initialData,
    onSave
}: LegalContentManagerProps) {
    const [data, setData] = useState<LegalPageData>(initialData);
    const [isEditing, setIsEditing] = useState(false);

    const handleSave = () => {
        onSave?.(data);
        setIsEditing(false);
    };

    const updateSection = (sectionIndex: number, field: string, value: any) => {
        const newData = { ...data };
        const section = newData.sections[sectionIndex];
        if (section) {
            newData.sections[sectionIndex] = {
                ...section,
                content: {
                    ...section.content,
                    [field]: value
                }
            };
            setData(newData);
        }
    };

    if (!isEditing) {
        return (
            <div className="bg-gray-800 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white">
                        {data.title} Content Management
                    </h3>
                    <button
                        onClick={() => setIsEditing(true)}
                        className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                    >
                        Edit Content
                    </button>
                </div>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">
                            Last Updated
                        </label>
                        <p className="text-gray-400">{data.lastUpdated}</p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">
                            Contact Email
                        </label>
                        <p className="text-gray-400">{data.contactEmail}</p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-1">
                            Sections
                        </label>
                        <p className="text-gray-400">{data.sections.length} sections configured</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-gray-800 rounded-lg p-6">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-white">
                    Edit {data.title}
                </h3>
                <div className="space-x-2">
                    <button
                        onClick={() => setIsEditing(false)}
                        className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                    >
                        Save Changes
                    </button>
                </div>
            </div>

            <div className="space-y-6">
                {/* Basic Info */}
                <div className="grid md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                            Title
                        </label>
                        <input
                            type="text"
                            value={data.title}
                            onChange={(e) => setData({ ...data, title: e.target.value })}
                            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                            Subtitle
                        </label>
                        <input
                            type="text"
                            value={data.subtitle}
                            onChange={(e) => setData({ ...data, subtitle: e.target.value })}
                            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                            Contact Email
                        </label>
                        <input
                            type="email"
                            value={data.contactEmail}
                            onChange={(e) => setData({ ...data, contactEmail: e.target.value })}
                            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                            Last Updated
                        </label>
                        <input
                            type="text"
                            value={data.lastUpdated}
                            onChange={(e) => setData({ ...data, lastUpdated: e.target.value })}
                            className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-red-500"
                        />
                    </div>
                </div>

                {/* Sections */}
                <div>
                    <h4 className="text-md font-semibold text-white mb-4">Sections</h4>
                    <div className="space-y-4">
                        {data.sections.map((section, index) => (
                            <div key={section.id} className="bg-gray-700 rounded-lg p-4">
                                <div className="flex items-center justify-between mb-3">
                                    <h5 className="font-medium text-white">{section.title}</h5>
                                    <span className="text-sm text-gray-400">ID: {section.id}</span>
                                </div>

                                {/* Section intro text editor */}
                                {section.content?.intro && (
                                    <div className="mb-3">
                                        <label className="block text-sm font-medium text-gray-300 mb-1">
                                            Introduction Text
                                        </label>
                                        <textarea
                                            value={section.content.intro}
                                            onChange={(e) => updateSection(index, 'intro', e.target.value)}
                                            rows={3}
                                            className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500 resize-none"
                                        />
                                    </div>
                                )}

                                {/* Section description editor */}
                                {section.content?.description && (
                                    <div className="mb-3">
                                        <label className="block text-sm font-medium text-gray-300 mb-1">
                                            Description
                                        </label>
                                        <textarea
                                            value={section.content.description}
                                            onChange={(e) => updateSection(index, 'description', e.target.value)}
                                            rows={2}
                                            className="w-full px-3 py-2 bg-gray-600 border border-gray-500 rounded-lg text-white focus:outline-none focus:border-red-500 resize-none"
                                        />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

/**
 * Hook for managing legal content updates
 */
export function useLegalContentManager() {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const updateLegalContent = async (pageType: LegalPageType, data: LegalPageData) => {
        setIsLoading(true);
        setError(null);

        try {
            // This would typically make an API call to update the content
            // For now, we'll just simulate the update
            await new Promise(resolve => setTimeout(resolve, 1000));

            console.log(`Updated ${pageType} content:`, data);

            // In a real implementation, you might:
            // 1. Send to an API endpoint
            // 2. Update a database
            // 3. Regenerate static files
            // 4. Clear caches

        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to update content');
        } finally {
            setIsLoading(false);
        }
    };

    return {
        updateLegalContent,
        isLoading,
        error
    };
}