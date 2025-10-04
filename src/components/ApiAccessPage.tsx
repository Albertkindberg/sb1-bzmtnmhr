import React, { useState, useEffect, useCallback } from 'react';
import { Key, Plus, Copy, Check, Trash2, AlertCircle, Loader2, Eye, EyeOff, CreditCard as Edit, X } from 'lucide-react';
import { supabaseClient } from '../lib/supabaseClient';
import { useAuth } from '../hooks/useAuth';
import { useUserPlan } from '../hooks/useUserPlan';
import { useOrgContext } from '../hooks/useOrgContext';
import { useApiKeyUsage } from '../hooks/useApiKeyUsage';
import { useUsageRefresh } from '../hooks/useUsageRefresh';
import { Link } from 'react-router-dom';

interface ApiKeyData {
  id: string;
  label: string | null;
  api_key: string;
  owner_user: string;
  created_at: string;
  last_used_at: string | null;
}

export function ApiAccessPage() {
  const { user } = useAuth();
  const { plan, loading: planLoading } = useUserPlan(user);
  const { orgId } = useOrgContext(user);
  const refreshToken = useUsageRefresh();
  const { data: apiKeyUsageData, isLoading: usageLoading, error: usageError, refetch: refetchUsage } = useApiKeyUsage(orgId, refreshToken);
  const [apiKeys, setApiKeys] = useState<ApiKeyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newKeyLabel, setNewKeyLabel] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());
  const [editingKeyId, setEditingKeyId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState('');
  const [updatingLabel, setUpdatingLabel] = useState(false);

  // Refresh usage data when refreshToken changes
  React.useEffect(() => {
    if (refreshToken) {
      refetchUsage();
    }
  }, [refreshToken, refetchUsage]);
  // Helper function to get or create org_id
  const getOrCreateOrgId = async (): Promise<string> => {
    // try read
    const { data: rows, error } = await supabaseClient
      .from('my_org_overview')
      .select('org_id')
      .limit(1);
    if (error) throw new Error(`Failed to read org: ${error.message}`);
    if (rows && rows[0]?.org_id) return rows[0].org_id;

    // provision default org + key (RPC is SECURITY DEFINER)
    const { data: created, error: provErr } = await supabaseClient
      .rpc('create_organization_with_default_key', { p_org_name: null });
    if (provErr) throw new Error(`Provisioning failed: ${provErr.message}`);

    // re‑read
    const { data: rows2, error: readErr } = await supabaseClient
      .from('my_org_overview')
      .select('org_id')
      .limit(1);
    if (readErr) throw new Error(`Failed to read org after provisioning: ${readErr.message}`);
    const orgId = rows2?.[0]?.org_id;
    if (!orgId) throw new Error('Organization still not found after provisioning.');
    return orgId;
  };

  const fetchApiKeys = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Check if user session is valid
      const { data: { user: sessionUser }, error: sessionError } = await supabaseClient.auth.getUser();
      
      if (sessionError || !sessionUser) {
        setError('Session expired. Please sign in again.');
        setApiKeys([]);
        return;
      }

      const { data, error: queryError } = await supabaseClient
        .from('api_keys')
        .select('id, label, api_key, owner_user, created_at, last_used_at')
        .order('created_at', { ascending: false });

      if (queryError) {
        console.error('Query error:', queryError);
        setError(queryError.message);
        setApiKeys([]);
        return;
      }

      console.log('Fetched API keys:', data);
      setApiKeys(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch API keys:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch API keys');
      setApiKeys([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchApiKeys();
    }
  }, [user, fetchApiKeys]);

  // Show upgrade prompt for non-bulk_api users
  if (!planLoading && plan !== 'bulk_api') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">API Access</h2>
          <p className="text-gray-600 mt-1">
            API key management for programmatic access
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <div className="max-w-md mx-auto">
            <div className="p-4 bg-green-100 rounded-full w-20 h-20 mx-auto mb-6 flex items-center justify-center">
              <Key size={40} className="text-[#00703c]" />
            </div>
            
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              Upgrade to Bulk API Plan
            </h3>
            
            <p className="text-gray-600 mb-6">
              API key management is available on the Bulk API plan. 
              Upgrade to create and manage API keys for programmatic access to our postcode validation service.
            </p>
            
            <div className="space-y-4">
              <Link
                to="/pricing"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] transition-colors focus:outline-none focus:ring-2 focus:ring-[#00703c] focus:ring-offset-2 font-medium"
              >
                View Pricing & Upgrade
              </Link>
              
              <div>
                <p className="text-sm text-gray-500">
                  Current plan: <span className="font-medium capitalize">{plan}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Input validation
    const trimmedLabel = newKeyLabel.trim();
    if (!trimmedLabel) {
      setError('API key label is required');
      return;
    }
    
    if (trimmedLabel.length < 3 || trimmedLabel.length > 50) {
      setError('API key label must be between 3 and 50 characters');
      return;
    }
    
    // Check for potentially malicious content
    if (/<script|javascript:|data:/i.test(trimmedLabel)) {
      setError('Invalid characters in API key label');
      return;
    }

    try {
      setCreating(true);
      setError(null);

      // Check session first
      const { data: { user: sessionUser }, error: sessionError } = await supabaseClient.auth.getUser();
      
      if (sessionError || !sessionUser) {
        throw new Error('Session expired. Please sign in again.');
      }

      // Get or create org_id
      const orgId = await getOrCreateOrgId();

      console.log('Creating key for org:', orgId, 'with label:', newKeyLabel.trim());

      // Safety check: assert plan='bulk_api' before issuing key
      if (plan !== 'bulk_api') {
        throw new Error('API key creation requires Bulk API plan');
      }

      // Create the API key
      const { data, error: issueErr } = await supabaseClient
        .rpc('issue_api_key', { 
          p_org_id: orgId, 
          p_label: newKeyLabel.trim() 
        });

      if (issueErr) {
        console.error('Issue key error:', issueErr);
        throw new Error(issueErr.message);
      }

      console.log('Key created successfully:', data);

      // Refresh the keys list
      await fetchApiKeys();
      
      // Reset form
      setNewKeyLabel('');
      setShowCreateForm(false);

    } catch (err) {
      console.error('Create key error:', err);
      setError(err instanceof Error ? err.message : 'Failed to create API key');
    } finally {
      setCreating(false);
    }
  };

  const handleEditLabel = (keyId: string, currentLabel: string | null) => {
    setEditingKeyId(keyId);
    setEditingLabel(currentLabel || '');
  };

  const handleSaveLabel = async (keyId: string) => {
    if (updatingLabel) return;

    try {
      setUpdatingLabel(true);
      setError(null);

      const { data: { user: sessionUser }, error: sessionError } = await supabaseClient.auth.getUser();
      
      if (sessionError || !sessionUser) {
        throw new Error('Session expired. Please sign in again.');
      }

      const { error: updateError } = await supabaseClient
        .from('api_keys')
        .update({ label: editingLabel.trim() || null })
        .eq('id', keyId);

      if (updateError) {
        throw new Error(updateError.message);
      }

      // Refresh the keys list
      await fetchApiKeys();
      
      // Reset editing state
      setEditingKeyId(null);
      setEditingLabel('');

    } catch (err) {
      console.error('Update label error:', err);
      setError(err instanceof Error ? err.message : 'Failed to update API key label');
    } finally {
      setUpdatingLabel(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingKeyId(null);
    setEditingLabel('');
  };

  const handleRevokeKey = async (keyId: string) => {
    if (!confirm('Are you sure you want to revoke this API key? This action cannot be undone.')) {
      return;
    }

    try {
      setError(null);

      // Check session first
      const { data: { user: sessionUser }, error: sessionError } = await supabaseClient.auth.getUser();
      
      if (sessionError || !sessionUser) {
        throw new Error('Session expired. Please sign in again.');
      }

      console.log('Revoking key:', keyId);

      const { error: rpcError } = await supabaseClient.rpc(
        'revoke_api_key',
        { p_key_id: keyId }
      );

      if (rpcError) {
        console.error('Revoke key error:', rpcError);
        throw new Error(rpcError.message);
      }

      console.log('Key revoked successfully');

      // Refresh the keys list
      await fetchApiKeys();

    } catch (err) {
      console.error('Revoke key error:', err);
      setError(err instanceof Error ? err.message : 'Failed to revoke API key');
    }
  };

  const handleCopyKey = async (apiKey: string) => {
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopiedKey(apiKey);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch (err) {
      console.error('Failed to copy API key:', err);
    }
  };

  const toggleKeyVisibility = (apiKey: string) => {
    setVisibleKeys(prev => {
      const newSet = new Set(prev);
      if (newSet.has(apiKey)) {
        newSet.delete(apiKey);
      } else {
        newSet.add(apiKey);
      }
      return newSet;
    });
  };

  const maskApiKey = (apiKey: string) => {
    if (apiKey.length <= 8) return apiKey;
    return `${apiKey.substring(0, 4)}${'*'.repeat(apiKey.length - 8)}${apiKey.substring(apiKey.length - 4)}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 size={32} className="animate-spin text-[#00703c]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">API Keys</h2>
          <p className="text-gray-600 mt-1">
            Manage your API keys for accessing the postcode validation service
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] transition-colors"
        >
          <Plus size={16} />
          Create New Key
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle size={20} className="text-red-600 mt-0.5 flex-shrink-0" />
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Create Key Form */}
      {showCreateForm && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New API Key</h3>
          <form onSubmit={handleCreateKey} className="space-y-4">
            <div>
              <label htmlFor="keyLabel" className="block text-sm font-medium text-gray-700 mb-2">
                Key Label
              </label>
              <input
                id="keyLabel"
                type="text"
                value={newKeyLabel}
                onChange={(e) => setNewKeyLabel(e.target.value)}
                placeholder="e.g., Production API, Development Key"
                required
                disabled={creating}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00703c] focus:border-[#00703c] disabled:bg-gray-50"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={creating || !newKeyLabel.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {creating ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Key size={16} />
                    Create Key
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setNewKeyLabel('');
                }}
                disabled={creating}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* API Keys Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {apiKeys.length === 0 ? (
          <div className="p-8 text-center">
            <Key size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No API Keys</h3>
            <p className="text-gray-600 mb-4">
              You don't have any API keys yet. Create one to get started with the postcode validation API.
            </p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] transition-colors"
            >
              <Plus size={16} />
              Create Your First Key
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Label
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    API Key
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Created
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Last Used
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {apiKeys.map((key) => {
                  const isVisible = visibleKeys.has(key.api_key);
                  
                  return (
                    <tr key={key.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {editingKeyId === key.id ? (
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={editingLabel}
                              onChange={(e) => setEditingLabel(e.target.value)}
                              className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-[#00703c]"
                              placeholder="Enter label"
                              disabled={updatingLabel}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleSaveLabel(key.id);
                                } else if (e.key === 'Escape') {
                                  handleCancelEdit();
                                }
                              }}
                            />
                            <button
                              onClick={() => handleSaveLabel(key.id)}
                              disabled={updatingLabel}
                              className="p-1 text-green-600 hover:text-green-800 disabled:opacity-50"
                              title="Save"
                            >
                              <Check size={14} />
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              disabled={updatingLabel}
                              className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-50"
                              title="Cancel"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-900">
                              {key.label || 'Unnamed Key'}
                            </span>
                            <button
                              onClick={() => handleEditLabel(key.id, key.label)}
                              className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors"
                              title="Edit label"
                            >
                              <Edit size={14} />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <code className="text-sm font-mono text-gray-600 bg-gray-100 px-2 py-1 rounded">
                            {isVisible ? key.api_key : maskApiKey(key.api_key)}
                          </code>
                          <button
                            onClick={() => toggleKeyVisibility(key.api_key)}
                            className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                            title={isVisible ? 'Hide key' : 'Show key'}
                          >
                            {isVisible ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                          <button
                            onClick={() => handleCopyKey(key.api_key)}
                            className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                            title="Copy to clipboard"
                          >
                            {copiedKey === key.api_key ? (
                              <Check size={14} className="text-green-600" />
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(key.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {(() => {
                          const usageData = apiKeyUsageData.find(usage => usage.api_key_id === key.id);
                          return usageData?.last_updated 
                            ? new Date(usageData.last_updated).toLocaleDateString()
                            : 'Never';
                        })()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap group">
                        <button
                          onClick={() => handleRevokeKey(key.id)}
                          className="inline-flex items-center gap-1 px-3 py-1 text-sm text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition-colors"
                        >
                          <Trash2 size={14} />
                          Revoke
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}