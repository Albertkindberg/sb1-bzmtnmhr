import React from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Outlet, useLocation } from 'react-router-dom';
import { DashboardSidebar } from './DashboardSidebar';
import { DashboardHeader } from './DashboardHeader';
import { useAuth } from '../hooks/useAuth';
import { useUserPlan } from '../hooks/useUserPlan';
import { supabaseClient } from '../lib/supabaseClient';
import { usePageTitle } from '../hooks/usePageTitle';
import { Loader2 } from 'lucide-react';

export function Dashboard() {
  usePageTitle('Dashboard – Postcode Eligibility Checker');

  const navigate = useNavigate();
  const { user } = useAuth();
  const { plan, loading: planLoading } = useUserPlan(user);
  const location = useLocation();
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      const { data: { user: sessionUser }, error } = await supabaseClient.auth.getUser();

      if (error || !sessionUser) {
        navigate('/sign-in', { replace: true });
      } else {
        setIsInitializing(false);
      }
    };

    checkSession();
  }, [navigate]);

  // Show loading while checking session and fetching plan
  if (!user || isInitializing || planLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-[#00703c]" />
      </div>
    );
  }

  // Get page title based on current route
  const getPageTitle = () => {
    const path = location.pathname;
    if (path.includes('/api-access')) return 'API Access';
    if (path.includes('/widgets')) return 'Widget Builder';
    if (path.includes('/usage')) return 'Usage & Billing';
    if (path.includes('/settings')) return 'Settings';
    return 'Dashboard';
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <DashboardSidebar />
      
      <div className="flex-1 flex flex-col">
        <DashboardHeader user={user} pageTitle={getPageTitle()} />
        
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}