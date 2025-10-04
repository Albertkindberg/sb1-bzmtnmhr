import React from 'react';
import { User as SupabaseUser } from '@supabase/supabase-js';
import { User } from 'lucide-react';

interface DashboardHeaderProps {
  user: SupabaseUser | null;
  pageTitle: string;
}

export function DashboardHeader({ user, pageTitle }: DashboardHeaderProps) {
  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{pageTitle}</h1>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <User size={16} />
            <span>{user?.email || 'Guest'}</span>
          </div>
        </div>
      </div>
    </header>
  );
}