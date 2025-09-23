'use client';

import { MigrationPlan, MigrationPlanStepProps } from '@/types/migration';
import { useEffect, useState } from 'react';

export default function MigrationPlanStep({ migrationData, uploadedFiles, onBack }: MigrationPlanStepProps) {
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(true);
  const [migrationPlan, setMigrationPlan] = useState<MigrationPlan | null>(null);

  // Simulate AI plan generation
  useEffect(() => {
    const timer = setTimeout(() => {
      setMigrationPlan({
        estimatedTime: '3-5 business days',
        complexity: 'Medium',
        dataEntities: [
          { name: 'Members', count: migrationData.memberCount, status: 'ready' },
          { name: 'Membership Plans', count: migrationData.planCount, status: 'ready' },
          { name: 'Payment Records', count: 'TBD', status: 'analyzing' },
          { name: 'Staff Records', count: 'TBD', status: 'analyzing' }
        ],
        steps: [
          { step: 1, title: 'Data Validation', description: 'Validate and clean uploaded data files', duration: '1 day', status: 'pending' },
          { step: 2, title: 'Schema Mapping', description: 'Map old data structure to RepSet format', duration: '1 day', status: 'pending' },
          { step: 3, title: 'Data Transformation', description: 'Transform and normalize data', duration: '2 days', status: 'pending' },
          { step: 4, title: 'Import & Verification', description: 'Import data and verify accuracy', duration: '1 day', status: 'pending' }
        ],
        risks: [
          { level: 'low', message: 'Some member contact information may need manual review' },
          { level: 'medium', message: 'Payment history integration depends on data format' }
        ]
      });
      setIsGeneratingPlan(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, [migrationData]);

  if (isGeneratingPlan) {
    return (
      <div className="p-8">
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <div className="w-8 h-8 border-2 border-red-400 border-t-transparent rounded-full animate-spin"></div>
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Generating Migration Plan</h2>
          <p className="text-gray-400">Our AI is analyzing your data and creating a customized migration plan...</p>
          <div className="mt-6 bg-gray-800/50 rounded-lg p-4 max-w-md mx-auto">
            <div className="text-sm text-gray-300 space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span>Analyzing file structure</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                <span>Mapping data relationships</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                <span>Calculating migration timeline</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-white mb-2">AI-Generated Migration Plan</h2>
        <p className="text-gray-400">Review the migration plan created specifically for your gym's data.</p>
      </div>

      {/* Plan Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gray-800/50 rounded-lg p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-time-line text-blue-400"></i>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-300">Estimated Time</h3>
              <p className="text-white font-semibold">{migrationPlan?.estimatedTime}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-bar-chart-line text-orange-400"></i>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-300">Complexity</h3>
              <p className="text-white font-semibold">{migrationPlan?.complexity}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-lg p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
              <i className="ri-file-list-line text-green-400"></i>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-300">Files Analyzed</h3>
              <p className="text-white font-semibold">{uploadedFiles.length} files</p>
            </div>
          </div>
        </div>
      </div>

      {/* Data Entities */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-white mb-4">Data to be Migrated</h3>
        <div className="space-y-3">
          {migrationPlan?.dataEntities.map((entity, index) => (
            <div key={index} className="bg-gray-800/50 rounded-lg p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-700 rounded-lg flex items-center justify-center">
                  <i className="ri-database-line text-gray-400"></i>
                </div>
                <div>
                  <h4 className="text-white font-medium">{entity.name}</h4>
                  <p className="text-sm text-gray-400">{entity.count} records</p>
                </div>
              </div>
              <div className={`px-3 py-1 rounded-full text-xs font-medium ${entity.status === 'ready' ? 'bg-green-500/20 text-green-400' :
                'bg-yellow-500/20 text-yellow-400'
                }`}>
                {entity.status}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Migration Steps */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-white mb-4">Migration Process</h3>
        <div className="space-y-4">
          {migrationPlan?.steps.map((step, index) => (
            <div key={step.step} className="bg-gray-800/50 rounded-lg p-4">
              <div className="flex items-start gap-4">
                <div className="w-8 h-8 bg-red-500/20 rounded-full flex items-center justify-center text-red-400 font-semibold text-sm">
                  {step.step}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-white font-medium">{step.title}</h4>
                    <span className="text-sm text-gray-400">{step.duration}</span>
                  </div>
                  <p className="text-gray-400 text-sm">{step.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Risk Assessment */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold text-white mb-4">Risk Assessment</h3>
        <div className="space-y-3">
          {migrationPlan?.risks.map((risk, index) => (
            <div key={index} className="bg-gray-800/50 rounded-lg p-4 flex items-start gap-3">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${risk.level === 'low' ? 'bg-green-500/20' :
                risk.level === 'medium' ? 'bg-yellow-500/20' : 'bg-red-500/20'
                }`}>
                <div className={`w-2 h-2 rounded-full ${risk.level === 'low' ? 'bg-green-400' :
                  risk.level === 'medium' ? 'bg-yellow-400' : 'bg-red-400'
                  }`}></div>
              </div>
              <div>
                <div className={`text-sm font-medium capitalize ${risk.level === 'low' ? 'text-green-400' :
                  risk.level === 'medium' ? 'text-yellow-400' : 'text-red-400'
                  }`}>
                  {risk.level} Risk
                </div>
                <p className="text-gray-400 text-sm">{risk.message}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-between pt-6 border-t border-gray-800">
        <button
          onClick={onBack}
          className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-colors whitespace-nowrap"
        >
          <i className="ri-arrow-left-line mr-2"></i>
          Back to Files
        </button>

        <div className="flex gap-3">
          <button
            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            Download Plan
            <i className="ri-download-line ml-2"></i>
          </button>
          <button
            className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-medium rounded-lg transition-colors whitespace-nowrap"
          >
            Approve & Start Migration
            <i className="ri-check-line ml-2"></i>
          </button>
        </div>
      </div>
    </div>
  );
}