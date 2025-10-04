import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Footer } from './Footer';
import { PrivacyNotice } from './PrivacyNotice';
import { usePageTitle } from '../hooks/usePageTitle';

export function LoginForm() {
  usePageTitle('Sign In – Postcode Eligibility Checker');
  
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPrivacyNotice, setShowPrivacyNotice] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setError('Invalid credentials. Please check your email and password.');
      } else {
        // Redirect to the original page or bulk checker
        const redirectPath = searchParams.get('redirect') || '/bulk-checker';
        navigate(redirectPath, { replace: true });
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-gray-200 p-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 transition-colors"
          >
            <ArrowLeft size={16} />
            Back
          </Link>
          
          <div className="text-center mb-8">
            <img src="/ASF Favicon (2).svg" alt="ASF Logo" className="w-16 h-16 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Internal Bulk Postcode Checker
            </h1>
            <p className="text-gray-600">
              Check multiple postcodes for eligibility - Staff use only
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00703c] focus:border-[#00703c] disabled:bg-gray-50 disabled:cursor-not-allowed"
                placeholder="Enter your email"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00703c] focus:border-[#00703c] disabled:bg-gray-50 disabled:cursor-not-allowed"
                placeholder="Enter your password"
              />
            </div>

            {error && (
              <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle size={20} className="text-red-600 mt-0.5 flex-shrink-0" />
                <p className="text-red-700 text-sm">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || !email || !password}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-[#00703c] focus:ring-offset-2"
            >
              {isLoading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  <LogIn size={20} />
                  Sign In
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600 mb-2">
              Need a premium account?
            </p>
            <button
              onClick={() => window.location.href = 'mailto:albert@asfpostcodechecker.co.uk?subject=Premium Account Request'}
              className="text-[#00703c] hover:text-[#005a31] hover:underline transition-colors text-sm font-medium bg-transparent border-none cursor-pointer"
            >
              Contact us for access
            </button>
          </div>
        </div>
      </div>
      
      <Footer onPrivacyClick={() => setShowPrivacyNotice(true)} />
      
      {showPrivacyNotice && (
        <PrivacyNotice onClose={() => setShowPrivacyNotice(false)} />
      )}
    </div>
  );
}