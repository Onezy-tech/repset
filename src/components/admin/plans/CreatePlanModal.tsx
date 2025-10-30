'use client';

import { api } from '@/trpc';
import { motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

interface CreatePlanModalProps {
    isOpen: boolean;
    onClose: () => void;
    gymId: string;
    onPlanCreated?: () => void;
}

type Pointer = { id: string; text: string };

function uid() {
    return Math.random().toString(36).slice(2, 10);
}

export default function CreatePlanModal({ isOpen, onClose, gymId, onPlanCreated }: CreatePlanModalProps) {
    const [currentStep, setCurrentStep] = useState(1);
    const [formData, setFormData] = useState({
        name: '',
        price: '',
        durationDays: '30',
        category: 'membership'
    });
    const [pointers, setPointers] = useState<Pointer[]>([]);
    const [draftPointer, setDraftPointer] = useState('');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    const utils = api.useUtils();

    const { mutate: createPlan, isLoading } = api.gym.gymPlan.createPlan.useMutation({
        onSuccess: async () => {
            toast.success('Plan created successfully');

            // Invalidate plans data to trigger refetch
            await utils.gym.plans.getAll.invalidate(gymId);

            // Call the callback if provided
            onPlanCreated?.();

            onClose();
            // Reset form
            setFormData({ name: '', price: '', durationDays: '30', category: 'membership' });
            setPointers([]);
            setCurrentStep(1);
        },
        onError: (err) => {
            toast.dismiss('create-plan');
            toast.error(err.message);
        },
        onMutate: async () => {
            // Show immediate feedback
            toast.loading('Creating plan...', { id: 'create-plan' });
        },
    });

    const steps = [
        { id: 1, title: 'Basic Info', icon: 'ri-information-line' },
        { id: 2, title: 'Features', icon: 'ri-list-check' },
        { id: 3, title: 'Review', icon: 'ri-eye-line' }
    ];

    const perDay = useMemo(() => {
        if (formData.price === '' || formData.durationDays === '' || Number(formData.durationDays) === 0) return null;
        return Number(formData.price) / Number(formData.durationDays);
    }, [formData.price, formData.durationDays]);

    const updateFormData = (field: string, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: '' }));
        }
    };

    const validate = () => {
        const errs: typeof errors = {};
        if (!formData.name.trim()) errs.name = 'Plan name is required.';
        if (formData.price === '' || Number(formData.price) < 0) errs.price = 'Price must be ≥ 0.';
        if (formData.durationDays === '' || Number(formData.durationDays) < 1) errs.durationDays = 'Duration must be ≥ 1 day.';
        if (pointers.length === 0) errs.features = 'Add at least one feature.';
        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = () => {
        if (!validate()) return;

        const benefits = pointers.map((p) => p.text.trim()).filter(Boolean);

        createPlan({
            gymId: gymId || '',
            name: formData.name.trim(),
            price: Number(formData.price),
            durationDays: Number(formData.durationDays),
            benefits: benefits,
        });
    };

    // Pointer management functions
    const addPointer = () => {
        const txt = draftPointer.trim();
        if (!txt) return;
        setPointers(prev => [...prev, { id: uid(), text: txt }]);
        setDraftPointer('');
        if (errors.features) setErrors(prev => ({ ...prev, features: '' }));
    };

    const removePointer = (id: string) => {
        setPointers(prev => prev.filter(p => p.id !== id));
    };

    const movePointer = (id: string, dir: 'up' | 'down') => {
        setPointers(prev => {
            const idx = prev.findIndex(p => p.id === id);
            if (idx < 0) return prev;
            const next = [...prev];
            const swapWith = dir === 'up' ? idx - 1 : idx + 1;
            if (swapWith < 0 || swapWith >= next.length) return prev;
            const temp = next[idx];
            next[idx] = next[swapWith]!;
            next[swapWith] = temp!;
            return next;
        });
    };

    const startEdit = (id: string) => setEditingId(id);

    const saveEdit = (id: string, text: string) => {
        const t = text.trim();
        if (!t) return;
        setPointers(prev => prev.map(p => p.id === id ? { ...p, text: t } : p));
        setEditingId(null);
    };

    const nextStep = () => {
        if (currentStep === 1) {
            // Validate basic info before proceeding
            const errs: typeof errors = {};
            if (!formData.name.trim()) errs.name = 'Plan name is required.';
            if (formData.price === '' || Number(formData.price) < 0) errs.price = 'Price must be ≥ 0.';
            if (formData.durationDays === '' || Number(formData.durationDays) < 1) errs.durationDays = 'Duration must be ≥ 1 day.';

            if (Object.keys(errs).length > 0) {
                setErrors(errs);
                return;
            }
        }

        if (currentStep < steps.length) {
            setCurrentStep(currentStep + 1);
        }
    };

    const prevStep = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    if (!isOpen) return null;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-gray-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={onClose}
        >
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-gray-900 rounded-2xl border border-gray-800 w-full max-w-4xl max-h-[90vh] overflow-hidden"
            >
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-800">
                    <div>
                        <h2 className="text-xl font-bold text-white">Create New Plan</h2>
                        <p className="text-gray-400 text-sm mt-1">Design a subscription plan for your gym members</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
                    >
                        <i className="ri-close-line text-xl"></i>
                    </button>
                </div>

                {/* Progress Steps */}
                <div className="p-6 border-b border-gray-800">
                    <div className="flex items-center justify-between">
                        {steps.map((step, index) => (
                            <div key={step.id} className="flex items-center flex-1">
                                <div className={`flex items-center gap-3 ${index !== steps.length - 1 ? 'flex-1' : ''}`}>
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-medium transition-colors ${currentStep >= step.id
                                        ? 'bg-red-500 text-white'
                                        : 'bg-gray-800 text-gray-400'
                                        }`}>
                                        <i className={step.icon}></i>
                                    </div>
                                    <div className="hidden sm:block">
                                        <div className={`font-medium ${currentStep >= step.id ? 'text-white' : 'text-gray-400'}`}>
                                            {step.title}
                                        </div>
                                    </div>
                                </div>
                                {index !== steps.length - 1 && (
                                    <div className={`flex-1 h-0.5 mx-4 ${currentStep > step.id ? 'bg-red-500' : 'bg-gray-800'}`}></div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto max-h-[60vh]">
                    {/* Step 1: Basic Info */}
                    {currentStep === 1 && (
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="space-y-6"
                        >
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Plan Name <span className="text-red-400">*</span>
                                    </label>
                                    <div className="relative">
                                        <i className="ri-vip-crown-line absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                                        <input
                                            type="text"
                                            value={formData.name}
                                            onChange={(e) => updateFormData('name', e.target.value)}
                                            placeholder="e.g., Premium Membership"
                                            className={`w-full bg-gray-800/50 border ${errors.name ? 'border-red-500' : 'border-gray-700'} text-white rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500`}
                                        />
                                    </div>
                                    {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name}</p>}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Category
                                    </label>
                                    <select
                                        value={formData.category}
                                        onChange={(e) => updateFormData('category', e.target.value)}
                                        className="w-full bg-gray-800/50 border border-gray-700 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 pr-8"
                                    >
                                        <option value="membership">Regular Membership</option>
                                        <option value="premium">Premium Membership</option>
                                        <option value="personal">Personal Training</option>
                                        <option value="group">Group Classes</option>
                                        <option value="corporate">Corporate Plan</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Price (₹) <span className="text-red-400">*</span>
                                    </label>
                                    <div className="relative">
                                        <i className="ri-money-rupee-circle-line absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={formData.price}
                                            onChange={(e) => updateFormData('price', e.target.value)}
                                            placeholder="2999"
                                            className={`w-full bg-gray-800/50 border ${errors.price ? 'border-red-500' : 'border-gray-700'} text-white rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500`}
                                        />
                                    </div>
                                    {errors.price && <p className="text-xs text-red-400 mt-1">{errors.price}</p>}
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">
                                        Duration (Days) <span className="text-red-400">*</span>
                                    </label>
                                    <select
                                        value={formData.durationDays}
                                        onChange={(e) => updateFormData('durationDays', e.target.value)}
                                        className={`w-full bg-gray-800/50 border ${errors.durationDays ? 'border-red-500' : 'border-gray-700'} text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 pr-8`}
                                    >
                                        <option value="30">30 Days (Monthly)</option>
                                        <option value="90">90 Days (Quarterly)</option>
                                        <option value="180">180 Days (Half-yearly)</option>
                                        <option value="365">365 Days (Yearly)</option>
                                    </select>
                                    {errors.durationDays && <p className="text-xs text-red-400 mt-1">{errors.durationDays}</p>}
                                </div>
                            </div>

                            {formData.price && formData.durationDays && (
                                <div className="bg-gray-800/30 rounded-xl p-4">
                                    <div className="text-sm text-gray-400 mb-2">Pricing Breakdown:</div>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div>
                                            <span className="text-gray-400">Per Day:</span>
                                            <span className="text-white ml-2 font-medium">₹{perDay?.toFixed(2)}</span>
                                        </div>
                                        <div>
                                            <span className="text-gray-400">Per Month:</span>
                                            <span className="text-white ml-2 font-medium">₹{((perDay || 0) * 30).toFixed(0)}</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    )}

                    {/* Step 2: Features */}
                    {currentStep === 2 && (
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="space-y-6"
                        >
                            <div>
                                <div className="flex items-center justify-between mb-4">
                                    <label className="text-sm font-medium text-gray-300">
                                        Plan Features <span className="text-red-400">*</span>
                                    </label>
                                    <span className="text-xs text-gray-500">{pointers.length} features added</span>
                                </div>

                                {/* Add Feature Input */}
                                <div className="flex gap-3 mb-4">
                                    <div className="flex-1 relative">
                                        <i className="ri-add-line absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400"></i>
                                        <input
                                            type="text"
                                            value={draftPointer}
                                            onChange={(e) => setDraftPointer(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    addPointer();
                                                }
                                            }}
                                            placeholder="e.g., Access to all equipment"
                                            className="w-full bg-gray-800/50 border border-gray-700 text-white rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={addPointer}
                                        disabled={!draftPointer.trim()}
                                        className="bg-red-500 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 rounded-xl font-medium transition-colors"
                                    >
                                        Add
                                    </button>
                                </div>

                                {/* Features List */}
                                <div className="space-y-3 max-h-64 overflow-y-auto">
                                    {pointers.length === 0 ? (
                                        <div className="text-center py-8 text-gray-500">
                                            <i className="ri-list-check text-4xl mb-2"></i>
                                            <p>No features added yet</p>
                                            <p className="text-sm">Add features to describe what this plan includes</p>
                                        </div>
                                    ) : (
                                        pointers.map((pointer, index) => (
                                            <div key={pointer.id} className="flex items-center gap-3 bg-gray-800/30 rounded-xl p-4">
                                                <i className="ri-check-line text-green-400"></i>
                                                {editingId === pointer.id ? (
                                                    <div className="flex-1 flex items-center gap-2">
                                                        <input
                                                            type="text"
                                                            defaultValue={pointer.text}
                                                            autoFocus
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter') {
                                                                    e.preventDefault();
                                                                    saveEdit(pointer.id, (e.target as HTMLInputElement).value);
                                                                }
                                                                if (e.key === 'Escape') setEditingId(null);
                                                            }}
                                                            className="flex-1 bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500/50"
                                                        />
                                                        <button
                                                            onClick={() => {
                                                                const input = document.activeElement as HTMLInputElement;
                                                                saveEdit(pointer.id, input?.value || pointer.text);
                                                            }}
                                                            className="p-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                                                        >
                                                            <i className="ri-check-line"></i>
                                                        </button>
                                                        <button
                                                            onClick={() => setEditingId(null)}
                                                            className="p-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
                                                        >
                                                            <i className="ri-close-line"></i>
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <span className="flex-1 text-white">{pointer.text}</span>
                                                        <div className="flex items-center gap-1">
                                                            <button
                                                                onClick={() => movePointer(pointer.id, 'up')}
                                                                disabled={index === 0}
                                                                className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                            >
                                                                <i className="ri-arrow-up-line"></i>
                                                            </button>
                                                            <button
                                                                onClick={() => movePointer(pointer.id, 'down')}
                                                                disabled={index === pointers.length - 1}
                                                                className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                            >
                                                                <i className="ri-arrow-down-line"></i>
                                                            </button>
                                                            <button
                                                                onClick={() => startEdit(pointer.id)}
                                                                className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                                                            >
                                                                <i className="ri-edit-line"></i>
                                                            </button>
                                                            <button
                                                                onClick={() => removePointer(pointer.id)}
                                                                className="p-2 text-red-400 hover:text-red-300 hover:bg-gray-700 rounded-lg transition-colors"
                                                            >
                                                                <i className="ri-delete-bin-line"></i>
                                                            </button>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        ))
                                    )}
                                </div>
                                {errors.features && <p className="text-xs text-red-400 mt-2">{errors.features}</p>}
                            </div>
                        </motion.div>
                    )}

                    {/* Step 3: Review */}
                    {currentStep === 3 && (
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="space-y-6"
                        >
                            <div className="bg-gray-800/30 rounded-xl p-6">
                                <h3 className="text-lg font-semibold text-white mb-4">Plan Preview</h3>

                                <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700">
                                    <div className="flex items-center justify-between mb-4">
                                        <h4 className="text-xl font-bold text-white">{formData.name}</h4>
                                        <span className="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                                            {formData.category}
                                        </span>
                                    </div>

                                    <div className="flex items-baseline gap-2 mb-4">
                                        <span className="text-3xl font-black text-white">₹{Number(formData.price).toLocaleString()}</span>
                                        <span className="text-gray-400">/{formData.durationDays} days</span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-gray-800/30 rounded-xl">
                                        <div className="text-center">
                                            <div className="text-lg font-bold text-blue-400">₹{perDay?.toFixed(2)}</div>
                                            <div className="text-xs text-gray-400">Per Day</div>
                                        </div>
                                        <div className="text-center">
                                            <div className="text-lg font-bold text-green-400">{pointers.length}</div>
                                            <div className="text-xs text-gray-400">Features</div>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <h5 className="font-medium text-white mb-3">Features:</h5>
                                        {pointers.map((pointer) => (
                                            <div key={pointer.id} className="flex items-center gap-2 text-sm">
                                                <i className="ri-check-line text-green-400"></i>
                                                <span className="text-gray-300">{pointer.text}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between p-6 border-t border-gray-800">
                    <button
                        onClick={prevStep}
                        disabled={currentStep === 1}
                        className="px-6 py-2.5 bg-gray-800 text-gray-300 rounded-xl font-medium hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Previous
                    </button>

                    <div className="flex gap-3">
                        <button
                            onClick={onClose}
                            className="px-6 py-2.5 bg-gray-800 text-gray-300 rounded-xl font-medium hover:bg-gray-700 transition-colors"
                        >
                            Cancel
                        </button>
                        {currentStep < steps.length ? (
                            <button
                                onClick={nextStep}
                                className="px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-colors"
                            >
                                Next Step
                            </button>
                        ) : (
                            <button
                                onClick={handleSubmit}
                                disabled={isLoading}
                                className="px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl font-medium transition-colors disabled:opacity-50 flex items-center gap-2"
                            >
                                {isLoading ? (
                                    <>
                                        <i className="ri-loader-4-line animate-spin"></i>
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <i className="ri-add-line"></i>
                                        Create Plan
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
}