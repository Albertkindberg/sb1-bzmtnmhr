import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { FreemiumChecker } from './components/FreemiumChecker';
import { BulkChecker } from './components/BulkChecker';
import { LoginForm } from './components/LoginForm';
import { SignupForm } from './components/SignupForm';
import { PublicBulkChecker } from './components/PublicBulkChecker';
import { Dashboard } from './components/Dashboard';
import { DashboardOverview } from './components/DashboardOverview';
import { ApiAccessPage } from './components/ApiAccessPage';
import { UsagePage } from './components/UsagePage';
import { SettingsPage } from './components/SettingsPage';
import { WidgetManagementPage } from './components/WidgetManagementPage';
import { NotFound } from './components/NotFound';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PricingPage } from './components/PricingPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<FreemiumChecker />} />
        <Route path="/sign-in" element={<LoginForm />} />
        <Route path="/sign-up" element={<SignupForm />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route 
          path="/bulk-checker" 
          element={
            <ProtectedRoute>
              <BulkChecker />
            </ProtectedRoute>
          } 
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardOverview />} />
          <Route path="api-access" element={<ApiAccessPage />} />
          <Route path="widgets" element={<WidgetManagementPage />} />
          <Route path="usage" element={<UsagePage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;