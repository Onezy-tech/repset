
'use client';

import { api } from '@/trpc';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';

interface CreatePlanModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

// Enhanced form field component moved outside to prevent re-creation
const FormField = ({
    label,
    name,
    type = "text",
    value,
    onChange,
    onBlur,
    required = false,
    placeholder = "",
    helpText = "",
    min,
    max,
    step,
    error
}: {
    label: string;
    name: string;
    type?: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
    required?: boolean;
    placeholder?: string;
    helpText?: string;
    min?: string;
    max?: string;
    step?: string;
    error?: string;
}) => (
    <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
            {label} {required && <span className="text-red-400">*</span>}
        </label>
        <input
            type={type}
            value={value}
            onChange={onChange}
            onBlur={onBlur}
            className={`w-full px-3 py-2 bg-gray-800 border rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all ${error ? 'border-red-500' : 'border-gray-700'
                }`}
            placeholder={placeholder}
            required={required}
            min={min}
            max={max}
            step={step}
        />
        {error && (
            <p className="text-red-400 text-xs mt-1">{error}</p>
        )}
        {helpText && !error && (
            <p className="text-gray-400 text-xs mt-1">{helpText}</p>
        )}
    </div>
);

export default function CreatePlanModal({ isOpen, onClose, onSuccess }: CreatePlanModalProps) {
    const [isSuccess, setIsSuccess] = useState(false);
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        duration: 'monthly',
        trialDuration: '',
        gymLimit: '',
        tier: '1',
        status: 'active'
    });

    const utils = api.useUtils();

    const createPlanMutation = api.superAdmin.platformPlans.createPlatformPlan.useMutation({
        onSuccess: async (data) => {
            setIsSuccess(true);
            toast.success("Plan created successfully!");

            // Invalidate and refetch plans data
            await utils.superAdmin.getPlatformPlans.getAllPlatformPlans.invalidate();

            // Call onSuccess callback if provided
            onSuccess?.();
        },
        onError: (error) => {
            toast.error(error.message || "Failed to create plan");
            setErrors({ submit: error.message || "Failed to create plan" });
        },
    });


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Clear previous errors
        setErrors({});
        setValidationErrors({});

        // Validate all fields
        validateField('name', formData.name);
        validateField('price', formData.price);
        validateField('description', formData.description);
        validateField('trialDuration', formData.trialDuration);
        validateField('gymLimit', formData.gymLimit);

        // Check if there are any validation errors
        if (Object.keys(validationErrors).length > 0) {
            toast.error('Please fix the validation errors before submitting');
            return;
        }

        // Additional business logic validation
        if (!formData.name.trim()) {
            setErrors({ name: 'Plan name is required' });
            toast.error('Plan name is required');
            return;
        }

        if (!formData.price || Number(formData.price) <= 0) {
            setErrors({ price: 'Valid price is required' });
            toast.error('Valid price is required');
            return;
        }

        if (!formData.description.trim()) {
            setErrors({ description: 'Plan description is required' });
            toast.error('Plan description is required');
            return;
        }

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
                status: statusMap[formData.status],
                autoInitializeFeatures: true, // Enable automatic feature initialization
            });

            // Reset form on success
            setFormData({
                name: '',
                description: '',
                price: '',
                duration: 'monthly',
                trialDuration: '',
                gymLimit: '',
                tier: '1',
                status: 'active'
            });

            onClose();
        } catch (err) {
            console.error('Failed to create plan:', err);
        }
    };


    // Real-time validation
    const validateField = (field: string, value: any) => {
        const newErrors = { ...validationErrors };

        switch (field) {
            case 'name':
                if (!value || value.trim().length === 0) {
                    newErrors.name = 'Plan name is required';
                } else if (value.trim().length < 3) {
                    newErrors.name = 'Plan name must be at least 3 characters long';
                } else if (value.trim().length > 100) {
                    newErrors.name = 'Plan name cannot exceed 100 characters';
                } else {
                    delete newErrors.name;
                }
                break;
            case 'price':
                const priceNum = Number(value);
                if (!value || isNaN(priceNum)) {
                    newErrors.price = 'Price must be a valid number';
                } else if (priceNum <= 0) {
                    newErrors.price = 'Price must be greater than 0';
                } else if (priceNum > 999999.99) {
                    newErrors.price = 'Price cannot exceed 999,999.99';
                } else {
                    delete newErrors.price;
                }
                break;
            case 'description':
                if (value && value.trim().length > 0 && value.trim().length < 10) {
                    newErrors.description = 'Description must be at least 10 characters when provided';
                } else if (value && value.length > 500) {
                    newErrors.description = 'Description cannot exceed 500 characters';
                } else {
                    delete newErrors.description;
                }
                break;
            case 'trialDuration':
                const trialNum = Number(value);
                if (value && (!Number.isInteger(trialNum) || trialNum < 0)) {
                    newErrors.trialDuration = 'Trial duration must be a positive whole number';
                } else if (value && trialNum > 365) {
                    newErrors.trialDuration = 'Trial duration cannot exceed 365 days';
                } else {
                    delete newErrors.trialDuration;
                }
                break;
            case 'gymLimit':
                const gymLimitNum = Number(value);
                if (value && (!Number.isInteger(gymLimitNum) || gymLimitNum < 1)) {
                    newErrors.gymLimit = 'Gym limit must be a positive whole number';
                } else if (value && gymLimitNum > 10000) {
                    newErrors.gymLimit = 'Gym limit cannot exceed 10,000';
                } else {
                    delete newErrors.gymLimit;
                }
                break;
        }

        setValidationErrors(newErrors);
    };

    // Memoized handlers to prevent focus loss
    const handleNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({ ...prev, name: e.target.value }));
    }, []);

    const handlePriceChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({ ...prev, price: e.target.value }));
    }, []);

    const handleTrialDurationChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({ ...prev, trialDuration: e.target.value }));
    }, []);

    const handleDescriptionChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setFormData(prev => ({ ...prev, description: e.target.value }));
    }, []);

    const handleGymLimitChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({ ...prev, gymLimit: e.target.value }));
    }, []);

    const handleFieldBlur = useCallback((field: string, value: string) => {
        validateField(field, value);
    }, []);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
            <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-2xl max-h-[95vh] sm:max-h-[90vh] overflow-y-auto shadow-2xl">
                <div className="sticky top-0 bg-gray-900/95 backdrop-blur-sm z-10">
                    <div className="p-4 sm:p-6 border-b border-gray-800">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg sm:text-xl font-semibold text-white">Create New Plan</h2>
                            <button
                                onClick={onClose}
                                className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors"
                            >
                                <i className="ri-close-line text-lg"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-6">
                    {/* Plan Overview */}
                    <div className="p-3 sm:p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                        <h3 className="text-blue-400 font-medium mb-2 flex items-center gap-2">
                            <i className="ri-lightbulb-line"></i>
                            Plan Creation Guide
                        </h3>
                        <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
                            Create a comprehensive subscription plan with pricing and limits.
                            Features will be automatically assigned based on the selected plan tier.
                        </p>
                    </div>

                    {/* Basic Info */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                        <FormField
                            label="Plan Name"
                            name="name"
                            value={formData.name}
                            onChange={handleNameChange}
                            onBlur={(e) => handleFieldBlur('name', e.target.value)}
                            required
                            placeholder="e.g., Professional"
                            helpText="Choose a descriptive name for your plan"
                            error={validationErrors.name}
                        />

                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                Status <span className="text-red-400">*</span>
                            </label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value }))}
                                className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white pr-8"
                                required
                            >
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                            <p className="text-xs text-gray-400 mt-1">Active plans are available for new subscriptions</p>
                        </div>
                    </div>

                    <div className="space-y-3 sm:space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                Plan Tier <span className="text-red-400">*</span>
                            </label>
                            <select
                                value={formData.tier}
                                onChange={(e) => setFormData(prev => ({ ...prev, tier: e.target.value }))}
                                className="w-full px-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                                required
                            >
                                <option value="1">Tier 1 - Starter (Basic features)</option>
                                <option value="2">Tier 2 - Professional (Advanced features)</option>
                                <option value="3">Tier 3 - Enterprise (All features)</option>
                                <option value="4">Tier 4 - Premium (Premium features)</option>
                                <option value="5">Tier 5 - Ultimate (Everything included)</option>
                            </select>
                            <p className="text-xs text-gray-400 mt-1">Higher tiers unlock more features automatically</p>
                        </div>

                        <div className="bg-gray-800/30 rounded-lg p-3">
                            <h4 className="text-white font-medium text-sm mb-3 flex items-center gap-2">
                                <i className="ri-magic-line text-purple-400"></i>
                                Auto-Assigned Features by Tier
                            </h4>
                            <div className="text-xs text-gray-400 space-y-1.5">
                                <div className="flex items-center gap-2">
                                    <i className="ri-check-line text-blue-400"></i>
                                    <span><strong className="text-blue-400">Tier 1:</strong> Basic features & member management</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <i className="ri-check-line text-green-400"></i>
                                    <span><strong className="text-green-400">Tier 2:</strong> + Analytics & reporting</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <i className="ri-check-line text-orange-400"></i>
                                    <span><strong className="text-orange-400">Tier 3:</strong> + API access & integrations</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <i className="ri-check-line text-purple-400"></i>
                                    <span><strong className="text-purple-400">Tier 4:</strong> + Priority support & custom branding</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <i className="ri-check-line text-red-400"></i>
                                    <span><strong className="text-red-400">Tier 5:</strong> + Dedicated manager & unlimited everything</span>
                                </div>
                            </div>
                            <div className="mt-3 pt-2 border-t border-gray-700">
                                <p className="text-xs text-green-400 flex items-center gap-1">
                                    <i className="ri-information-line"></i>
                                    <span>All features are automatically assigned when creating the plan</span>
                                </p>
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                            Description <span className="text-red-400">*</span>
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={handleDescriptionChange}
                            onBlur={(e) => handleFieldBlur('description', e.target.value)}
                            className={`w-full px-3 py-2 bg-gray-800 border rounded-lg text-white placeholder-gray-400 h-20 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all ${validationErrors.description ? 'border-red-500' : 'border-gray-700'
                                }`}
                            placeholder="Describe what this plan offers, key benefits, and target audience..."
                            required
                        />
                        {validationErrors.description && (
                            <p className="text-red-400 text-xs mt-1">{validationErrors.description}</p>
                        )}
                        {!validationErrors.description && (
                            <p className="text-gray-400 text-xs mt-1">
                                Minimum 10 characters. This will be shown to customers.
                            </p>
                        )}
                    </div>

                    {/* Pricing */}
                    <div className="border-t border-gray-800 pt-4 sm:pt-6">
                        <h4 className="text-base sm:text-lg font-medium text-white mb-3 sm:mb-4 flex items-center gap-2">
                            <i className="ri-money-dollar-circle-line text-green-400"></i>
                            Pricing Configuration
                        </h4>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                            <FormField
                                label="Price (INR)"
                                name="price"
                                type="number"
                                value={formData.price}
                                onChange={handlePriceChange}
                                onBlur={(e) => handleFieldBlur('price', e.target.value)}
                                required
                                placeholder="29.99"
                                helpText="Monthly or yearly price in INR"
                                min="0"
                                step="0.01"
                                error={validationErrors.price}
                            />

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    Billing Duration <span className="text-red-400">*</span>
                                </label>
                                <select
                                    value={formData.duration}
                                    onChange={(e) => setFormData(prev => ({ ...prev, duration: e.target.value }))}
                                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white pr-8"
                                    required
                                >
                                    <option value="monthly">Monthly (30 days)</option>
                                    <option value="yearly">Yearly (365 days)</option>
                                </select>
                                <p className="text-xs text-gray-400 mt-1">How often customers are charged</p>
                            </div>
                        </div>
                    </div>

                    {/* Trial & Limits */}
                    <div className="border-t border-gray-800 pt-4 sm:pt-6">
                        <h4 className="text-base sm:text-lg font-medium text-white mb-3 sm:mb-4 flex items-center gap-2">
                            <i className="ri-settings-3-line text-blue-400"></i>
                            Plan Limits & Trial
                        </h4>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                            <FormField
                                label="Trial Duration (days)"
                                name="trialDuration"
                                type="number"
                                value={formData.trialDuration}
                                onChange={handleTrialDurationChange}
                                onBlur={(e) => handleFieldBlur('trialDuration', e.target.value)}
                                placeholder="7"
                                helpText="0 = no trial period, popular options: 7, 14, 30 days"
                                min="0"
                                max="365"
                                error={validationErrors.trialDuration}
                            />

                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Gym Limit</label>
                                <div className="flex flex-col sm:flex-row gap-2">
                                    <input
                                        type="number"
                                        value={formData.gymLimit}
                                        onChange={handleGymLimitChange}
                                        onBlur={(e) => handleFieldBlur('gymLimit', e.target.value)}
                                        className={`flex-1 px-3 py-2.5 bg-gray-800 border rounded-lg text-white placeholder-gray-400 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all ${validationErrors.gymLimit ? 'border-red-500' : 'border-gray-700'
                                            }`}
                                        placeholder="1, 5, 10, etc."
                                        min="1"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setFormData(prev => ({ ...prev, gymLimit: '' }));
                                            setValidationErrors(prev => {
                                                const { gymLimit, ...rest } = prev;
                                                return rest;
                                            });
                                        }}
                                        className={`px-3 sm:px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all duration-200 shadow-lg ${!formData.gymLimit
                                            ? 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white hover:shadow-green-500/20'
                                            : 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white hover:shadow-red-500/20'
                                            }`}
                                    >
                                        {!formData.gymLimit ? (
                                            <><i className="ri-check-line mr-1"></i>Unlimited</>
                                        ) : (
                                            <>Set Unlimited</>
                                        )}
                                    </button>
                                </div>
                                {validationErrors.gymLimit && (
                                    <p className="text-red-400 text-xs mt-1">{validationErrors.gymLimit}</p>
                                )}
                                {!validationErrors.gymLimit && (
                                    <p className="text-xs text-gray-400 mt-1">
                                        {!formData.gymLimit
                                            ? 'This plan allows unlimited gyms'
                                            : `Customers can create up to ${formData.gymLimit} gym${Number(formData.gymLimit) !== 1 ? 's' : ''}`
                                        }
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>


                    {/* Actions */}
                    <div className="sticky bottom-0 bg-gray-900/95 backdrop-blur-sm border-t border-gray-800 pt-4 sm:pt-6 -mx-4 sm:-mx-6 px-4 sm:px-6">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
                            <div className="text-xs text-gray-400 order-2 sm:order-1">
                                {Object.keys(validationErrors).length > 0 && (
                                    <div className="flex items-center gap-1 text-red-400">
                                        <i className="ri-alert-line"></i>
                                        <span>Please fix {Object.keys(validationErrors).length} validation error(s)</span>
                                    </div>
                                )}
                            </div>
                            <div className="flex items-center gap-3 order-1 sm:order-2">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    disabled={createPlanMutation.isPending}
                                    className="flex-1 sm:flex-none px-4 py-2.5 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white rounded-lg transition-colors text-sm font-medium"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={createPlanMutation.isPending || Object.keys(validationErrors).length > 0}
                                    className="flex-1 sm:flex-none px-6 py-2.5 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-all shadow-lg hover:shadow-red-500/20 flex items-center justify-center gap-2 text-sm"
                                >
                                    {createPlanMutation.isPending ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/30 border-t-white"></div>
                                            <span>Creating Plan...</span>
                                        </>
                                    ) : (
                                        <>
                                            <i className="ri-add-line"></i>
                                            <span>Create Plan</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
}
