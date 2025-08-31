'use client';

import { useState } from 'react';
import GymErrorBoundary from './GymErrorBoundary';
import GymComponentErrorBoundary from './GymComponentErrorBoundary';

// Component that throws an error for testing
function ErrorThrowingComponent({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Test error for error boundary');
  }
  return (
    <div className="bg-green-500/20 border border-green-500/30 rounded-lg p-4 text-center">
      <i className="ri-check-line text-green-400 text-2xl mb-2"></i>
      <p className="text-green-400">Component is working correctly!</p>
    </div>
  );
}

/**
 * Test component to verify error boundaries work correctly
 * This component can be used for testing and development purposes
 */
export default function ErrorBoundaryTest() {
  const [throwError, setThrowError] = useState(false);
  const [throwComponentError, setThrowComponentError] = useState(false);

  return (
    <div className="p-6 space-y-8 bg-gray-900 min-h-screen">
      <h1 className="text-white text-2xl font-bold">Error Boundary Test</h1>
      
      {/* General Error Boundary Test */}
      <section>
        <h2 className="text-white text-lg font-semibold mb-4">General Error Boundary</h2>
        <div className="space-y-4">
          <button
            onClick={() => setThrowError(!throwError)}
            className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-all duration-200"
          >
            {throwError ? 'Fix Error' : 'Trigger Error'}
          </button>
          
          <GymErrorBoundary
            onError={(error, errorInfo) => {
              console.log('General error boundary caught:', error, errorInfo);
            }}
          >
            <ErrorThrowingComponent shouldThrow={throwError} />
          </GymErrorBoundary>
        </div>
      </section>

      {/* Component-Specific Error Boundary Test */}
      <section>
        <h2 className="text-white text-lg font-semibold mb-4">Component Error Boundary</h2>
        <div className="space-y-4">
          <button
            onClick={() => setThrowComponentError(!throwComponentError)}
            className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-all duration-200"
          >
            {throwComponentError ? 'Fix Component Error' : 'Trigger Component Error'}
          </button>
          
          <GymComponentErrorBoundary
            componentName="Test Component"
            onError={(error, errorInfo) => {
              console.log('Component error boundary caught:', error, errorInfo);
            }}
            onRetry={() => {
              console.log('Retry button clicked');
              setThrowComponentError(false);
            }}
          >
            <ErrorThrowingComponent shouldThrow={throwComponentError} />
          </GymComponentErrorBoundary>
        </div>
      </section>

      {/* Custom Fallback Test */}
      <section>
        <h2 className="text-white text-lg font-semibold mb-4">Custom Fallback Error Boundary</h2>
        <GymErrorBoundary
          fallback={
            <div className="bg-purple-500/20 border border-purple-500/30 rounded-lg p-4 text-center">
              <i className="ri-magic-line text-purple-400 text-2xl mb-2"></i>
              <p className="text-purple-400">Custom fallback UI is working!</p>
            </div>
          }
        >
          <div className="bg-blue-500/20 border border-blue-500/30 rounded-lg p-4 text-center">
            <i className="ri-shield-check-line text-blue-400 text-2xl mb-2"></i>
            <p className="text-blue-400">This component is protected by a custom fallback!</p>
          </div>
        </GymErrorBoundary>
      </section>
    </div>
  );
}