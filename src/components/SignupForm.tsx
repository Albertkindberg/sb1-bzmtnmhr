import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, AlertCircle, Loader2, ArrowLeft, Copy, Check, Eye, EyeOff } from 'lucide-react';
import { supabaseClient, CreateOrgResponse } from '../lib/supabaseClient';
import { Footer } from './Footer';
import { PrivacyNotice } from './PrivacyNotice';
import { usePageTitle } from '../hooks/usePageTitle';

export function SignupForm() {
  usePageTitle('Sign Up – Postcode Eligibility Checker');
  
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showEmailConfirmation, setShowEmailConfirmation] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  // Listen for auth state changes to detect email confirmation
  React.useEffect(() => {
    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user && showEmailConfirmation) {
        // User has confirmed their email and is now signed in
        // Database trigger has already created all necessary records
        // Navigate to dashboard
        navigate('/dashboard', { replace: true });
      }
    });

    return () => subscription.unsubscribe();
  }, [showEmailConfirmation, navigate]);
  const [isLoading, setIsLoading] = useState(false);
  const [showPrivacyNotice, setShowPrivacyNotice] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [apiKeyData, setApiKeyData] = useState<CreateOrgResponse | null>(null);
  const [copied, setCopied] = useState(false);
  
  // Input validation
  const isValidEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };
  
  const isValidPassword = (password: string) => {
    return password.length >= 6;
  };
  

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    // Client-side validation
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }
    
    if (!isValidPassword(password)) {
      setError('Password must be at least 6 characters long');
      return;
    }
    
    setIsLoading(true);

    try {
      // Sign up the user
      const { data: authData, error: authError } = await supabaseClient.auth.signUp({
        email,
        password,
      });

      if (authError) {
        if (authError.message.includes('already registered')) {
          setError('This email is already registered. Please sign in instead or use a different email address.');
          return;
        }
        throw new Error(authError.message);
      }
      // Show email confirmation screen
      setUserEmail(email);
      setShowEmailConfirmation(true);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  if (showEmailConfirmation) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <div className="text-center mb-8">
              <div className="p-3 bg-[#00703c] rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <UserPlus size={32} className="text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Check Your Email
              </h1>
              <p className="text-gray-600">
                We've sent a confirmation link to your email address
              </p>
            </div>

            <div className="space-y-6">
              <div>
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-green-900 text-sm">
                    <strong>Email sent to:</strong> {userEmail}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-gray-600 text-sm text-center">
                  Click the confirmation link in your email to complete your account setup. 
                  Once confirmed, you'll be automatically redirected to your dashboard.
                </p>
              </div>

              <div className="text-center">
                <p className="text-xs text-gray-500 mb-4">
                  Didn't receive the email? Check your spam folder or try signing up again.
                </p>
                <button
                  onClick={() => {
                    setShowEmailConfirmation(false);
                    setUserEmail('');
                    setEmail('');
                    setPassword('');
                    setOrganizationName('');
                  }}
                  className="text-[#00703c] hover:text-[#005a31] hover:underline transition-colors text-sm"
                >
                  Back to Sign Up
                </button>
              </div>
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
              Create Your Account
            </h1>
            <p className="text-gray-600">
              Get started with bulk postcode checking
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address *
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
                Password *
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00703c] focus:border-[#00703c] disabled:bg-gray-50 disabled:cursor-not-allowed"
                  placeholder="Enter your password"
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Minimum 6 characters</p>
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
                  Creating Account...
                </>
              ) : (
                <>
                  <UserPlus size={20} />
                  Create Account
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600 mb-2">
              Already have an account?
            </p>
            <Link
              to="/sign-in"
              className="text-[#00703c] hover:text-[#005a31] hover:underline transition-colors text-sm font-medium"
            >
              Sign in here
            </Link>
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