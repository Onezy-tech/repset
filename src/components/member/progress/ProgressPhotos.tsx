'use client';

import { useState } from 'react';

export default function ProgressPhotos() {
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  const photos = [
    {
      id: 1,
      date: '2024-01-15',
      type: 'front',
      thumbnail: 'https://readdy.ai/api/search-image?query=fitness%20transformation%20progress%20photo%20front%20view%20bodybuilding%20before%20athletic%20male%20torso%20mirror%20selfie%20gym%20lighting%20professional&width=200&height=300&seq=progress1&orientation=portrait',
      full: 'https://readdy.ai/api/search-image?query=fitness%20transformation%20progress%20photo%20front%20view%20bodybuilding%20before%20athletic%20male%20torso%20mirror%20selfie%20gym%20lighting%20professional&width=400&height=600&seq=progress1f&orientation=portrait'
    },
    {
      id: 2,
      date: '2024-01-15',
      type: 'side',
      thumbnail: 'https://readdy.ai/api/search-image?query=fitness%20transformation%20progress%20photo%20side%20view%20profile%20bodybuilding%20athletic%20male%20torso%20mirror%20selfie%20gym%20lighting%20professional&width=200&height=300&seq=progress2&orientation=portrait',
      full: 'https://readdy.ai/api/search-image?query=fitness%20transformation%20progress%20photo%20side%20view%20profile%20bodybuilding%20athletic%20male%20torso%20mirror%20selfie%20gym%20lighting%20professional&width=400&height=600&seq=progress2f&orientation=portrait'
    },
    {
      id: 3,
      date: '2024-02-15',
      type: 'front',
      thumbnail: 'https://readdy.ai/api/search-image?query=fitness%20transformation%20progress%20photo%20front%20view%20bodybuilding%20after%20athletic%20muscular%20male%20torso%20mirror%20selfie%20gym%20lighting%20professional&width=200&height=300&seq=progress3&orientation=portrait',
      full: 'https://readdy.ai/api/search-image?query=fitness%20transformation%20progress%20photo%20front%20view%20bodybuilding%20after%20athletic%20muscular%20male%20torso%20mirror%20selfie%20gym%20lighting%20professional&width=400&height=600&seq=progress3f&orientation=portrait'
    },
    {
      id: 4,
      date: '2024-02-15',
      type: 'side',
      thumbnail: 'https://readdy.ai/api/search-image?query=fitness%20transformation%20progress%20photo%20side%20view%20profile%20bodybuilding%20after%20athletic%20muscular%20male%20torso%20mirror%20selfie%20gym%20lighting%20professional&width=200&height=300&seq=progress4&orientation=portrait',
      full: 'https://readdy.ai/api/search-image?query=fitness%20transformation%20progress%20photo%20side%20view%20profile%20bodybuilding%20after%20athletic%20muscular%20male%20torso%20mirror%20selfie%20gym%20lighting%20professional&width=400&height=600&seq=progress4f&orientation=portrait'
    }
  ];

  return (
    <div className="bg-gray-800/40 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-white">Progress Photos</h2>
        <button className="flex items-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white text-sm font-medium hover:scale-105 transition-all duration-300 whitespace-nowrap">
          <i className="ri-camera-line"></i>
          Add Photo
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {photos.map((photo) => (
          <div key={photo.id} className="relative group cursor-pointer" onClick={() => setSelectedPhoto(photo.full)}>
            <div className="aspect-[3/4] rounded-xl overflow-hidden bg-gray-900/50">
              <img
                src={photo.thumbnail}
                alt={`Progress photo ${photo.type}`}
                className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300" />
              <div className="absolute top-2 right-2 w-8 h-8 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <i className="ri-eye-line text-white text-sm"></i>
              </div>
            </div>
            
            <div className="mt-2">
              <div className="flex items-center justify-between">
                <span className="text-white text-sm font-medium capitalize">{photo.type} View</span>
                <span className="text-gray-400 text-xs">{new Date(photo.date).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 p-3 bg-gray-900/50 rounded-xl">
        <div className="flex items-center gap-2 mb-2">
          <i className="ri-lightbulb-line text-yellow-500"></i>
          <span className="text-white text-sm font-medium">Photo Tips</span>
        </div>
        <ul className="text-gray-400 text-xs space-y-1">
          <li>• Take photos at the same time of day</li>
          <li>• Use consistent lighting and background</li>
          <li>• Wear similar clothing for comparison</li>
          <li>• Take front, side, and back views</li>
        </ul>
      </div>

      {selectedPhoto && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setSelectedPhoto(null)}
        >
          <div className="relative max-w-md mx-auto">
            <img
              src={selectedPhoto}
              alt="Progress photo"
              className="w-full h-auto rounded-xl"
            />
            <button
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-4 right-4 w-10 h-10 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center text-white hover:bg-black/70 transition-colors"
            >
              <i className="ri-close-line"></i>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
