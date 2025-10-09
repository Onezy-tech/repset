
'use client';

import { api } from '@/trpc';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { EditPlanModalProps } from './types';





export default function EditPlanModal({ isOpen, onClose, plan, onDataChange }: EditPlanModalProps) {
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        duration: 'monthly',
        trialDuration: '',
        gymLimit: '',
        features: [] as string[],
        razorpayPlanId: '',
        status: 'active'
    });

    const [newFeature, setNewFeature] = useState('');

    const utils = api.useUtils();

    // Test Razorpay connection
    const { data: razorpayConnectionTest } = api.superAdmin.planManagement.testRazorpayConnection.useQuery();

    const updatePlanMutation = api.superAdmin.planManagement.updatePlatformPlan.useMutation({
        onSuccess: () => {
            toast.success('Plan updated successfully!');
            utils.superAdmin.getPlatformPlans.getAllPlatformPlans.invalidate();
            onClose();
        },
        onError: (error) => {
            toast.error(error.message || 'Failed to update plan');
        },
    });

    const createRazorpayPlanMutation = api.superAdmin.planManagement.createRazorpayPlan.useMutation({
        onSuccess: (data) => {
            console.log('Razorpay plan created successfully:', data);
            setFormData(prev => ({
                ...prev,
                razorpayPlanId: data.data.razorpayPlanId
            }));
            toast.success(`Razorpay plan created successfully! Plan ID: ${data.data.razorpayPlanId}`);
            utils.superAdmin.getPlatformPlans.getAllPlatformPlans.invalidate();
        },
        onError: (error) => {
            console.error('Failed to create Razorpay plan:', error);
            toast.error(`Failed to create Razorpay plan: ${error.message}`);
        },
    });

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

    useEffect(() => {
        if (plan) {
            console.log('Plan data received:', {
                id: plan.id,
                name: plan.name,
                price: plan.price,
                priceNumber: plan.priceNumber,
                trialDuration: plan.trialDuration,
                gymLimit: plan.gymLimit,
                features: plan.features,
                razorpayPlanId: plan.razorpayPlanId
            }); // Debug log

            // Convert duration label back to form value
            const getDurationFromLabel = (label: string): string => {
                if (label.toLowerCase().includes('month')) return 'monthly';
                if (label.toLowerCase().includes('quarter')) return 'quarterly';
                if (label.toLowerCase().includes('year')) return 'yearly';
                return 'monthly';
            };

            setFormData({
                name: plan.name || '',
                description: plan.description || '',
                price: plan.price?.toString() || '0',
                duration: getDurationFromLabel(plan.durationLabel || 'monthly'),
                trialDuration: (plan.trialDuration && plan.trialDuration > 0) ? plan.trialDuration.toString() : '',
                gymLimit: (plan.gymLimit && plan.gymLimit !== -1) ? plan.gymLimit.toString() : '',
                features: Array.isArray(plan.features) ? plan.features : [],
                razorpayPlanId: plan.razorpayPlanId || '',
                status: (plan.status || plan.statusRaw) === 'ACTIVE' ? 'active' : 'inactive'
            });
        }
    }, [plan]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!plan?.id) return;

        // Validate required fields
        if (!formData.name.trim()) {
            toast.error('Plan name is required');
            return;
        }

        if (!formData.price || parseFloat(formData.price) <= 0) {
            toast.error('Valid price is required');
            return;
        }

        // Convert duration string to number (in days)
        const getDurationInDays = (duration: string): number => {
            switch (duration) {
                case 'monthly': return 30;
                case 'quarterly': return 90;
                case 'yearly': return 365;
                default: return 30;
            }
        };

        // Parse and validate trial duration
        const trialDurationValue = formData.trialDuration ? parseInt(formData.trialDuration) : 0;
        if (trialDurationValue < 0 || trialDurationValue > 365) {
            toast.error('Trial duration must be between 0 and 365 days');
            return;
        }

        // Parse and validate gym limit
        const gymLimitValue = formData.gymLimit ? parseInt(formData.gymLimit) : -1;
        if (gymLimitValue !== -1 && (gymLimitValue < 1 || gymLimitValue > 10000)) {
            toast.error('Gym limit must be between 1 and 10,000 or unlimited');
            return;
        }

        console.log('Submitting plan update:', {
            id: plan.id,
            name: formData.name,
            price: parseFloat(formData.price),
            trialDuration: trialDurationValue || undefined,
            gymLimit: gymLimitValue,
        });

        updatePlanMutation.mutate({
            id: plan.id,
            name: formData.name.trim(),
            description: formData.description.trim(),
            price: parseFloat(formData.price),
            duration: getDurationInDays(formData.duration),
            trialDuration: trialDurationValue || undefined,
            gymLimit: gymLimitValue,
            features: formData.features,
            status: formData.status === 'active' ? 'ACTIVE' : 'INACTIVE',
            razorpayPlanId: formData.razorpayPlanId || undefined
        });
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

    const handleCreateRazorpayPlan = () => {
        if (!plan?.id) {
            toast.error('Plan ID is required');
            return;
        }

        if (!formData.name || !formData.price || !formData.duration) {
            toast.error('Please fill in plan name, price, and duration before creating Razorpay plan');
            return;
        }

        createRazorpayPlanMutation.mutate({
            planId: plan.id
        });
    };

    if (!isOpen || !plan) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b border-gray-800">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-semibold text-white">Edit Plan: {plan.name}</h2>
                        <button
                            onClick={onClose}
                            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 rounded"
                        >
                            <i className="ri-close-line"></i>
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* Plan Statistics */}
                    <div className="grid grid-cols-3 gap-4 p-4 bg-gray-800/30 rounded-lg">
                        <div className="text-center">
                            <div className="text-2xl font-bold text-white">{(plan.activeSubscriptions || plan.subscriptions || 0).toLocaleString()}</div>
                            <div className="text-xs text-gray-400">Active Subscriptions</div>
                        </div>
                        <div className="text-center">
                            <div className="text-2xl font-bold text-green-400">₹{(plan.totalRevenue || 0).toLocaleString()}</div>
                            <div className="text-xs text-gray-400">Total Revenue</div>
                        </div>
                        <div className="text-center">
                            <div className="text-2xl font-bold text-blue-400">{plan.createdAt ? new Date(plan.createdAt).toLocaleDateString() : 'N/A'}</div>
                            <div className="text-xs text-gray-400">Created Date</div>
                        </div>
                    </div>

                    {/* Basic Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Plan Name</label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400"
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
                            <p className="text-xs text-gray-400 mt-1">
                                Active plans are available for new subscriptions
                            </p>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                        <textarea
                            value={formData.description}
                            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                            className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 h-20"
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
                                <option value="quarterly">Quarterly</option>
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
                            min="0"
                            max="365"
                            placeholder="Enter trial duration in days (0 for no trial)"
                        />
                        <p className="text-xs text-gray-400 mt-1">
                            {!formData.trialDuration || formData.trialDuration === '0'
                                ? 'No trial period for this plan'
                                : `${formData.trialDuration} day${parseInt(formData.trialDuration) !== 1 ? 's' : ''} free trial`
                            }
                        </p>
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
                                className={`px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${!formData.gymLimit
                                    ? 'bg-green-600 text-white'
                                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                                    }`}
                            >
                                {!formData.gymLimit ? '✓ Unlimited' : 'Set Unlimited'}
                            </button>
                        </div>
                        <p className="text-xs text-gray-400 mt-1">
                            {!formData.gymLimit
                                ? 'This plan allows unlimited gyms'
                                : `This plan allows up to ${formData.gymLimit} gym${parseInt(formData.gymLimit) !== 1 ? 's' : ''}`
                            }
                        </p>
                    </div>

                    {/* Razorpay Integration */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="block text-sm font-medium text-gray-300">Razorpay Integration</label>
                            <div className="flex items-center gap-2">
                                <div className={`w-2 h-2 rounded-full ${razorpayConnectionTest?.success ? 'bg-green-400' : 'bg-red-400'}`}></div>
                                <span className="text-xs text-gray-400">
                                    {razorpayConnectionTest?.success ? 'Connected' : 'Disconnected'}
                                </span>
                            </div>
                        </div>

                        {!formData.razorpayPlanId ? (
                            <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                                <div className="flex items-center gap-3 mb-3">
                                    <i className="ri-alert-line text-orange-400"></i>
                                    <div>
                                        <h4 className="font-medium text-orange-400">Not Integrated with Razorpay</h4>
                                        <p className="text-sm text-gray-300">This plan is not connected to Razorpay for payment processing.</p>
                                    </div>
                                </div>

                                {!razorpayConnectionTest?.success && (
                                    <div className="mb-3 p-2 bg-red-500/10 border border-red-500/20 rounded text-xs text-red-400">
                                        <i className="ri-error-warning-line mr-1"></i>
                                        Razorpay connection failed. Please check your API credentials.
                                    </div>
                                )}

                                <button
                                    type="button"
                                    onClick={handleCreateRazorpayPlan}
                                    disabled={createRazorpayPlanMutation.isPending || !razorpayConnectionTest?.success}
                                    className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-sm flex items-center gap-2 disabled:opacity-50"
                                >
                                    {createRazorpayPlanMutation.isPending && (
                                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                    )}
                                    {createRazorpayPlanMutation.isPending ? 'Creating...' : 'Create Razorpay Plan'}
                                </button>
                            </div>
                        ) : (
                            <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                                <div className="flex items-center gap-3 mb-2">
                                    <i className="ri-check-line text-green-400"></i>
                                    <h4 className="font-medium text-green-400">Integrated with Razorpay</h4>
                                </div>
                                <div className="text-sm text-gray-300 mb-2">
                                    Plan ID: <span className="font-mono text-green-400">{formData.razorpayPlanId}</span>
                                </div>
                                <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded text-xs text-blue-400 mb-2">
                                    <i className="ri-information-line mr-1"></i>
                                    When you update this plan, it will also be updated in Razorpay automatically.
                                </div>
                                <p className="text-xs text-gray-400">
                                    This plan is connected to Razorpay and can process payments automatically.
                                </p>
                            </div>
                        )}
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

                    {/* Danger Zone */}
                    {(plan.activeSubscriptions || plan.subscriptions || 0) > 0 && (
                        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                            <div className="flex items-center gap-3 mb-2">
                                <i className="ri-alert-line text-red-400"></i>
                                <h4 className="font-medium text-red-400">Danger Zone</h4>
                            </div>
                            <p className="text-sm text-gray-300 mb-3">
                                This plan has {(plan.activeSubscriptions || plan.subscriptions || 0)} active subscriptions. Changes may affect existing customers.
                            </p>
                            <button
                                type="button"
                                className="px-3 py-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded text-sm"
                            >
                                Force Deactivate Plan
                            </button>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-800">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={updatePlanMutation.isPending}
                            className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={updatePlanMutation.isPending}
                            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                        >
                            {updatePlanMutation.isPending && (
                                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                            )}
                            Update Plan
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
