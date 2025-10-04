import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Show loading spinner while checking auth
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-[#00703c]" />
      </div>
    );
  }

  // Redirect to sign-in if not authenticated
  if (!user) {
    const redirectPath = location.pathname + location.search;
    return <Navigate to={`/sign-in?redirect=${encodeURIComponent(redirectPath)}`} replace />;
  }

  return <>{children}</>;
}