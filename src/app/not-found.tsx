
"use client";
import React from 'react';
import { useRouter } from 'next/navigation';

export default function NotFound() {
  const router = useRouter();
  return (
    <div className="flex flex-col items-center justify-center min-h-[100vh] bg-gray-100">
  <h1 className="text-6xl font-bold text-gray-800 mb-4">🚧</h1>
  <h2 className="text-2xl text-gray-600 mb-2">This feature is coming soon!</h2>
  <p className="text-gray-500 mb-6">We're working hard to bring you this page. Please check back later.</p>
      <button
        onClick={() => router.back()}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
      >
        Go Back
      </button>
    </div>
  );
}
