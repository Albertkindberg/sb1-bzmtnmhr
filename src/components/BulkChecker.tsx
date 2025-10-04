import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AlertCircle, Loader2, CheckCircle2, Upload, Lock, ArrowRight } from 'lucide-react';
import { MultiSelect } from './MultiSelect';
import { FileUpload } from './FileUpload';
import { ResultsTable } from './ResultsTable';
import { PostcodeColumnSelector } from './PostcodeColumnSelector';
import { Header } from './Header';
import { Footer } from './Footer';
import { PrivacyNotice } from './PrivacyNotice';
import { usePageTitle } from '../hooks/usePageTitle';
import { usePostcodeValidation } from '../hooks/usePostcodeValidation';
import { useAuth } from '../hooks/useAuth';
import { useUserPlan } from '../hooks/useUserPlan';
import { useOrgContext } from '../hooks/useOrgContext';
import { supabase } from '../lib/supabase';
import { extractPostcodesFromText } from '../utils/postcodes';
import { parseCSV, extractPostcodesFromCSV, generateResultsCSV, downloadCSV } from '../utils/csv';
import { PostcodeResult } from '../lib/supabase';

const FUNDING_AREAS = [
  'Cornwall',
  'CPCA',
  'EMCCA',
  'England Non-devolved',
  'GMCA',
  'LCRCA',
  'London',
  'NEMCA',
  'Scotland',
  'SYMCA',
  'TVCA',
  'Wales',
  'WECA',
  'WMCA',
  'WYCA',
  'YNYCA'
];
const MAX_API_CALLS = 5;
const MAX_POSTCODES_PER_CALL = 50;
const RATE_LIMIT_KEY = 'free_postcode_checker_usage';
const RATE_LIMIT_RESET_KEY = 'free_postcode_checker_reset';

interface UsageData {
  apiCallsUsed: number;
  resetTime: number;
}

function getRateLimitData(): UsageData {
  try {
    const stored = localStorage.getItem(RATE_LIMIT_KEY);
    const resetTime = localStorage.getItem(RATE_LIMIT_RESET_KEY);
    
    if (!stored || !resetTime) {
      return { apiCallsUsed: 0, resetTime: Date.now() + (24 * 60 * 60 * 1000) }; // 24 hours from now
    }
    
    const data = JSON.parse(stored);
    const reset = parseInt(resetTime);
    
    // Check if we need to reset (24 hours have passed)
    if (Date.now() > reset) {
      return { apiCallsUsed: 0, resetTime: Date.now() + (24 * 60 * 60 * 1000) };
    }
    
    return { apiCallsUsed: data.apiCallsUsed || 0, resetTime: reset };
  } catch {
    return { apiCallsUsed: 0, resetTime: Date.now() + (24 * 60 * 60 * 1000) };
  }
}

function updateRateLimitData(apiCallsUsed: number, resetTime: number) {
  try {
    localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify({ apiCallsUsed }));
    localStorage.setItem(RATE_LIMIT_RESET_KEY, resetTime.toString());
  } catch {
    // Silently fail if localStorage is not available
  }
}

function getTimeUntilReset(resetTime: number): string {
  const now = Date.now();
  const diff = resetTime - now;
  
  if (diff <= 0) return '0 minutes';
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (hours > 0) {
    return `${hours} hour${hours !== 1 ? 's' : ''} ${minutes} minute${minutes !== 1 ? 's' : ''}`;
  }
  return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
}

// Declare global type for duplicate guard
declare global {
  interface Window {
    __lastBulkLogAt?: number;
  }
}

