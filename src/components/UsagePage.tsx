import React from 'react';
import { BarChart3, User, Key, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useUserPlan } from '../hooks/useUserPlan';
import { useOrgContext } from '../hooks/useOrgContext';
import { useOrgUsageWithLimits } from '../hooks/useOrgUsageWithLimits';
import { useMyUserUsage } from '../hooks/useMyUserUsage';
import { useApiKeyUsage } from '../hooks/useApiKeyUsage';
import { useUsageRefresh } from '../hooks/useUsageRefresh';
import { formatNumber } from '../utils/formatNumber';

export function UsagePage() {
  const { user } = useAuth();
  const { plan } = useUserPlan(user);
  const { orgId } = useOrgContext(user);
  const refreshToken = useUsageRefresh();
  
  // Data hooks
  const { data: orgUsage, isLoading: orgLoading, error: orgError, refetch: refetchOrg } = useOrgUsageWithLimits(orgId, refreshToken);
  const { data: userUsage, isLoading: userLoading, error: userError, refetch: refetchUser } = useMyUserUsage(orgId, user?.id || null, refreshToken);
  const { data: apiKeyUsage, isLoading: apiLoading, error: apiError, refetch: refetchApi } = useApiKeyUsage(orgId, refreshToken);

  // Refresh all data when refreshToken changes
  React.useEffect(() => {
    if (refreshToken) {
      refetchOrg();
      refetchUser();
      refetchApi();
    }
  }, [refreshToken, refetchOrg, refetchUser, refetchApi]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Usage & Billing</h2>
        <p className="text-gray-600 mt-1">
          Monitor your organisation's API usage and billing information
        </p>
      </div>

      {/* Organization Totals Card - Only show for paid plans */}
      {plan !== 'free' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={20} className="text-[#00703c]" />
            <h3 className="text-lg font-semibold text-gray-900">Organisation Totals</h3>
          </div>

          {orgLoading ? (
            <div>
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-gray-600">Credits</span>
                  <div className="w-20 h-4 bg-gray-200 rounded animate-pulse"></div>
                </div>
                <div className="w-full h-2 bg-gray-200 rounded animate-pulse"></div>
              </div>
            </div>
          ) : orgError ? (
            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle size={20} className="text-red-600 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-red-800">Error Loading Organisation Usage</h4>
                <p className="text-red-700 mt-1">{orgError}</p>
              </div>
            </div>
          ) : orgUsage ? (
            <div>
              {/* Credits Tile */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-gray-600">Credits</span>
                  <span className="text-sm font-medium text-gray-900">
                    {formatNumber(orgUsage.credits_used)} / {formatNumber(orgUsage.credit_limit)}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 mb-1">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${
                      orgUsage.status === 'over'
                        ? 'bg-red-500'
                        : orgUsage.status === 'near'
                          ? 'bg-yellow-500'
                          : 'bg-green-500'
                    }`}
                    style={{ width: `${Math.min((orgUsage.credits_used / Math.max(orgUsage.credit_limit, 1)) * 100, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-gray-500">
                    {formatNumber(Math.max(orgUsage.credit_limit - orgUsage.credits_used, 0))} remaining
                  </span>
                  <span className="text-xs text-gray-500" title={orgUsage.cycle_started_at ? `Cycle started: ${new Date(orgUsage.cycle_started_at).toLocaleDateString()}` : 'Cycle start date not available'}>
                    since {orgUsage.cycle_started_at ? new Date(orgUsage.cycle_started_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-gray-500">No organisation usage data available</p>
            </div>
          )}
        </div>
      )}

      {/* Second Row: My Usage + API Key Usage */}
      <div className={`grid grid-cols-1 ${plan === 'free' ? '' : 'lg:grid-cols-2'} gap-6`}>
        {/* My Bulk Usage */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <User size={20} className="text-green-600" />
            <h3 className="text-lg font-semibold text-gray-900">My Bulk Usage</h3>
          </div>

          {userLoading ? (
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Credits</span>
                <div className="w-16 h-4 bg-gray-200 rounded animate-pulse"></div>
              </div>
            </div>
          ) : userError ? (
            <div className="text-center py-4">
              <p className="text-red-600 text-sm">Error: {userError}</p>
            </div>
          ) : userUsage ? (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Credits Used</span>
                <span className="text-lg font-semibold text-gray-900">
                  {formatNumber(userUsage.credits_used)}
                </span>
              </div>
              {userUsage.last_updated && (
                <div className="pt-2 border-t border-gray-100">
                  <p className="text-xs text-gray-500">
                    Last updated: {new Date(userUsage.last_updated).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-gray-500 text-sm">No usage data yet</p>
            </div>
          )}
        </div>

        {/* API Key Usage Table - Only show for paid plans */}
        {plan !== 'free' && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Key size={20} className="text-purple-600" />
              <h3 className="text-lg font-semibold text-gray-900">API Key Usage</h3>
            </div>

            {apiLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex justify-between items-center py-2">
                    <div className="w-24 h-4 bg-gray-200 rounded animate-pulse"></div>
                    <div className="flex gap-4">
                      <div className="w-12 h-4 bg-gray-200 rounded animate-pulse"></div>
                      <div className="w-12 h-4 bg-gray-200 rounded animate-pulse"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : apiError ? (
              <div className="text-center py-4">
                <p className="text-red-600 text-sm">Error: {apiError}</p>
              </div>
            ) : apiKeyUsage.length === 0 ? (
              <div className="text-center py-8">
                <Key size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500">No API usage yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b border-gray-200">
                    <tr>
                      <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider pb-2">
                        Key Label
                      </th>
                      <th className="text-right text-xs font-medium text-gray-500 uppercase tracking-wider pb-2">
                        Credits
                      </th>
                      <th className="text-right text-xs font-medium text-gray-500 uppercase tracking-wider pb-2">
                        Last Updated
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {apiKeyUsage.map((keyUsage) => (
                      <tr key={keyUsage.api_key_id}>
                        <td className="py-3 text-sm text-gray-900">
                          {keyUsage.api_key_label || 'Unnamed Key'}
                        </td>
                        <td className="py-3 text-sm text-gray-900 text-right">
                          {formatNumber(keyUsage.credits_used)}
                        </td>
                        <td className="py-3 text-sm text-gray-500 text-right">
                          {keyUsage.last_updated
                            ? new Date(keyUsage.last_updated).toLocaleDateString()
                            : 'Never'
                          }
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}