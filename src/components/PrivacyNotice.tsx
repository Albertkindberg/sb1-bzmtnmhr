import React from 'react';
import { X, Shield, Check, AlertTriangle } from 'lucide-react';

interface PrivacyNoticeProps {
  onClose: () => void;
}

export function PrivacyNotice({ onClose }: PrivacyNoticeProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-xl">
          <div className="flex items-center gap-3">
            <Shield className="text-[#00703c]" size={24} />
            <h2 className="text-xl font-bold text-gray-900">Data Privacy Notice</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="px-6 py-6 space-y-6">
          <p className="text-gray-700 leading-relaxed">
            We take data privacy seriously. This tool has been built to process funding eligibility checks without storing or sharing any learner information.
          </p>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Check className="text-green-600" size={20} />
              What We Process
            </h3>
            <p className="text-gray-700 mb-3">When you upload a file or paste data, we:</p>
            <ul className="space-y-2 ml-4">
              <li className="flex items-start gap-2 text-gray-700">
                <div className="w-1.5 h-1.5 bg-[#00703c] rounded-full mt-2 flex-shrink-0"></div>
                Extract the postcode from the selected column
              </li>
              <li className="flex items-start gap-2 text-gray-700">
                <div className="w-1.5 h-1.5 bg-[#00703c] rounded-full mt-2 flex-shrink-0"></div>
                Match each postcode to its funding area using our own secure database
              </li>
              <li className="flex items-start gap-2 text-gray-700">
                <div className="w-1.5 h-1.5 bg-[#00703c] rounded-full mt-2 flex-shrink-0"></div>
                Return an eligibility result and append this to your original data
              </li>
            </ul>
            <p className="text-gray-700 mt-3">
              All other data in your file — such as learner names, notes, or internal IDs — is left untouched and preserved in your output.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <AlertTriangle className="text-red-600" size={20} />
              What We Don't Do
            </h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-gray-700">
                <X className="text-red-600 flex-shrink-0 mt-0.5" size={16} />
                We do not store any data you upload or paste
              </li>
              <li className="flex items-start gap-3 text-gray-700">
                <X className="text-red-600 flex-shrink-0 mt-0.5" size={16} />
                We do not log postcode lookups or results
              </li>
              <li className="flex items-start gap-3 text-gray-700">
                <X className="text-red-600 flex-shrink-0 mt-0.5" size={16} />
                We do not access or use any non-postcode columns for processing
              </li>
              <li className="flex items-start gap-3 text-gray-700">
                <X className="text-red-600 flex-shrink-0 mt-0.5" size={16} />
                We do not share any data with third parties
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Shield className="text-[#00703c]" size={20} />
              How It Works
            </h3>
            <p className="text-gray-700 leading-relaxed">
              All processing is done in real time via secure, encrypted requests to our database. Your data is processed temporarily in memory and is never saved on our servers.<br></br><br></br>If you have any questions or concerns you can contact albert@asfpostcodechecker.co.uk
            </p>
          </div>
        </div>

        <div className="sticky bottom-0 bg-gray-50 px-6 py-4 border-t border-gray-200 rounded-b-xl">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] transition-colors focus:outline-none focus:ring-2 focus:ring-[#00703c] focus:ring-offset-2"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}