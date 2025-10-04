import React, { useState, useEffect, useCallback } from 'react';
import { Globe, Plus, Copy, Check, Trash2, AlertCircle, Loader2, ExternalLink, CreditCard as Edit, X, Code } from 'lucide-react';
import { supabaseClient } from '../lib/supabaseClient';
import { useAuth } from '../hooks/useAuth';
import { useUserPlan } from '../hooks/useUserPlan';
import { Link } from 'react-router-dom';

interface WidgetConfig {
  id: string;
  client_id: string;
  allowed_area_slugs: string[];
  title: string;
  primary_color: string;
  success_text: string;
  failure_text: string;
  is_active: boolean;
  created_at: string;
}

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

export function WidgetManagementPage() {
  const { user } = useAuth();
  const { plan, loading: planLoading } = useUserPlan(user);
  const [widgets, setWidgets] = useState<WidgetConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [editingWidget, setEditingWidget] = useState<WidgetConfig | null>(null);
  const [updating, setUpdating] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: 'Eligibility Checker',
    primaryColor: '#00703c',
    successText: 'Congratulations! Your postcode is eligible.',
    failureText: 'Sorry, this postcode is not eligible.',
    allowedAreas: [] as string[]
  });

  // Edit form state
  const [editFormData, setEditFormData] = useState({
    title: '',
    primaryColor: '#00703c',
    successText: '',
    failureText: '',
    allowedAreas: [] as string[]
  });

  const fetchWidgets = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { data: { user: sessionUser }, error: sessionError } = await supabaseClient.auth.getUser();
      
      if (sessionError || !sessionUser) {
        setError('Session expired. Please sign in again.');
        setWidgets([]);
        return;
      }

      const { data, error: queryError } = await supabaseClient
        .from('client_embed_configs')
        .select('*')
        .order('created_at', { ascending: false });

      if (queryError) {
        console.error('Query error:', queryError);
        setError(queryError.message);
        setWidgets([]);
        return;
      }

      setWidgets(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch widgets:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch widgets');
      setWidgets([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user && plan === 'bulk_api') {
      fetchWidgets();
    }
  }, [user, plan, fetchWidgets]);

  // Show upgrade prompt for non-bulk_api users
  if (!planLoading && plan !== 'bulk_api') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Widget Management</h2>
          <p className="text-gray-600 mt-1">
            Create and manage embeddable eligibility checker widgets
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
          <div className="max-w-md mx-auto">
            <div className="p-4 bg-blue-100 rounded-full w-20 h-20 mx-auto mb-6 flex items-center justify-center">
              <Globe size={40} className="text-blue-600" />
            </div>
            
            <h3 className="text-xl font-semibold text-gray-900 mb-4">
              Upgrade to Bulk API Plan
            </h3>
            
            <p className="text-gray-600 mb-6">
              Widget management is available on the Bulk API plan. 
              Upgrade to create and manage embeddable eligibility checker widgets for your websites.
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

  const handleCreateWidget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.allowedAreas.length === 0) return;

    try {
      setCreating(true);
      setError(null);

      const { data: { user: sessionUser }, error: sessionError } = await supabaseClient.auth.getUser();

      if (sessionError || !sessionUser) {
        throw new Error('Session expired. Please sign in again.');
      }

      const { data, error: insertError } = await supabaseClient
        .from('client_embed_configs')
        .insert({
          client_id: sessionUser.id,
          owner_user: sessionUser.id,
          allowed_area_slugs: formData.allowedAreas,
          title: formData.title.trim(),
          primary_color: formData.primaryColor,
          success_text: formData.successText.trim(),
          failure_text: formData.failureText.trim(),
          is_active: true
        })
        .select()
        .single();

      if (insertError) {
        console.error('Insert error:', insertError);
        throw new Error(insertError.message);
      }

      await fetchWidgets();

      // Reset form
      setFormData({
        title: 'Eligibility Checker',
        primaryColor: '#3182ce',
        successText: 'Congratulations! Your postcode is eligible.',
        failureText: 'Sorry, this postcode is not eligible.',
        allowedAreas: []
      });
      setShowCreateForm(false);

    } catch (err) {
      console.error('Create widget error:', err);
      setError(err instanceof Error ? err.message : 'Failed to create widget');
    } finally {
      setCreating(false);
    }
  };

  const handleEditWidget = (widget: WidgetConfig) => {
    setEditingWidget(widget);
    setEditFormData({
      title: widget.title,
      primaryColor: widget.primary_color,
      successText: widget.success_text,
      failureText: widget.failure_text,
      allowedAreas: widget.allowed_area_slugs
    });
  };

  const handleUpdateWidget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWidget || editFormData.allowedAreas.length === 0) return;

    try {
      setUpdating(true);
      setError(null);

      const { data: { user: sessionUser }, error: sessionError } = await supabaseClient.auth.getUser();
      
      if (sessionError || !sessionUser) {
        throw new Error('Session expired. Please sign in again.');
      }

      const { error: updateError } = await supabaseClient
        .from('client_embed_configs')
        .update({
          title: editFormData.title.trim(),
          primary_color: editFormData.primaryColor,
          success_text: editFormData.successText.trim(),
          failure_text: editFormData.failureText.trim(),
          allowed_area_slugs: editFormData.allowedAreas,
          owner_user: sessionUser.id
        })
        .eq('id', editingWidget.id);

      if (updateError) {
        throw new Error(updateError.message);
      }

      await fetchWidgets();
      setEditingWidget(null);

    } catch (err) {
      console.error('Update widget error:', err);
      setError(err instanceof Error ? err.message : 'Failed to update widget');
    } finally {
      setUpdating(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingWidget(null);
    setEditFormData({
      title: '',
      primaryColor: '#3182ce',
      successText: '',
      failureText: '',
      allowedAreas: []
    });
  };

  const handleDeleteWidget = async (widgetId: string) => {
    if (!confirm('Are you sure you want to delete this widget? This action cannot be undone.')) {
      return;
    }

    try {
      setError(null);

      const { error: deleteError } = await supabaseClient
        .from('client_embed_configs')
        .delete()
        .eq('id', widgetId);

      if (deleteError) {
        throw new Error(deleteError.message);
      }

      await fetchWidgets();
    } catch (err) {
      console.error('Delete widget error:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete widget');
    }
  };

  const handleCopyEmbedCode = async (clientId: string) => {
    const embedCode = `<iframe
  src="https://asfpostcodechecker.co.uk/widget?clientId=${clientId}"
  style="width:100%;max-width:480px;height:260px;border:0;"
  loading="lazy">
</iframe>`;

    try {
      await navigator.clipboard.writeText(embedCode);
      setCopiedCode(clientId);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch (err) {
      console.error('Failed to copy embed code:', err);
    }
  };

  const toggleAreaSelection = (area: string, isEdit = false) => {
    if (isEdit) {
      setEditFormData(prev => ({
        ...prev,
        allowedAreas: prev.allowedAreas.includes(area)
          ? prev.allowedAreas.filter(a => a !== area)
          : [...prev.allowedAreas, area]
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        allowedAreas: prev.allowedAreas.includes(area)
          ? prev.allowedAreas.filter(a => a !== area)
          : [...prev.allowedAreas, area]
      }));
    }
  };

  const WidgetPreview = ({ 
    title, 
    primaryColor, 
    successText, 
    failureText 
  }: { 
    title: string; 
    primaryColor: string; 
    successText: string; 
    failureText: string; 
  }) => (
    <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
      <h4 className="text-sm font-medium text-gray-700 mb-3">Preview</h4>
      <div 
        className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 max-w-sm mx-auto"
        style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}
      >
        <h1 className="text-lg font-semibold text-gray-900 mb-4 text-center">
          {title || 'Eligibility Checker'}
        </h1>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            UK Postcode
          </label>
          <input
            type="text"
            placeholder="e.g. SW1A 1AA"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            disabled
          />
        </div>
        <button
          style={{ backgroundColor: primaryColor }}
          className="w-full px-4 py-2 text-white rounded-lg text-sm font-medium mb-4"
          disabled
        >
          Check Eligibility
        </button>
        <div className="space-y-2">
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-green-800 mb-1">✓ Eligible</h3>
            <p className="text-xs text-green-700">{successText}</p>
          </div>
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
            <h3 className="text-sm font-semibold text-orange-800 mb-1">Not Eligible</h3>
            <p className="text-xs text-orange-700">{failureText}</p>
          </div>
        </div>
      </div>
    </div>
  );


  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 size={32} className="animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Widget Management</h2>
          <p className="text-gray-600 mt-1">
            Create and manage embeddable eligibility checker widgets
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] transition-colors"
        >
          <Plus size={16} />
          Create Widget
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle size={20} className="text-red-600 mt-0.5 flex-shrink-0" />
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Create Widget Form */}
      {showCreateForm && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Widget</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleCreateWidget} className="space-y-4">
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                  Widget Title
                </label>
                <input
                  id="title"
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  disabled={creating}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="primaryColor" className="block text-sm font-medium text-gray-700 mb-2">
                    Primary Color
                  </label>
                  <input
                    id="primaryColor"
                    type="color"
                    value={formData.primaryColor}
                    onChange={(e) => setFormData(prev => ({ ...prev, primaryColor: e.target.value }))}
                    disabled={creating}
                    className="w-full h-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="successText" className="block text-sm font-medium text-gray-700 mb-2">
                  Success Message
                </label>
                <input
                  id="successText"
                  type="text"
                  value={formData.successText}
                  onChange={(e) => setFormData(prev => ({ ...prev, successText: e.target.value }))}
                  disabled={creating}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50"
                />
              </div>

              <div>
                <label htmlFor="failureText" className="block text-sm font-medium text-gray-700 mb-2">
                  Failure Message
                </label>
                <input
                  id="failureText"
                  type="text"
                  value={formData.failureText}
                  onChange={(e) => setFormData(prev => ({ ...prev, failureText: e.target.value }))}
                  disabled={creating}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Allowed Funding Areas *
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto border border-gray-300 rounded-lg p-3">
                  {FUNDING_AREAS.map((area) => (
                    <label key={area} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={formData.allowedAreas.includes(area)}
                        onChange={() => toggleAreaSelection(area)}
                        disabled={creating}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>{area}</span>
                    </label>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Select which funding areas this widget should check against
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={creating || formData.allowedAreas.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {creating ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Globe size={16} />
                      Create Widget
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateForm(false);
                    setFormData({
                      clientId: '',
                      title: 'Eligibility Checker',
                      primaryColor: '#3182ce',
                      successText: 'Congratulations! Your postcode is eligible.',
                      failureText: 'Sorry, this postcode is not eligible.',
                      allowedAreas: []
                    });
                  }}
                  disabled={creating}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
            
            <WidgetPreview
              title={formData.title}
              primaryColor={formData.primaryColor}
              successText={formData.successText}
              failureText={formData.failureText}
            />
          </div>
        </div>
      )}

      {/* Edit Widget Form */}
      {editingWidget && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Edit Widget</h3>
            <button
              onClick={handleCancelEdit}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X size={20} className="text-gray-500" />
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleUpdateWidget} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Client ID
                </label>
                <input
                  type="text"
                  value={editingWidget.client_id}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                />
                <p className="text-xs text-gray-500 mt-1">Client ID cannot be changed</p>
              </div>
              
              <div>
                <label htmlFor="editTitle" className="block text-sm font-medium text-gray-700 mb-2">
                  Widget Title
                </label>
                <input
                  id="editTitle"
                  type="text"
                  value={editFormData.title}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, title: e.target.value }))}
                  disabled={updating}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50"
                />
              </div>

              <div>
                <label htmlFor="editPrimaryColor" className="block text-sm font-medium text-gray-700 mb-2">
                  Primary Color
                </label>
                <input
                  id="editPrimaryColor"
                  type="color"
                  value={editFormData.primaryColor}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, primaryColor: e.target.value }))}
                  disabled={updating}
                  className="w-full h-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50"
                />
              </div>

              <div>
                <label htmlFor="editSuccessText" className="block text-sm font-medium text-gray-700 mb-2">
                  Success Message
                </label>
                <input
                  id="editSuccessText"
                  type="text"
                  value={editFormData.successText}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, successText: e.target.value }))}
                  disabled={updating}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50"
                />
              </div>

              <div>
                <label htmlFor="editFailureText" className="block text-sm font-medium text-gray-700 mb-2">
                  Failure Message
                </label>
                <input
                  id="editFailureText"
                  type="text"
                  value={editFormData.failureText}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, failureText: e.target.value }))}
                  disabled={updating}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Allowed Funding Areas *
                </label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto border border-gray-300 rounded-lg p-3">
                  {FUNDING_AREAS.map((area) => (
                    <label key={area} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={editFormData.allowedAreas.includes(area)}
                        onChange={() => toggleAreaSelection(area, true)}
                        disabled={updating}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>{area}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={updating || editFormData.allowedAreas.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {updating ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Check size={16} />
                      Update Widget
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={updating}
                  className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
            
            <WidgetPreview
              title={editFormData.title}
              primaryColor={editFormData.primaryColor}
              successText={editFormData.successText}
              failureText={editFormData.failureText}
            />
          </div>
        </div>
      )}

      {/* Widgets List */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {widgets.length === 0 ? (
          <div className="p-8 text-center">
            <Globe size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Widgets</h3>
            <p className="text-gray-600 mb-4">
              You don't have any widgets yet. Create one to get started with embeddable eligibility checkers.
            </p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] transition-colors"
            >
              <Plus size={16} />
              Create Your First Widget
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {widgets.map((widget) => (
              <div key={widget.id} className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-medium text-gray-900">{widget.title}</h3>
                      <div 
                        className="w-4 h-4 rounded-full border-2 border-gray-300"
                        style={{ backgroundColor: widget.primary_color }}
                        title={`Primary color: ${widget.primary_color}`}
                      />
                      <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                        widget.is_active 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {widget.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">
                      Client ID: <code className="bg-gray-100 px-1 rounded">{widget.client_id}</code>
                    </p>
                    <p className="text-sm text-gray-600 mb-2">
                      Areas: {widget.allowed_area_slugs.join(', ')}
                    </p>
                    <p className="text-xs text-gray-500">
                      Created: {new Date(widget.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <a
                      href={`/widget.html?clientId=${widget.client_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition-colors"
                    >
                      <ExternalLink size={14} />
                      Preview
                    </a>
                    <button
                      onClick={() => handleEditWidget(widget)}
                      className="inline-flex items-center gap-1 px-3 py-1 text-sm text-orange-600 hover:text-orange-800 hover:bg-orange-50 rounded transition-colors"
                    >
                      <Edit size={14} />
                      Edit
                    </button>
                    <button
                      onClick={() => handleCopyEmbedCode(widget.client_id)}
                      className="inline-flex items-center gap-1 px-3 py-1 text-sm text-green-600 hover:text-green-800 hover:bg-green-50 rounded transition-colors"
                    >
                      {copiedCode === widget.client_id ? (
                        <>
                          <Check size={14} />
                          Copied
                        </>
                      ) : (
                        <>
                          <Code size={14} />
                          Embed
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => handleDeleteWidget(widget.id)}
                      className="inline-flex items-center gap-1 px-3 py-1 text-sm text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition-colors"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}