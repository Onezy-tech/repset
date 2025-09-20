
'use client';

import { useEffect, useState } from 'react';

interface EditPlanModalProps {
    isOpen: boolean;
    onClose: () => void;
    plan: any;
}

export default function EditPlanModal({ isOpen, onClose, plan }: EditPlanModalProps) {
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
            setFormData({
                name: plan.name || '',
                description: plan.description || '',
                price: plan.priceNumber?.toString() || '',
                duration: plan.durationLabel || 'monthly',
                trialDuration: plan.trialDurationLabel || '',
                gymLimit: plan.gymLimit === -1 ? '' : plan.gymLimit?.toString() || '',
                features: plan.features || [],
                razorpayPlanId: plan.razorpayPlanId || '',
                status: plan.statusUi || 'active'
            });
        }
    }, [plan]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        console.log('Updating plan:', formData);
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
                            <div className="text-2xl font-bold text-white">{plan.subscriptions?.toLocaleString()}</div>
                            <div className="text-xs text-gray-400">Active Subscriptions</div>
                        </div>
                        <div className="text-center">
                            <div className="text-2xl font-bold text-green-400">${plan.revenue?.toLocaleString()}</div>
                            <div className="text-xs text-gray-400">Monthly Revenue</div>
                        </div>
                        <div className="text-center">
                            <div className="text-2xl font-bold text-blue-400">{plan.createdAt}</div>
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
                            placeholder="Enter trial duration in days (0 for no trial)"
                        />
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
                    </div>

                    {/* Razorpay Integration */}
                    <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Razorpay Plan ID</label>
                        <input
                            type="text"
                            value={formData.razorpayPlanId}
                            onChange={(e) => setFormData(prev => ({ ...prev, razorpayPlanId: e.target.value }))}
                            className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400"
                            placeholder="Razorpay plan ID (auto-generated on creation)"
                            readOnly
                        />
                        <p className="text-xs text-gray-400 mt-1">
                            This field is automatically populated when the plan is created in Razorpay
                        </p>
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
                    {plan.subscriptions > 0 && (
                        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                            <div className="flex items-center gap-3 mb-2">
                                <i className="ri-alert-line text-red-400"></i>
                                <h4 className="font-medium text-red-400">Danger Zone</h4>
                            </div>
                            <p className="text-sm text-gray-300 mb-3">
                                This plan has {plan.subscriptions} active subscriptions. Changes may affect existing customers.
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
                            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg whitespace-nowrap"
                        >
                            Update Plan
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
