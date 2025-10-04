import React, { useState, useEffect } from 'react';
import { Settings, User, Building, Mail, Key, Check, AlertCircle, Loader2, Crown } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useUserPlan } from '../hooks/useUserPlan';
import { useOrgContext } from '../hooks/useOrgContext';
import { supabase } from '../lib/supabase';

export function SettingsPage() {
  const { user } = useAuth();
  const { plan, loading: planLoading } = useUserPlan(user);
  const { orgId, orgName, loading: orgLoading } = useOrgContext(user);
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const getPlanDisplayName = (planType: string) => {
    switch (planType) {
      case 'bulk_api':
        return 'Bulk API Plan';
      case 'bulk':
        return 'Bulk Plan';
      case 'free':
        return 'Free Plan';
      default:
        return 'Unknown Plan';
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) {
      setResetError('No email address found for this account');
      return;
    }

    try {
      setIsResettingPassword(true);
      setResetError(null);
      setResetSuccess(false);

      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: `${window.location.origin}/reset-password`
      });

      if (error) {
        throw error;
      }

      setResetSuccess(true);
      // Clear success message after 5 seconds
      setTimeout(() => setResetSuccess(false), 5000);

    } catch (err) {
      console.error('Password reset error:', err);
      setResetError(err instanceof Error ? err.message : 'Failed to send password reset email');
    } finally {
      setIsResettingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Settings</h2>
        <p className="text-gray-600 mt-1">
          We're working on additional settings like notifications, preferences, and more.
        </p>
      </div>

      {/* Account Information */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <User size={20} className="text-[#00703c]" />
          <h3 className="text-lg font-semibold text-gray-900">Account Information</h3>
        </div>

        <div className="space-y-4">
          {/* Email Address */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address
            </label>
            <div className="flex items-center gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
              <Mail size={16} className="text-gray-500" />
              <span className="text-gray-900">{user?.email || 'Not available'}</span>
            </div>
          </div>

          {/* Organization Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Organisation
            </label>
            <div className="flex items-center gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
              <Building size={16} className="text-gray-500" />
              {orgLoading ? (
                <div className="flex items-center gap-2">
                  <Loader2 size={14} className="animate-spin text-gray-400" />
                  <span className="text-gray-500">Loading...</span>
                </div>
              ) : (
                <span className="text-gray-900">{orgName || 'No organisation found'}</span>
              )}
            </div>
          </div>

          {/* Current Plan */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Current Plan
            </label>
            <div className="flex items-center gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
              <Crown size={16} className="text-gray-500" />
              {planLoading ? (
                <div className="flex items-center gap-2">
                  <Loader2 size={14} className="animate-spin text-gray-400" />
                  <span className="text-gray-500">Loading...</span>
                </div>
              ) : (
                <span className="text-gray-900">{getPlanDisplayName(plan)}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Security Settings */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Key size={20} className="text-green-600" />
          <h3 className="text-lg font-semibold text-gray-900">Security</h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <p className="text-sm text-gray-600 mb-3">
              Reset your password to receive a secure link via email
            </p>
            
            {/* Success Message */}
            {resetSuccess && (
              <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-lg mb-4">
                <Check size={20} className="text-green-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-green-800">Password Reset Email Sent</h4>
                  <p className="text-green-700 mt-1">
                    Check your email for a secure link to reset your password.
                  </p>
                </div>
              </div>
            )}

            {/* Error Message */}
            {resetError && (
              <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg mb-4">
                <AlertCircle size={20} className="text-red-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-red-800">Reset Failed</h4>
                  <p className="text-red-700 mt-1">{resetError}</p>
                </div>
              </div>
            )}

            <button
              onClick={handlePasswordReset}
              disabled={isResettingPassword || !user?.email}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-[#00703c] focus:ring-offset-2"
            >
              {isResettingPassword ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Sending Reset Email...
                </>
              ) : (
                <>
                  <Mail size={16} />
                  Send Password Reset Email
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Additional Settings Placeholder */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Settings size={20} className="text-gray-600" />
          <h3 className="text-lg font-semibold text-gray-900">Additional Settings</h3>
        </div>
        
        <div className="text-center py-8">
          <Settings size={48} className="mx-auto text-gray-300 mb-4" />
          <h4 className="text-lg font-medium text-gray-900 mb-2">More Settings Coming Soon</h4>
          <p className="text-gray-600">
            We're working on additional settings like notifications, preferences, and more.
          </p>
        </div>
      </div>
    </div>
  );
}