export function BulkChecker() {
  usePageTitle('Bulk Checker – Postcode Eligibility Checker');
  
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { validatePostcodes, progress } = usePostcodeValidation();
  const { plan, loading: planLoading } = useUserPlan(user);
  const { orgId } = useOrgContext(user);
  
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [textInput, setTextInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [selectedPostcodeColumn, setSelectedPostcodeColumn] = useState<string>('');
  const [csvData, setCsvData] = useState<any[]>([]);
  const [results, setResults] = useState<PostcodeResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [originalHeaders, setOriginalHeaders] = useState<string[]>([]);
  const [showPrivacyNotice, setShowPrivacyNotice] = useState(false);
  const [usageData, setUsageData] = useState<UsageData>(getRateLimitData());

  // Update usage data on component mount and periodically for free users
  useEffect(() => {
    if (plan === 'free') {
      const updateUsage = () => {
        const currentUsage = getRateLimitData();
        setUsageData(currentUsage);
      };

      updateUsage();
      const interval = setInterval(updateUsage, 60000); // Update every minute

      return () => clearInterval(interval);
    }
  }, [plan]);

  // Helper function for usage logging
  async function logUsage(orgId: string, userId: string, metric: 'api_call' | 'postcode_lookup', qty: number) {
    try {
      const { error } = await supabase.rpc('log_usage_event', {
        p_org_id: orgId,
        p_metric: metric,
        p_qty: qty,
        p_source: 'bulk_ui',
        p_user_id: userId,
      });
      if (error) throw error;
    } catch (err) {
      console.error('Failed to log usage', metric, qty, err);
    }
  }

  const callBulkCheckAPI = async (postcodes: string[], csvData?: any[]) => {
    // Input validation
    if (!Array.isArray(postcodes) || postcodes.length === 0) {
      throw new Error('Invalid postcodes array provided');
    }
    
    if (postcodes.length > 30000) {
      throw new Error('Too many postcodes. Maximum 30,000 allowed.');
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.access_token) {
      throw new Error('No valid session found. Please sign in again.');
    }

    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/bulk-check`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ 
        postcodes: postcodes.slice(0, 30000) // Ensure we don't exceed limit
      })
    });

    if (response.status === 403) {
      const errorData = await response.json();
      throw new Error(`UPGRADE_REQUIRED: ${errorData.error}`);
    }

    if (response.status === 401) {
      throw new Error('AUTHENTICATION_REQUIRED: Please sign in to access bulk checking.');
    }

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Bulk check request failed');
    }

    return await response.json();
  };

  const handleFileSelect = async (file: File) => {
    setSelectedFile(file);
    setResults([]);
    setError(null);
    
    try {
      const parsed = await parseCSV(file);
      setCsvHeaders(parsed.headers);
      setCsvData(parsed.data);
      setOriginalHeaders(parsed.headers);
      
      // Set default postcode column
      const defaultColumn = parsed.postcodeColumn || (parsed.headers.length > 0 ? parsed.headers[0] : '');
      setSelectedPostcodeColumn(defaultColumn);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse CSV file');
      clearFile();
    }
  };

  const handleValidation = async () => {
    setError(null);
    setResults([]);
    
    try {
      // Check if user has access to bulk checking
      if (selectedAreas.length === 0) {
        throw new Error('Please select at least one funding area');
      }

      let postcodes: string[] = [];
      let originalData: any[] = [];

      // Check if we have text input
      const hasTextInput = textInput.trim().length > 0;
      // Check if we have CSV input
      const hasCsvInput = selectedFile && selectedPostcodeColumn && csvData.length > 0;

      if (!hasTextInput && !hasCsvInput) {
        throw new Error('Please enter postcodes in the text area or upload a CSV file');
      }

      if (hasTextInput && hasCsvInput) {
        throw new Error('Please use either text input OR CSV upload, not both at the same time');
      }

      // For free users, apply demo limits
      if (plan === 'free') {
        // Check rate limits
        const currentUsage = getRateLimitData();
        if (currentUsage.apiCallsUsed >= MAX_API_CALLS) {
          const timeLeft = getTimeUntilReset(currentUsage.resetTime);
          throw new Error(`You've reached your daily limit of ${MAX_API_CALLS} checks. Your limit will reset in ${timeLeft}. Upgrade for unlimited access!`);
        }
      }

      if (hasTextInput) {
        postcodes = extractPostcodesFromText(textInput);
        if (postcodes.length === 0) {
          throw new Error('No valid postcodes found in the text input');
        }
      } else if (hasCsvInput) {
        postcodes = extractPostcodesFromCSV(csvData, selectedPostcodeColumn);
        originalData = csvData;
        if (postcodes.length === 0) {
          throw new Error('No valid postcodes found in the CSV file');
        }
      }

      // Apply postcode limits based on plan
      const maxPostcodes = plan === 'free' ? MAX_POSTCODES_PER_CALL : 30000;
      if (postcodes.length > maxPostcodes) {
        if (plan === 'free') {
          throw new Error(`Maximum ${MAX_POSTCODES_PER_CALL} postcodes allowed per check. For larger batches, please upgrade to our premium service.`);
        } else {
          throw new Error('Maximum 30,000 postcodes allowed per validation');
        }
      }

      try {
        // For paid plans, call the bulk-check API
        if (plan !== 'free') {
          const apiResult = await callBulkCheckAPI(postcodes, originalData);
          console.log('Bulk check API result:', apiResult);
        }
        
        // Use validation logic for all plans
        const validationResults = await validatePostcodes(postcodes, selectedAreas, originalData);
        setResults(validationResults);

        // Log usage after successful validation
        const postcodesCount = postcodes.length;
        if (orgId && postcodesCount > 0) {
          // Get current user ID for usage logging
          const { data: userData } = await supabase.auth.getUser();
          const userId = userData?.user?.id;
          
          // Duplicate-guard: prevent double-logging if a user re-clicks quickly
          if (userId && (!window.__lastBulkLogAt || Date.now() - window.__lastBulkLogAt > 2000)) {
            window.__lastBulkLogAt = Date.now();
            // Fire-and-forget is fine; or await sequentially
            void logUsage(orgId, userId, 'api_call', 1);
            void logUsage(orgId, userId, 'postcode_lookup', postcodesCount);
          }
        } else {
          console.warn('Skipped usage logging (missing orgId or postcodesCount <= 0)', { orgId, postcodesCount });
        }

        // Update usage for free users after successful validation
        if (plan === 'free') {
          const newUsage = {
            apiCallsUsed: usageData.apiCallsUsed + 1,
            resetTime: usageData.resetTime
          };
          updateRateLimitData(newUsage.apiCallsUsed, newUsage.resetTime);
          setUsageData(newUsage);
        }

      } catch (apiError: any) {
        if (apiError.message.startsWith('UPGRADE_REQUIRED:')) {
          throw new Error(apiError.message.replace('UPGRADE_REQUIRED: ', ''));
        } else if (apiError.message.startsWith('AUTHENTICATION_REQUIRED:')) {
          throw new Error(apiError.message.replace('AUTHENTICATION_REQUIRED: ', ''));
        } else {
          // Fallback to old validation for now
          console.warn('API call failed, using fallback:', apiError);
          const validationResults = await validatePostcodes(postcodes, selectedAreas, originalData);
          setResults(validationResults);
        }
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';
      setError(errorMessage);
    }
  };

  const handleDownloadResults = () => {
    if (results.length === 0) return;
    
    const csvContent = generateResultsCSV(results, originalHeaders);
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
    downloadCSV(csvContent, `postcode-validation-${timestamp}.csv`);
  };

  const clearFile = () => {
    setSelectedFile(null);
    setCsvHeaders([]);
    setSelectedPostcodeColumn('');
    setCsvData([]);
    setResults([]);
    setError(null);
  };

  const clearResults = () => {
    setResults([]);
    setError(null);
  };

  const handlePrivacyClick = () => {
    setShowPrivacyNotice(true);
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  const postcodeCount = extractPostcodesFromText(textInput).length;
  const remainingCalls = plan === 'free' ? MAX_API_CALLS - usageData.apiCallsUsed : Infinity;
  const timeUntilReset = plan === 'free' ? getTimeUntilReset(usageData.resetTime) : '';

  // Show loading while plan is being fetched
  if (planLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-[#00703c]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header user={user} onLogout={handleLogout} />
      
      <div className="max-w-6xl mx-auto px-4 pb-8 flex-1">
        {/* Usage Stats for Free Users */}
        {plan === 'free' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-gray-900">Daily Usage (Free Plan)</h3>
                <p className="text-xs text-gray-600">Resets in {timeUntilReset}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-semibold text-gray-900">
                  {usageData.apiCallsUsed} / {MAX_API_CALLS}
                </p>
                <p className="text-xs text-gray-600">API calls used</p>
              </div>
            </div>
            <div className="mt-2">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${
                    usageData.apiCallsUsed >= MAX_API_CALLS 
                      ? 'bg-red-500' 
                      : usageData.apiCallsUsed >= MAX_API_CALLS * 0.8 
                        ? 'bg-yellow-500' 
                        : 'bg-green-500'
                  }`}
                  style={{ width: `${Math.min((usageData.apiCallsUsed / MAX_API_CALLS) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Funding Areas Selection */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Funding Areas *
          </label>
          <MultiSelect
            options={FUNDING_AREAS}
            value={selectedAreas}
            onChange={setSelectedAreas}
            placeholder="Select funding areas to check against"
            disabled={progress.isValidating}
          />
        </div>

        {/* Side-by-side Input Methods */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Paste Postcodes */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Paste Postcodes</h3>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Postcode List
            </label>
            <p className="text-sm text-gray-500 mb-3">
              Enter postcodes, one per line:
            </p>
            <textarea
              value={textInput}
              onChange={(e) => {
                setTextInput(e.target.value);
                clearResults();
              }}
              disabled={progress.isValidating}
              placeholder="BN1 1AE&#10;SE2 0PP&#10;N1 6AA&#10;..."
              rows={8}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00703c] focus:border-[#00703c] disabled:bg-gray-50 disabled:cursor-not-allowed font-mono text-sm"
            />
            <div className="flex justify-between items-center mt-2">
              <p className="text-sm text-gray-500">
                Each postcode should be on a separate line
              </p>
              <div className="text-right">
                {postcodeCount > 0 && (
                  <p className={`text-sm ${postcodeCount > (plan === 'free' ? MAX_POSTCODES_PER_CALL : 30000) ? 'text-red-600 font-medium' : 'text-green-600'}`}>
                    {postcodeCount.toLocaleString()} postcodes detected
                  </p>
                )}
                <p className="text-xs text-gray-400">
                  Maximum: {plan === 'free' ? `${MAX_POSTCODES_PER_CALL} postcodes` : '30,000 postcodes'}
                </p>
              </div>
            </div>
          </div>

          {/* Upload CSV */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Upload size={20} className="text-gray-600" />
              <h3 className="text-lg font-semibold text-gray-900">Upload Multi-Column CSV</h3>
            </div>
            <p className="text-sm text-gray-600 mb-4">Upload a CSV file with postcodes in any column</p>
            
            <FileUpload
              onFileSelect={handleFileSelect}
              disabled={progress.isValidating}
              selectedFile={selectedFile}
              onClearFile={clearFile}
            />
            
            {/* Postcode Column Selector */}
            {csvHeaders.length > 0 && (
              <PostcodeColumnSelector
                headers={csvHeaders}
                selectedColumn={selectedPostcodeColumn}
                onColumnChange={setSelectedPostcodeColumn}
                disabled={progress.isValidating}
              />
            )}
            
            <p className="text-sm text-gray-500 mt-3">
              Supports multi-column CSVs with any postcode column{plan === 'free' ? ` (max ${MAX_POSTCODES_PER_CALL} rows)` : ''}
            </p>
          </div>
        </div>

        {/* Validation Button */}
        <div className="flex justify-center mb-8">
          <button
            onClick={handleValidation}
            disabled={progress.isValidating || selectedAreas.length === 0 || (plan === 'free' && usageData.apiCallsUsed >= MAX_API_CALLS)}
            className="inline-flex items-center gap-2 px-8 py-3 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors focus:outline-none focus:ring-2 focus:ring-[#00703c] focus:ring-offset-2 text-lg font-medium"
          >
            {progress.isValidating ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                Validating Postcodes...
              </>
            ) : plan === 'free' && usageData.apiCallsUsed >= MAX_API_CALLS ? (
              <>
                Daily Limit Reached
              </>
            ) : (
              <>
                <CheckCircle2 size={20} />
                Check Postcodes{plan === 'free' ? ` (${remainingCalls} remaining)` : ''}
              </>
            )}
          </button>
        </div>

        {/* Progress Bar */}
        {progress.isValidating && (
          <div className="space-y-2 mb-8">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Processing postcodes...</span>
              <span>{progress.current.toLocaleString()} / {progress.total.toLocaleString()}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-[#00703c] h-2 rounded-full transition-all duration-300"
                style={{ width: `${(progress.current / progress.total) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-8">
            {error.includes('paid plan') || error.includes('upgrade') || error.includes('premium service') ? (
              <div className="flex items-start gap-3 p-6 bg-green-50 border border-green-200 rounded-lg">
                <Lock size={20} className="text-[#00703c] mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h4 className="font-medium text-green-800 mb-2">Upgrade Required</h4>
                  <p className="text-green-700 mb-4">{error}</p>
                  <Link
                    to="/pricing"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] transition-colors text-sm font-medium"
                  >
                    Upgrade Now
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                <AlertCircle size={20} className="text-red-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-medium text-red-800">Validation Error</h4>
                  <p className="text-red-700 mt-1">{error}</p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Plan-based feature notes */}
        {plan === 'free' && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertCircle size={20} className="text-[#00703c] mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-green-800 text-sm">
                  <strong>Free Plan:</strong> You can check up to {MAX_POSTCODES_PER_CALL} postcodes per request, with {MAX_API_CALLS} requests per day.
                  <Link to="/pricing" className="underline hover:no-underline ml-1">
                    Upgrade for unlimited access
                  </Link> and check up to 30,000 postcodes at once.
                </p>
              </div>
            </div>
          </div>
        )}
        
        {plan === 'bulk' && (
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertCircle size={20} className="text-yellow-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-yellow-800 text-sm">
                  <strong>Note:</strong> You're on the Bulk plan. 
                  <Link to="/pricing" className="underline hover:no-underline ml-1">
                    Upgrade to Bulk API
                  </Link> to access API key management and programmatic access.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Upgrade Prompt for Free Users */}
        {plan === 'free' && usageData.apiCallsUsed >= MAX_API_CALLS * 0.8 && (
          <div className="bg-gradient-to-r from-[#00703c] to-[#005a31] rounded-2xl shadow-xl p-8 text-center text-white mt-8">
            <h2 className="text-2xl font-bold mb-4">
              {usageData.apiCallsUsed >= MAX_API_CALLS 
                ? "You've reached your daily limit!" 
                : "Running low on daily checks?"}
            </h2>
            <p className="text-green-100 mb-6">
              {usageData.apiCallsUsed >= MAX_API_CALLS 
                ? `Your limit will reset in ${timeUntilReset}. Upgrade for unlimited access and check up to 30,000 postcodes at once!`
                : "Upgrade for unlimited access and check up to 30,000 postcodes at once!"}
            </p>
            <div className="flex gap-4 justify-center">
              <Link
                to="/pricing"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white text-[#00703c] rounded-lg hover:bg-gray-100 transition-colors focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#00703c] font-medium"
              >
                Upgrade Now
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        )}

        {/* Results Table */}
        {results.length > 0 && (
          <ResultsTable
            results={results}
            onDownload={handleDownloadResults}
            originalHeaders={originalHeaders}
          />
        )}
      </div>
      
      <Footer onPrivacyClick={handlePrivacyClick} />
      
      {showPrivacyNotice && (
        <PrivacyNotice onClose={() => setShowPrivacyNotice(false)} />
      )}
    </div>
  );
}