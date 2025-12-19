'use client';

import { EmploymentDetails as EmploymentDetailsType } from '@/types/enhanced-staff';
import { ContractType, SalaryType, ShiftType } from '@/types/staff-roles';

interface EmploymentDetailsProps {
  details: EmploymentDetailsType | undefined;
  isLoading?: boolean;
}

export default function EmploymentDetails({ details, isLoading }: EmploymentDetailsProps) {
  // Format currency
  const formatCurrency = (amount: number, currency: string = 'INR') => {
    if (!amount) return '₹0';
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Format work days
  const formatWorkDays = (days: string[]) => {
    if (!days || days.length === 0) return 'Not specified';
    return days.map(day => day.charAt(0).toUpperCase() + day.slice(1).toLowerCase()).join(', ');
  };

  // Format contract type
  const formatContractType = (type: ContractType) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  // Format salary type
  const formatSalaryType = (type: SalaryType) => {
    return type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
  };

  // Format shift type
  const formatShiftType = (type: ShiftType) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  if (isLoading) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-700 rounded w-48 mb-6"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-gray-800/30 rounded-lg p-4">
                <div className="h-4 bg-gray-700 rounded w-24 mb-3"></div>
                <div className="h-6 bg-gray-700 rounded w-full mb-2"></div>
                <div className="h-4 bg-gray-700 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!details) {
    return (
      <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
        <h2 className="text-xl font-semibold text-white mb-4">Employment Details</h2>
        <div className="text-center py-8">
          <i className="ri-information-line text-4xl text-gray-500 mb-4"></i>
          <p className="text-gray-400">No employment details available</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-800 rounded-xl p-6">
      <h2 className="text-xl font-semibold text-white mb-6">Employment Details</h2>

      {/* Salary & Compensation */}
      <div className="mb-8">
        <h3 className="text-lg font-medium text-white mb-4 flex items-center">
          <i className="ri-money-dollar-circle-line text-green-400 mr-2"></i>
          Salary & Compensation
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Base Salary</div>
            <div className="text-xl font-bold text-green-400">
              {formatCurrency(details.baseSalary, details.currency)}
            </div>
            <div className="text-xs text-gray-500">per {formatSalaryType(details.salaryType)}</div>
          </div>
          
          {details.overtimeRate && (
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
              <div className="text-sm text-gray-400 mb-1">Overtime Rate</div>
              <div className="text-xl font-bold text-blue-400">
                {details.overtimeRate}x
              </div>
              <div className="text-xs text-gray-500">regular hourly rate</div>
            </div>
          )}

          <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Currency</div>
            <div className="text-xl font-bold text-purple-400">
              {details.currency}
            </div>
          </div>
        </div>
      </div>

      {/* Working Hours & Schedule */}
      {details.workingHours && (
        <div className="mb-8">
          <h3 className="text-lg font-medium text-white mb-4 flex items-center">
            <i className="ri-time-line text-blue-400 mr-2"></i>
            Working Hours & Schedule
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {details.workingHours.regularHoursPerWeek && (
              <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
                <div className="text-sm text-gray-400 mb-1">Hours/Week</div>
                <div className="text-xl font-bold text-blue-400">
                  {details.workingHours.regularHoursPerWeek}h
                </div>
              </div>
            )}
            
            {details.workingHours.regularHoursPerDay && (
              <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
                <div className="text-sm text-gray-400 mb-1">Hours/Day</div>
                <div className="text-xl font-bold text-green-400">
                  {details.workingHours.regularHoursPerDay}h
                </div>
              </div>
            )}

            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
              <div className="text-sm text-gray-400 mb-1">Work Time</div>
              <div className="text-lg font-bold text-purple-400">
                {details.workingHours.startTime} - {details.workingHours.endTime}
              </div>
            </div>

            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
              <div className="text-sm text-gray-400 mb-1">Work Days</div>
              <div className="text-sm font-medium text-white">
                {formatWorkDays(details.workingHours.workDays)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Shift Pattern */}
      {details.shiftPattern && (
        <div className="mb-8">
          <h3 className="text-lg font-medium text-white mb-4 flex items-center">
            <i className="ri-calendar-line text-orange-400 mr-2"></i>
            Shift Information
          </h3>
          <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Shift Type</div>
            <div className="text-lg font-bold text-orange-400 mb-2">
              {formatShiftType(details.shiftPattern.type)}
            </div>
            {details.shiftPattern.shifts && details.shiftPattern.shifts.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs text-gray-500">Custom Shifts:</div>
                {details.shiftPattern.shifts.map((shift, index) => (
                  <div key={index} className="bg-gray-700/50 rounded p-2">
                    <div className="text-sm font-medium text-white">{shift.name}</div>
                    <div className="text-xs text-gray-400">
                      {shift.startTime} - {shift.endTime} | {shift.days.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Leave Entitlements */}
      <div className="mb-8">
        <h3 className="text-lg font-medium text-white mb-4 flex items-center">
          <i className="ri-calendar-check-line text-teal-400 mr-2"></i>
          Leave Entitlements
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {details.annualLeaveEntitlement && (
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
              <div className="text-sm text-gray-400 mb-1">Annual Leave</div>
              <div className="text-xl font-bold text-teal-400">
                {details.annualLeaveEntitlement}
              </div>
              <div className="text-xs text-gray-500">days per year</div>
            </div>
          )}

          {details.sickLeaveEntitlement && (
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
              <div className="text-sm text-gray-400 mb-1">Sick Leave</div>
              <div className="text-xl font-bold text-red-400">
                {details.sickLeaveEntitlement}
              </div>
              <div className="text-xs text-gray-500">days per year</div>
            </div>
          )}

          {details.personalLeaveEntitlement && (
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
              <div className="text-sm text-gray-400 mb-1">Personal Leave</div>
              <div className="text-xl font-bold text-yellow-400">
                {details.personalLeaveEntitlement}
              </div>
              <div className="text-xs text-gray-500">days per year</div>
            </div>
          )}
        </div>
        
        {details.paidHolidays && details.paidHolidays.length > 0 && (
          <div className="mt-4">
            <div className="text-sm text-gray-400 mb-2">Paid Holidays</div>
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
              <div className="flex flex-wrap gap-2">
                {details.paidHolidays.map((holiday, index) => (
                  <span key={index} className="px-2 py-1 bg-teal-900/30 text-teal-400 rounded text-xs">
                    {holiday}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Contract Information */}
      <div className="mb-8">
        <h3 className="text-lg font-medium text-white mb-4 flex items-center">
          <i className="ri-file-text-line text-indigo-400 mr-2"></i>
          Contract Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
            <div className="text-sm text-gray-400 mb-1">Contract Type</div>
            <div className="text-lg font-bold text-indigo-400">
              {formatContractType(details.contractType)}
            </div>
          </div>

          {details.probationPeriod && (
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
              <div className="text-sm text-gray-400 mb-1">Probation Period</div>
              <div className="text-lg font-bold text-yellow-400">
                {details.probationPeriod}
              </div>
              <div className="text-xs text-gray-500">days</div>
            </div>
          )}

          {details.noticePeriod && (
            <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
              <div className="text-sm text-gray-400 mb-1">Notice Period</div>
              <div className="text-lg font-bold text-orange-400">
                {details.noticePeriod}
              </div>
              <div className="text-xs text-gray-500">days</div>
            </div>
          )}
        </div>
      </div>

      {/* Benefits */}
      {details.benefits && details.benefits.length > 0 && (
        <div className="mb-8">
          <h3 className="text-lg font-medium text-white mb-4 flex items-center">
            <i className="ri-gift-line text-pink-400 mr-2"></i>
            Benefits & Perks
          </h3>
          <div className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
            <div className="flex flex-wrap gap-2">
              {details.benefits.map((benefit, index) => (
                <span key={index} className="px-3 py-2 bg-pink-900/30 text-pink-400 rounded-lg text-sm font-medium">
                  {benefit}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Deduction Policies */}
      {details.deductionPolicies && details.deductionPolicies.length > 0 && (
        <div className="mb-8">
          <h3 className="text-lg font-medium text-white mb-4 flex items-center">
            <i className="ri-subtract-line text-red-400 mr-2"></i>
            Deduction Policies
          </h3>
          <div className="space-y-3">
            {details.deductionPolicies.map((policy, index) => (
              <div key={policy.id || index} className="bg-gray-800/30 rounded-lg p-4 border border-gray-700">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="text-sm font-medium text-white">{policy.name}</div>
                      <span className={`px-2 py-1 rounded text-xs ${policy.isActive 
                        ? 'bg-green-900/30 text-green-400' 
                        : 'bg-gray-700/50 text-gray-500'}`}>
                        {policy.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="text-xs text-gray-400 mb-2">{policy.description}</div>
                    {policy.conditions && (
                      <div className="text-xs text-gray-500">Conditions: {policy.conditions}</div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-red-400">
                      {policy.type === 'PERCENTAGE' ? `${policy.amount}%` : formatCurrency(policy.amount, details.currency)}
                    </div>
                    <div className="text-xs text-gray-500">{policy.type.toLowerCase()}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
