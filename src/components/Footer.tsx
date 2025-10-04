import React from 'react';

interface FooterProps {
  onPrivacyClick?: () => void;
}

export function Footer({ onPrivacyClick }: FooterProps) {
  return (
    <footer className="bg-white border-t border-gray-200 mt-16">
      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <div>
            © 2025 Property of Pierlink ApS
          </div>
          <div>
            <button
              onClick={onPrivacyClick}
              className="text-[#00703c] hover:text-[#005a31] hover:underline transition-colors"
            >
              Data Privacy Notice
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}