'use client';

import { EmploymentDetailsValidationErrors } from '@/types/enhanced-staff';
import {
    CONTRACT_TYPE_LABELS,
    ContractType,
    DEDUCTION_TYPE_LABELS,
    DeductionType,
    SALARY_TYPE_LABELS,
    SalaryType,
    ShiftType
} from '@/types/staff-roles';
import { motion } from 'framer-motion';
import { useState } from 'react';

interface DeductionPolicy {
    id: string;
    name: string;
    description: string;
    type: DeductionType;
    amount: number;
    conditions?: string;
    isActive: boolean;
}

interface Shift {
    name: string;
    startTime: string;
    endTime: string;
    days: string[];
}

interface EmploymentDetailsFormData {
    // Salary Information
    baseSalary: number;
    salaryType: SalaryType;
    currency: string;

    // Working Hours
    regularHoursPerWeek: number;
    regularHoursPerDay: number;
    workDays: string[];
    startTime: string;
    endTime: string;

    // Shift Pattern
    shiftType: ShiftType;
    shifts: Shift[];
    overtimeRate: number;

    // Leave Entitlements
    annualLeaveEntitlement: number;
    sickLeaveEntitlement: number;
    paidHolidays: string[];

    // Deduction Policies
    deductionPolicies: DeductionPolicy[];

    // Benefits
    benefits: string[];

    // Contract Information
    contractType: ContractType;
    probationPeriod: number;
    noticePeriod: number;
}

interface EmploymentDetailsFormProps {
    formData: EmploymentDetailsFormData;
    onChange: (data: EmploymentDetailsFormData) => void;
    errors: EmploymentDetailsValidationErrors;
    disabled?: boolean;
}

const DAYS_OF_WEEK = [
    'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'
];

const COMMON_HOLIDAYS = [
    'New Year\'s Day',
    'Republic Day',
    'Holi',
    'Good Friday',
    'Independence Day',
    'Gandhi Jayanti',
    'Diwali',
    'Christmas Day'
];

const COMMON_BENEFITS = [
    'Health Insurance',
    'Provident Fund',
    'Gratuity',
    'Performance Bonus',
    'Gym Membership',
    'Training Allowance',
    'Transport Allowance',
    'Meal Allowance'
];

