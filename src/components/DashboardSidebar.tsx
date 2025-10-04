import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Key, 
  BarChart3, 
  Settings, 
  LogOut, 
  MapPin,
  Home,
  Globe
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useUserPlan } from '../hooks/useUserPlan';


export function DashboardSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { user } = useAuth();
  const { plan, loading: planLoading } = useUserPlan(user);

  const navigation = [
    { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
    { name: 'API Access', href: '/dashboard/api-access', icon: Key, requiresPlan: 'bulk_api' },
    { name: 'Widget Builder', href: '/dashboard/widgets', icon: Globe, requiresPlan: 'bulk_api' },
    { name: 'Usage & Billing', href: '/dashboard/usage', icon: BarChart3 },
    { name: 'Settings', href: '/dashboard/settings', icon: Settings },
  ];

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-gray-200">
        <Link to="/" className="flex items-center gap-3">
          <img src="/ASF Favicon (2).svg" alt="ASF Logo" className="w-8 h-8" />
          <div>
            <h1 className="text-lg font-bold text-gray-900">
              Postcode Checker
            </h1>
            <p className="text-xs text-gray-600">Dashboard</p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {navigation.map((item) => {
          const isActive = location.pathname === item.href;
          const isDisabled = item.requiresPlan && (planLoading || plan !== item.requiresPlan);
          
          return (
            <Link
              key={item.name}
              to={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-green-50 text-green-800 border border-green-200'
                  : isDisabled
                    ? 'text-gray-400 cursor-not-allowed'
                    : 'text-gray-700 hover:bg-gray-100'
              }`}
              onClick={isDisabled ? (e) => e.preventDefault() : undefined}
            >
              <item.icon size={18} />
              {item.name}
              {item.requiresPlan && planLoading && (
                <div className="ml-auto">
                  <div className="w-3 h-3 border border-gray-300 border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="p-4 border-t border-gray-200 space-y-2">
        <Link
          to="/bulk-checker"
          className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <Home size={18} />
          Back to Checker
        </Link>
        
        <button
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </div>
  );
}