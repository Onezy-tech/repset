'use client';

import { Profile, ProfileStats } from '@/types/member/profile';
import { Check, Copy, Facebook, Info, Linkedin, Twitter, X } from 'lucide-react';
import { useState } from 'react';

interface ShareProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: Profile;
  stats: ProfileStats;
  gymId: string;
  userId?: string;
}

export default function ShareProfileModal({ 
  isOpen, 
  onClose, 
  profile, 
  stats, 
  gymId, 
  userId 
}: ShareProfileModalProps) {
  const [copied, setCopied] = useState(false);
  const [shareMethod, setShareMethod] = useState('link');
  
  // Generate profile URL using user ID and gym ID
  const generateProfileUrl = () => {
    if (!userId || !gymId) {
      // Fallback to current page URL if data is missing
      return typeof window !== 'undefined' ? window.location.href : '';
    }
    
    // Create a shareable profile URL - for now using the current structure
    // In the future, this could be a public profile route like /profile/[userId] or /gym/[gymId]/member/[userId]
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
    return `${baseUrl}/${gymId}/member/profile/${userId}`;
  };
  
  const profileUrl = generateProfileUrl();
  
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && process.env.NODE_ENV === "development" && console.error('Failed to copy: ', err);
      // Fallback for browsers that don't support clipboard API
      try {
        const textArea = document.createElement('textarea');
        textArea.value = profileUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (fallbackErr) {
        
      }
    }
  };

  const handleShare = (platform: string) => {
    const displayName = profile.firstName && profile.lastName 
      ? `${profile.firstName} ${profile.lastName}` 
      : 'My';
    const checkins = stats?.checkins || 0;
    const classes = stats?.classes || 0;
    const text = `🏋️ Check out ${displayName === 'My' ? 'my' : displayName + "'s"} fitness progress! ${checkins} check-ins and ${classes} classes completed. Join me on my fitness journey!`;
    const url = encodeURIComponent(profileUrl);
    const encodedText = encodeURIComponent(text);
    
    let shareUrl = '';
    
    switch (platform) {
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodedText}&url=${url}`;
        break;
      case 'linkedin':
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
        break;
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${encodedText} ${url}`;
        break;
    }
    
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl max-w-md w-full border border-gray-700/50 shadow-2xl">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Share Profile</h3>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-all duration-300"
            >
              <X size={16} />
            </button>
          </div>

          <div className="space-y-6">
            <div className="flex gap-2 bg-gray-800/50 rounded-lg p-1 border border-gray-700/50">
              <button
                onClick={() => setShareMethod('link')}
                className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-all duration-300 whitespace-nowrap ${
                  shareMethod === 'link'
                    ? 'bg-red-500 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                }`}
              >
                Copy Link
              </button>
              <button
                onClick={() => setShareMethod('social')}
                className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-all duration-300 whitespace-nowrap ${
                  shareMethod === 'social'
                    ? 'bg-red-500 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                }`}
              >
                Social Media
              </button>
            </div>

            {shareMethod === 'link' && (
              <div className="space-y-4">
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Profile Link
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={profileUrl || 'Generating profile URL...'}
                      readOnly
                      className="flex-1 bg-gray-900/50 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-red-500"
                    />
                    <button
                      onClick={handleCopyLink}
                      disabled={!profileUrl}
                      className="px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg text-white font-medium transition-all duration-300 hover:scale-105 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                    >
                      {copied ? (
                        <>
                          <Check size={16} />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy size={16} />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Info size={16} className="text-blue-400 mt-0.5" />
                    <div className="text-sm text-blue-300">
                      <p className="font-medium mb-1">Privacy Notice</p>
                      <p>Your shared profile will show your fitness achievements, workout streak, and progress statistics. Personal information remains private.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {shareMethod === 'social' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => handleShare('facebook')}
                    className="flex items-center gap-3 p-4 bg-blue-600/20 hover:bg-blue-600/30 border border-blue-600/30 rounded-lg text-blue-300 hover:text-blue-200 transition-all duration-300 hover:scale-105"
                  >
                    <Facebook size={20} />
                    <span className="font-medium">Facebook</span>
                  </button>
                  
                  <button
                    onClick={() => handleShare('twitter')}
                    className="flex items-center gap-3 p-4 bg-sky-500/20 hover:bg-sky-500/30 border border-sky-500/30 rounded-lg text-sky-300 hover:text-sky-200 transition-all duration-300 hover:scale-105"
                  >
                    <Twitter size={20} />
                    <span className="font-medium">Twitter</span>
                  </button>
                  
                  <button
                    onClick={() => handleShare('linkedin')}
                    className="flex items-center gap-3 p-4 bg-blue-700/20 hover:bg-blue-700/30 border border-blue-700/30 rounded-lg text-blue-300 hover:text-blue-200 transition-all duration-300 hover:scale-105"
                  >
                    <Linkedin size={20} />
                    <span className="font-medium">LinkedIn</span>
                  </button>
                  
                  <button
                    onClick={() => handleShare('whatsapp')}
                    className="flex items-center gap-3 p-4 bg-green-600/20 hover:bg-green-600/30 border border-green-600/30 rounded-lg text-green-300 hover:text-green-200 transition-all duration-300 hover:scale-105"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488"/>
                    </svg>
                    <span className="font-medium">WhatsApp</span>
                  </button>
                </div>

                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
                  <h4 className="text-white font-medium mb-2">Preview Message</h4>
                  <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-600">
                    <p className="text-gray-300 text-sm">
                      {(() => {
                        const displayName = profile.firstName && profile.lastName 
                          ? `${profile.firstName} ${profile.lastName}` 
                          : 'My';
                        const checkins = stats?.checkins || 0;
                        const classes = stats?.classes || 0;
                        return `🏋️ Check out ${displayName === 'My' ? 'my' : displayName + "'s"} fitness progress! ${checkins} check-ins and ${classes} classes completed. Join me on my fitness journey!`;
                      })()}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-3 mt-6 pt-6 border-t border-gray-700/50">
            <button
              onClick={onClose}
              className="flex-1 py-2 px-4 bg-gray-700 hover:bg-gray-600 rounded-lg text-white font-medium transition-all duration-300 hover:scale-105 whitespace-nowrap"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
