import React from 'react';
import { Link } from 'react-router-dom';
import { Key, BarChart3, ArrowRight, MapPin, Globe } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useUserPlan } from '../hooks/useUserPlan';

export function DashboardOverview() {
  const { user } = useAuth();
  const { plan } = useUserPlan(user);

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Welcome to your Dashboard
        </h2>
        <p className="text-gray-600">
          Manage your API keys, monitor usage, and access bulk postcode validation tools.
        </p>
      </div>

      {/* Quick Actions */}
      <div className={`grid grid-cols-1 md:grid-cols-2 ${plan === 'bulk_api' ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-6`}>
        <Link
          to="/dashboard/api-access"
          className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow group"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
              <Key size={24} className="text-[#00703c]" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">API Access</h3>
              <p className="text-sm text-gray-600">Manage your API keys</p>
            </div>
            <ArrowRight size={20} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
          </div>
        </Link>

        <Link
          to="/dashboard/usage"
          className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow group"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
              <BarChart3 size={24} className="text-green-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">Usage & Billing</h3>
              <p className="text-sm text-gray-600">View usage statistics</p>
            </div>
            <ArrowRight size={20} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
          </div>
        </Link>


        <Link
          to="/bulk-checker"
          className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow group"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
              <MapPin size={24} className="text-[#00703c]" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">Bulk Checker</h3>
              <p className="text-sm text-gray-600">Validate postcodes in bulk</p>
            </div>
            <ArrowRight size={20} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
          </div>
        </Link>
      </div>

      {/* Getting Started */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Getting Started</h3>
        <p className="text-gray-700 mb-4">
          Your account has been set up with a default API key. You can start using our postcode validation service right away.
        </p>
        <div className="flex gap-4">
          <Link
            to="/dashboard/api-access"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] transition-colors"
          >
            <Key size={16} />
            View API Keys
          </Link>
          <Link
            to="/bulk-checker"
            className="inline-flex items-center gap-2 px-4 py-2 bg-white text-[#00703c] border border-[#00703c] rounded-lg hover:bg-green-50 transition-colors"
          >
            <MapPin size={16} />
            Try Bulk Checker
          </Link>
        </div>
      </div>
    </div>
  );
}