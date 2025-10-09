
'use client';

import { api } from '@/trpc';
import { useState } from 'react';
import { toast } from 'sonner';

interface CreatePlanModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function CreatePlanModal({ isOpen, onClose }: CreatePlanModalProps) {
    const [isSuccess, setIsSuccess] = useState(false);
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        duration: 'monthly',
        trialDuration: '',
        gymLimit: '',
        tier: '1',
        features: [] as string[],
        status: 'active'
    });

    const createPlanMutation = api.superAdmin.platformPlans.createPlatformPlan.useMutation({
        onSuccess: (data) => {
            setIsSuccess(true);
            toast.success("Plan created successfully!");
        },
        onError: (error) => {
            toast.error(error.message || "Failed to create plan");
            setErrors({ submit: error.message || "Failed to create plan" });
        },
    });

    const [newFeature, setNewFeature] = useState('');

    const availableFeatures = [
        'Basic Analytics',
        'Advanced Analytics',
        'AI Analytics',
        'Member Management',
        'Multiple Gyms',
        'Unlimited Gyms',
        'Email Support',
        'Chat Support',
        'Priority Support',
        '24/7 Support',
        'Custom Branding',
        'API Access',
        'Custom Integrations',
        'Mobile App',
        'Dedicated Manager'
    ];

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const statusMap: { [key: string]: "ACTIVE" | "INACTIVE" } = {
                'active': 'ACTIVE',
                'inactive': 'INACTIVE'
            };

            await createPlanMutation.mutateAsync({
                name: formData.name.trim(),
                description: formData.description.trim(),
                price: Number(formData.price),
                duration: formData.duration === 'monthly' ? 30 : 365, // Convert to days
                trialDuration: formData.trialDuration ? Number(formData.trialDuration) : 0,
                gymLimit: formData.gymLimit ? Number(formData.gymLimit) : 1,
                tier: Number(formData.tier),
                features: formData.features,
                status: statusMap[formData.status],
            });
        } catch (err) {
            process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error(err);
        }
        onClose();
    };

    const addFeature = (feature: string) => {
        if (!formData.features.includes(feature)) {
            setFormData(prev => ({
                ...prev,
                features: [...prev.features, feature]
            }));
        }
    };

    const removeFeature = (feature: string) => {
        setFormData(prev => ({
            ...prev,
            features: prev.features.filter(f => f !== feature)
        }));
    };

    const addCustomFeature = () => {
        if (newFeature && !formData.features.includes(newFeature)) {
            setFormData(prev => ({
                ...prev,
                features: [...prev.features, newFeature]
            }));
            setNewFeature('');
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b border-gray-800">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-semibold text-white">Create New Plan</h2>
                        <button
                            onClick={onClose}
                            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 rounded"
                        >
                            <i className="ri-close-line"></i>
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* Basic Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Plan Name</label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400"
                                placeholder="e.g., Professional"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white pr-8"
                            >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Plan Tier</label>
                            <select
                                value={formData.tier}
                                onChange={(e) => setFormData(prev => ({ ...prev, tier: e.target.value }))}
                                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white pr-8"
                                required
                            >
                                <option value="1">Tier 1 - Starter</option>
                                <option value="2">Tier 2 - Professional</option>
                                <option value="3">Tier 3 - Enterprise</option>
                                <option value="4">Tier 4 - Premium</option>
                                <option value="5">Tier 5 - Ultimate</option>
                            </select>
                            <p className="text-xs text-gray-400 mt-1">Higher tiers unlock more features automatically</p>
                        </div>

                        <div></div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                            className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 h-20"
                            placeholder="Describe what this plan offers..."
                            required
                        />
                    </div>

                    {/* Pricing */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Price ($)</label>
                            <input
                                type="number"
                                value={formData.price}
                                onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400"
                                placeholder="29.99"
                                min="0"
                                step="0.01"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Billing Duration</label>
                            <select
                                value={formData.duration}
                                onChange={(e) => setFormData(prev => ({ ...prev, duration: e.target.value }))}
                                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white pr-8"
                            >
                                <option value="monthly">Monthly</option>
                                <option value="yearly">Yearly</option>
                            </select>
                        </div>
                    </div>

                    {/* Trial Duration */}
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Trial Duration (days)</label>
                        <input
                            type="number"
                            value={formData.trialDuration}
                            onChange={(e) => setFormData(prev => ({ ...prev, trialDuration: e.target.value }))}
                            className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400"
                            placeholder="7"
                            min="0"
                        />
                        <p className="text-xs text-gray-400 mt-1">Enter 0 for no trial period</p>
                    </div>

                    {/* Gym Limit */}
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Gym Limit</label>
                        <div className="flex gap-4">
                            <input
                                type="number"
                                value={formData.gymLimit}
                                onChange={(e) => setFormData(prev => ({ ...prev, gymLimit: e.target.value }))}
                                className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400"
                                placeholder="Enter number or leave empty for unlimited"
                                min="1"
                            />
                            <button
                                type="button"
                                onClick={() => setFormData(prev => ({ ...prev, gymLimit: '' }))}
                                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg whitespace-nowrap"
                            >
                                Unlimited
                            </button>
                        </div>
                        <p className="text-xs text-gray-400 mt-1">Leave empty for unlimited gyms</p>
                    </div>

                    {/* Features */}
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Plan Features</label>

                        {/* Selected Features */}
                        {formData.features.length > 0 && (
                            <div className="mb-4 p-3 bg-gray-800/50 rounded-lg">
                                <div className="flex flex-wrap gap-2">
                                    {formData.features.map((feature, index) => (
                                        <span
                                            key={index}
                                            className="px-3 py-1 bg-blue-500/10 text-blue-400 rounded-lg text-sm flex items-center gap-2"
                                        >
                                            {feature}
                                            <button
                                                type="button"
                                                onClick={() => removeFeature(feature)}
                                                className="w-4 h-4 flex items-center justify-center hover:text-red-400"
                                            >
                                                <i className="ri-close-line text-xs"></i>
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Available Features */}
                        <div className="mb-4">
                            <p className="text-sm text-gray-400 mb-2">Select from available features:</p>
                            <div className="flex flex-wrap gap-2">
                                {availableFeatures
                                    .filter(feature => !formData.features.includes(feature))
                                    .map((feature, index) => (
                                        <button
                                            key={index}
                                            type="button"
                                            onClick={() => addFeature(feature)}
                                            className="px-3 py-1 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm border border-gray-700"
                                        >
                                            + {feature}
                                        </button>
                                    ))}
                            </div>
                        </div>

                        {/* Custom Feature */}
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={newFeature}
                                onChange={(e) => setNewFeature(e.target.value)}
                                className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400"
                                placeholder="Add custom feature..."
                            />
                            <button
                                type="button"
                                onClick={addCustomFeature}
                                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg"
                            >
                                Add
                            </button>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-800">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg whitespace-nowrap"
                        >
                            Create Plan
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