export default function EmploymentDetailsForm({
    formData,
    onChange,
    errors,
    disabled = false
}: EmploymentDetailsFormProps) {
    const [newHoliday, setNewHoliday] = useState('');
    const [newBenefit, setNewBenefit] = useState('');
    const [showAddDeduction, setShowAddDeduction] = useState(false);
    const [newDeduction, setNewDeduction] = useState<Partial<DeductionPolicy>>({
        name: '',
        description: '',
        type: DeductionType.FIXED_AMOUNT,
        amount: 0,
        conditions: '',
        isActive: true
    });

    const updateFormData = (updates: Partial<EmploymentDetailsFormData>) => {
        onChange({ ...formData, ...updates });
    };

    const handleWorkDayToggle = (day: string) => {
        const newWorkDays = formData.workDays.includes(day)
            ? formData.workDays.filter(d => d !== day)
            : [...formData.workDays, day];
        updateFormData({ workDays: newWorkDays });
    };

    const addHoliday = () => {
        if (newHoliday.trim() && !formData.paidHolidays.includes(newHoliday.trim())) {
            updateFormData({
                paidHolidays: [...formData.paidHolidays, newHoliday.trim()]
            });
            setNewHoliday('');
        }
    };

    const removeHoliday = (holiday: string) => {
        updateFormData({
            paidHolidays: formData.paidHolidays.filter(h => h !== holiday)
        });
    };

    const addBenefit = () => {
        if (newBenefit.trim() && !formData.benefits.includes(newBenefit.trim())) {
            updateFormData({
                benefits: [...formData.benefits, newBenefit.trim()]
            });
            setNewBenefit('');
        }
    };

    const removeBenefit = (benefit: string) => {
        updateFormData({
            benefits: formData.benefits.filter(b => b !== benefit)
        });
    };

    const addDeductionPolicy = () => {
        if (newDeduction.name && newDeduction.description) {
            const deduction: DeductionPolicy = {
                id: `deduction_${Date.now()}`,
                name: newDeduction.name!,
                description: newDeduction.description!,
                type: newDeduction.type!,
                amount: newDeduction.amount!,
                conditions: newDeduction.conditions,
                isActive: newDeduction.isActive!
            };

            updateFormData({
                deductionPolicies: [...formData.deductionPolicies, deduction]
            });

            setNewDeduction({
                name: '',
                description: '',
                type: DeductionType.FIXED_AMOUNT,
                amount: 0,
                conditions: '',
                isActive: true
            });
            setShowAddDeduction(false);
        }
    };

    const removeDeductionPolicy = (id: string) => {
        updateFormData({
            deductionPolicies: formData.deductionPolicies.filter(d => d.id !== id)
        });
    };

    return (
        <div className="space-y-6">
            {/* Salary Information */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50">
                <h4 className="text-white font-semibold mb-4 flex items-center gap-2">
                    <i className="ri-money-dollar-circle-line text-green-400"></i>
                    Salary Information
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-gray-300 text-sm font-medium mb-2">
                            Base Salary *
                        </label>
                        <input
                            type="number"
                            value={formData.baseSalary}
                            onChange={e => updateFormData({ baseSalary: Number(e.target.value) })}
                            disabled={disabled}
                            className={`w-full px-3 py-2 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.baseSalary ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                            placeholder="50000"
                        />
                        {errors.baseSalary && (
                            <p className="text-red-400 text-xs mt-1">{errors.baseSalary}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-gray-300 text-sm font-medium mb-2">
                            Salary Type *
                        </label>
                        <select
                            value={formData.salaryType}
                            onChange={e => updateFormData({ salaryType: e.target.value as SalaryType })}
                            disabled={disabled}
                            className={`w-full px-3 py-2 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.salaryType ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                        >
                            {Object.entries(SALARY_TYPE_LABELS).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                        {errors.salaryType && (
                            <p className="text-red-400 text-xs mt-1">{errors.salaryType}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-gray-300 text-sm font-medium mb-2">
                            Overtime Rate (Multiplier)
                        </label>
                        <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="5"
                            value={formData.overtimeRate || ''}
                            onChange={e => {
                                const value = parseFloat(e.target.value);
                                updateFormData({ overtimeRate: isNaN(value) ? 1.5 : value });
                            }}
                            disabled={disabled}
                            className={`w-full px-3 py-2 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.overtimeRate ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                            placeholder="1.5"
                        />
                        {errors.overtimeRate && (
                            <p className="text-red-400 text-xs mt-1">{errors.overtimeRate}</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Working Hours */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50">
                <h4 className="text-white font-semibold mb-4 flex items-center gap-2">
                    <i className="ri-time-line text-blue-400"></i>
                    Working Hours
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                    <div>
                        <label className="block text-gray-300 text-sm font-medium mb-2">
                            Hours per Week *
                        </label>
                        <input
                            type="number"
                            min="1"
                            max="168"
                            value={formData.regularHoursPerWeek}
                            onChange={e => updateFormData({ regularHoursPerWeek: Number(e.target.value) })}
                            disabled={disabled}
                            className={`w-full px-3 py-2 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.regularHoursPerWeek ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                            placeholder="40"
                        />
                        {errors.regularHoursPerWeek && (
                            <p className="text-red-400 text-xs mt-1">{errors.regularHoursPerWeek}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-gray-300 text-sm font-medium mb-2">
                            Hours per Day *
                        </label>
                        <input
                            type="number"
                            min="1"
                            max="24"
                            value={formData.regularHoursPerDay}
                            onChange={e => updateFormData({ regularHoursPerDay: Number(e.target.value) })}
                            disabled={disabled}
                            className={`w-full px-3 py-2 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.regularHoursPerDay ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                            placeholder="8"
                        />
                        {errors.regularHoursPerDay && (
                            <p className="text-red-400 text-xs mt-1">{errors.regularHoursPerDay}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-gray-300 text-sm font-medium mb-2">
                            Start Time *
                        </label>
                        <input
                            type="time"
                            value={formData.startTime}
                            onChange={e => updateFormData({ startTime: e.target.value })}
                            disabled={disabled}
                            className={`w-full px-3 py-2 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.startTime ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                        />
                        {errors.startTime && (
                            <p className="text-red-400 text-xs mt-1">{errors.startTime}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-gray-300 text-sm font-medium mb-2">
                            End Time *
                        </label>
                        <input
                            type="time"
                            value={formData.endTime}
                            onChange={e => updateFormData({ endTime: e.target.value })}
                            disabled={disabled}
                            className={`w-full px-3 py-2 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.endTime ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                        />
                        {errors.endTime && (
                            <p className="text-red-400 text-xs mt-1">{errors.endTime}</p>
                        )}
                    </div>
                </div>

                <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">
                        Working Days *
                    </label>
                    <div className="flex flex-wrap gap-2">
                        {DAYS_OF_WEEK.map(day => (
                            <motion.button
                                key={day}
                                type="button"
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleWorkDayToggle(day)}
                                disabled={disabled}
                                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${formData.workDays.includes(day)
                                    ? 'bg-red-500 text-white'
                                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                    }`}
                            >
                                {day.slice(0, 3)}
                            </motion.button>
                        ))}
                    </div>
                    {errors.workDays && (
                        <p className="text-red-400 text-xs mt-1">{errors.workDays}</p>
                    )}
                </div>
            </div>

            {/* Leave Entitlements */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50">
                <h4 className="text-white font-semibold mb-4 flex items-center gap-2">
                    <i className="ri-calendar-check-line text-purple-400"></i>
                    Leave Entitlements
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-gray-300 text-sm font-medium mb-2">
                            Annual Leave (Days) *
                        </label>
                        <input
                            type="number"
                            min="0"
                            max="365"
                            value={formData.annualLeaveEntitlement}
                            onChange={e => updateFormData({ annualLeaveEntitlement: Number(e.target.value) })}
                            disabled={disabled}
                            className={`w-full px-3 py-2 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.annualLeaveEntitlement ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                            placeholder="21"
                        />
                        {errors.annualLeaveEntitlement && (
                            <p className="text-red-400 text-xs mt-1">{errors.annualLeaveEntitlement}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-gray-300 text-sm font-medium mb-2">
                            Sick Leave (Days) *
                        </label>
                        <input
                            type="number"
                            min="0"
                            max="365"
                            value={formData.sickLeaveEntitlement}
                            onChange={e => updateFormData({ sickLeaveEntitlement: Number(e.target.value) })}
                            disabled={disabled}
                            className={`w-full px-3 py-2 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.sickLeaveEntitlement ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                            placeholder="12"
                        />
                        {errors.sickLeaveEntitlement && (
                            <p className="text-red-400 text-xs mt-1">{errors.sickLeaveEntitlement}</p>
                        )}
                    </div>
                </div>

                {/* Paid Holidays */}
                <div>
                    <label className="block text-gray-300 text-sm font-medium mb-2">
                        Paid Holidays
                    </label>
                    <div className="flex gap-2 mb-2">
                        <input
                            type="text"
                            value={newHoliday}
                            onChange={e => setNewHoliday(e.target.value)}
                            disabled={disabled}
                            className="flex-1 px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            placeholder="Add holiday name"
                            onKeyPress={e => e.key === 'Enter' && addHoliday()}
                        />
                        <motion.button
                            type="button"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={addHoliday}
                            disabled={disabled || !newHoliday.trim()}
                            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Add
                        </motion.button>
                    </div>

                    <div className="flex flex-wrap gap-2 mb-2">
                        {COMMON_HOLIDAYS.map(holiday => (
                            <motion.button
                                key={holiday}
                                type="button"
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => {
                                    if (!formData.paidHolidays.includes(holiday)) {
                                        updateFormData({
                                            paidHolidays: [...formData.paidHolidays, holiday]
                                        });
                                    }
                                }}
                                disabled={disabled || formData.paidHolidays.includes(holiday)}
                                className="px-2 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded text-xs transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                + {holiday}
                            </motion.button>
                        ))}
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {formData.paidHolidays.map(holiday => (
                            <div key={holiday} className="flex items-center gap-1 px-2 py-1 bg-purple-500/20 text-purple-300 rounded text-sm">
                                <span>{holiday}</span>
                                <button
                                    type="button"
                                    onClick={() => removeHoliday(holiday)}
                                    disabled={disabled}
                                    className="text-purple-400 hover:text-purple-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <i className="ri-close-line text-xs"></i>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Contract Information */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50">
                <h4 className="text-white font-semibold mb-4 flex items-center gap-2">
                    <i className="ri-file-text-line text-orange-400"></i>
                    Contract Information
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-gray-300 text-sm font-medium mb-2">
                            Contract Type *
                        </label>
                        <select
                            value={formData.contractType}
                            onChange={e => updateFormData({ contractType: e.target.value as ContractType })}
                            disabled={disabled}
                            className={`w-full px-3 py-2 bg-gray-800/50 border rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.contractType ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                        >
                            {Object.entries(CONTRACT_TYPE_LABELS).map(([value, label]) => (
                                <option key={value} value={value}>{label}</option>
                            ))}
                        </select>
                        {errors.contractType && (
                            <p className="text-red-400 text-xs mt-1">{errors.contractType}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-gray-300 text-sm font-medium mb-2">
                            Probation Period (Days)
                        </label>
                        <input
                            type="number"
                            min="0"
                            max="365"
                            value={formData.probationPeriod}
                            onChange={e => updateFormData({ probationPeriod: Number(e.target.value) })}
                            disabled={disabled}
                            className={`w-full px-3 py-2 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.probationPeriod ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                            placeholder="90"
                        />
                        {errors.probationPeriod && (
                            <p className="text-red-400 text-xs mt-1">{errors.probationPeriod}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-gray-300 text-sm font-medium mb-2">
                            Notice Period (Days)
                        </label>
                        <input
                            type="number"
                            min="0"
                            max="365"
                            value={formData.noticePeriod}
                            onChange={e => updateFormData({ noticePeriod: Number(e.target.value) })}
                            disabled={disabled}
                            className={`w-full px-3 py-2 bg-gray-800/50 border rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed ${errors.noticePeriod ? 'border-red-500' : 'border-gray-700 focus:border-red-500'
                                }`}
                            placeholder="30"
                        />
                        {errors.noticePeriod && (
                            <p className="text-red-400 text-xs mt-1">{errors.noticePeriod}</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Benefits */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50">
                <h4 className="text-white font-semibold mb-4 flex items-center gap-2">
                    <i className="ri-gift-line text-teal-400"></i>
                    Benefits
                </h4>

                <div className="flex gap-2 mb-2">
                    <input
                        type="text"
                        value={newBenefit}
                        onChange={e => setNewBenefit(e.target.value)}
                        disabled={disabled}
                        className="flex-1 px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        placeholder="Add benefit"
                        onKeyPress={e => e.key === 'Enter' && addBenefit()}
                    />
                    <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={addBenefit}
                        disabled={disabled || !newBenefit.trim()}
                        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Add
                    </motion.button>
                </div>

                <div className="flex flex-wrap gap-2 mb-2">
                    {COMMON_BENEFITS.map(benefit => (
                        <motion.button
                            key={benefit}
                            type="button"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => {
                                if (!formData.benefits.includes(benefit)) {
                                    updateFormData({
                                        benefits: [...formData.benefits, benefit]
                                    });
                                }
                            }}
                            disabled={disabled || formData.benefits.includes(benefit)}
                            className="px-2 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded text-xs transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            + {benefit}
                        </motion.button>
                    ))}
                </div>

                <div className="flex flex-wrap gap-2">
                    {formData.benefits.map(benefit => (
                        <div key={benefit} className="flex items-center gap-1 px-2 py-1 bg-teal-500/20 text-teal-300 rounded text-sm">
                            <span>{benefit}</span>
                            <button
                                type="button"
                                onClick={() => removeBenefit(benefit)}
                                disabled={disabled}
                                className="text-teal-400 hover:text-teal-200 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <i className="ri-close-line text-xs"></i>
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Deduction Policies */}
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700/50">
                <div className="flex items-center justify-between mb-4">
                    <h4 className="text-white font-semibold flex items-center gap-2">
                        <i className="ri-subtract-line text-red-400"></i>
                        Deduction Policies
                    </h4>
                    <motion.button
                        type="button"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setShowAddDeduction(true)}
                        disabled={disabled}
                        className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded text-sm transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Add Policy
                    </motion.button>
                </div>

                {showAddDeduction && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-4 p-4 bg-gray-900/50 rounded-lg border border-gray-600"
                    >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            <div>
                                <label className="block text-gray-300 text-sm font-medium mb-2">
                                    Policy Name *
                                </label>
                                <input
                                    type="text"
                                    value={newDeduction.name || ''}
                                    onChange={e => setNewDeduction(prev => ({ ...prev, name: e.target.value }))}
                                    disabled={disabled}
                                    className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                    placeholder="Late Arrival Penalty"
                                />
                            </div>

                            <div>
                                <label className="block text-gray-300 text-sm font-medium mb-2">
                                    Type *
                                </label>
                                <select
                                    value={newDeduction.type}
                                    onChange={e => setNewDeduction(prev => ({ ...prev, type: e.target.value as DeductionType }))}
                                    disabled={disabled}
                                    className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {Object.entries(DEDUCTION_TYPE_LABELS).map(([value, label]) => (
                                        <option key={value} value={value}>{label}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-gray-300 text-sm font-medium mb-2">
                                    Amount *
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={newDeduction.amount || 0}
                                    onChange={e => setNewDeduction(prev => ({ ...prev, amount: Number(e.target.value) }))}
                                    disabled={disabled}
                                    className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                    placeholder="500"
                                />
                            </div>

                            <div>
                                <label className="block text-gray-300 text-sm font-medium mb-2">
                                    Conditions
                                </label>
                                <input
                                    type="text"
                                    value={newDeduction.conditions || ''}
                                    onChange={e => setNewDeduction(prev => ({ ...prev, conditions: e.target.value }))}
                                    disabled={disabled}
                                    className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                    placeholder="More than 15 minutes late"
                                />
                            </div>
                        </div>

                        <div className="mb-4">
                            <label className="block text-gray-300 text-sm font-medium mb-2">
                                Description *
                            </label>
                            <textarea
                                value={newDeduction.description || ''}
                                onChange={e => setNewDeduction(prev => ({ ...prev, description: e.target.value }))}
                                disabled={disabled}
                                rows={2}
                                className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500/20 transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                                placeholder="Describe when this deduction applies"
                            />
                        </div>

                        <div className="flex justify-end gap-2">
                            <motion.button
                                type="button"
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setShowAddDeduction(false)}
                                disabled={disabled}
                                className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Cancel
                            </motion.button>
                            <motion.button
                                type="button"
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={addDeductionPolicy}
                                disabled={disabled || !newDeduction.name || !newDeduction.description}
                                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all duration-200 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Add Policy
                            </motion.button>
                        </div>
                    </motion.div>
                )}

                <div className="space-y-2">
                    {formData.deductionPolicies.map(policy => (
                        <div key={policy.id} className="flex items-center justify-between p-3 bg-gray-900/30 rounded-lg border border-gray-700/50">
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-white font-medium">{policy.name}</span>
                                    <span className={`px-2 py-1 rounded text-xs ${policy.type === DeductionType.FIXED_AMOUNT ? 'bg-blue-500/20 text-blue-300' :
                                        policy.type === DeductionType.PERCENTAGE ? 'bg-green-500/20 text-green-300' :
                                            'bg-orange-500/20 text-orange-300'
                                        }`}>
                                        {DEDUCTION_TYPE_LABELS[policy.type]}
                                    </span>
                                    <span className="text-gray-400 text-sm">
                                        {policy.type === DeductionType.PERCENTAGE ? `${policy.amount}%` : `₹${policy.amount}`}
                                    </span>
                                </div>
                                <p className="text-gray-400 text-sm">{policy.description}</p>
                                {policy.conditions && (
                                    <p className="text-gray-500 text-xs mt-1">Conditions: {policy.conditions}</p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => removeDeductionPolicy(policy.id)}
                                disabled={disabled}
                                className="text-red-400 hover:text-red-300 p-1 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <i className="ri-delete-bin-line"></i>
                            </button>
                        </div>
                    ))}

                    {formData.deductionPolicies.length === 0 && (
                        <p className="text-gray-500 text-sm text-center py-4">No deduction policies added</p>
                    )}
                </div>
            </div>
        </div>
    );
}