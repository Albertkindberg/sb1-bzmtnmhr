import React, { useState, useRef, useEffect } from 'react';
import { MapPin, LogOut, User, ChevronDown, BarChart3, CreditCard, Key, LayoutGrid as Layout, Settings } from 'lucide-react';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { useOrgUsageWithLimits } from '../hooks/useOrgUsageWithLimits';
import { useOrgContext } from '../hooks/useOrgContext';
import { useUserPlan } from '../hooks/useUserPlan';
import { useUsageRefresh } from '../hooks/useUsageRefresh';
import { formatNumber } from '../utils/formatNumber';

interface HeaderProps {
  user: SupabaseUser | null;
  onLogout: () => void;
}

export function Header({ user, onLogout }: HeaderProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { orgId } = useOrgContext(user);
  const refreshToken = useUsageRefresh();
  const { data, isLoading, error, pctCredits, remainingCredits } = useOrgUsageWithLimits(orgId, refreshToken);
  const { plan } = useUserPlan(user);


  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNavigation = (path: string) => {
    setIsDropdownOpen(false);
    window.location.href = path;
  };

  const handleLogout = () => {
    setIsDropdownOpen(false);
    onLogout();
  };

  // Don't render anything if user is null
  if (!user) {
    return null;
  }

  return (
    <div className="bg-white border-b border-gray-200 px-4 py-4 mb-8">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/ASF Favicon (2).svg" alt="ASF Logo" className="w-10 h-10" />
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              Internal Bulk Postcode Checker
            </h1>
            <p className="text-sm text-gray-600">
              Check multiple postcodes for eligibility - Staff use only
            </p>
          </div>
        </div>

        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg px-3 py-2 transition-colors"
          >
            <User size={16} />
            <span>{user?.email || 'Guest'}</span>
            <ChevronDown size={16} className={`transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
              {/* Usage Stats Section */}
              <div className="p-4 border-b border-gray-200">
                <h3 className="text-sm font-medium text-gray-900 mb-3">Organisation Usage</h3>
                
                {isLoading ? (
                  <div>
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm text-gray-600">Credits</span>
                        <div className="w-20 h-4 bg-gray-200 rounded animate-pulse"></div>
                      </div>
                      <div className="w-full h-2 bg-gray-200 rounded animate-pulse"></div>
                    </div>
                  </div>
                ) : error ? (
                  <div>
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm text-gray-600">Credits</span>
                        <span className="text-sm font-medium text-gray-400">—</span>
                      </div>
                      <div className="w-full h-2 bg-gray-200 rounded"></div>
                    </div>
                  </div>
                ) : data ? (
                  <div>
                    {/* Credits Tile */}
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm text-gray-600">Credits</span>
                        <span className="text-sm font-medium text-gray-900">
                          {formatNumber(data.credits_used)} / {formatNumber(data.credit_limit)}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2 mb-1">
                        <div
                          className={`h-2 rounded-full transition-all duration-300 ${
                            data.status === 'over'
                              ? 'bg-red-500'
                              : data.status === 'near'
                                ? 'bg-yellow-500'
                                : 'bg-green-500'
                          }`}
                          style={{ width: `${pctCredits}%` }}
                        />
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-gray-500">
                          {formatNumber(remainingCredits)} remaining
                        </span>
                        <span className="text-xs text-gray-500" title={`Cycle started: ${new Date(data.cycle_started_at).toLocaleDateString()}`}>
                          resets {new Date(new Date(data.cycle_started_at).getTime() + 30 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm text-gray-600">Credits</span>
                        <span className="text-sm font-medium text-gray-400">—</span>
                      </div>
                      <div className="w-full h-2 bg-gray-200 rounded"></div>
                    </div>
                  </div>
                )}
              </div>

              {/* Navigation Links */}
              <div className="py-2">
                <button
                  onClick={() => handleNavigation('/dashboard')}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <Layout size={16} />
                  Dashboard
                </button>
                
                {plan === 'bulk_api' && (
                  <button
                    onClick={() => handleNavigation('/dashboard/api-access')}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    <Key size={16} />
                    API Access
                  </button>
                )}
                
                <button
                  onClick={() => handleNavigation('/dashboard/usage')}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <BarChart3 size={16} />
                  Usage & Billing
                </button>
                
                <button
                  onClick={() => handleNavigation('/dashboard/settings')}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <Settings size={16} />
                  Settings
                </button>
                
                <hr className="my-2 border-gray-200" />
                
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}