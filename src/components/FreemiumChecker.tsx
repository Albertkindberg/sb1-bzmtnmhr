import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin, CheckCircle2, XCircle, Info, Loader2, ArrowRight, Check, Shield, Sparkles
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { MultiSelect } from './MultiSelect';
import { Footer } from './Footer';
import { PrivacyNotice } from './PrivacyNotice';
import { usePageTitle } from '../hooks/usePageTitle';
import { normalizePostcode } from '../utils/postcodes';

const BRAND = '#00703c';
const BRAND_HOVER = '#005a31';

const FUNDING_AREAS = [
  'Cornwall','CPCA','East Midlands','England Non-devolved','GMCA','LCRCA','London','NEMCA',
  'Scotland','SYMCA','TVCA','Wales','WECA','WMCA','WYCA','YNYCA',
];

type ResultState =
  | { status: 'idle' }
  | { status: 'loading' }
  | {
      status: 'done';
      eligible: boolean | null; // null when no areas selected
      foundArea: string | null;
      selectedAreas: string[];
      postcode: string;
    }
  | { status: 'error'; message: string };

export function FreemiumChecker() {
  usePageTitle('Postcode Eligibility Checker');

  const [postcode, setPostcode] = useState('');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [result, setResult] = useState<ResultState>({ status: 'idle' });
  const [showPrivacyNotice, setShowPrivacyNotice] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const liveRegionRef = useRef<HTMLDivElement>(null);

  const cleanedPostcode = useMemo(() => postcode.toUpperCase().replace(/\s+/g, ''), [postcode]);
  const isValidPostcode = useMemo(
    () => /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(cleanedPostcode),
    [cleanedPostcode]
  );

  // Allow checking with postcode only (areas optional)
  const disableCheck = !postcode.trim() || !isValidPostcode || result.status === 'loading';

  const ctaLabel = useMemo(() => {
    if (!postcode.trim() || !isValidPostcode) return 'Enter a valid postcode';
    return selectedAreas.length === 0 ? 'Check funding area' : 'Check eligibility';
  }, [postcode, isValidPostcode, selectedAreas.length]);

  useEffect(() => {
    if (!liveRegionRef.current) return;
    if (result.status === 'loading') liveRegionRef.current.textContent = 'Checking postcode…';
    if (result.status === 'error') liveRegionRef.current.textContent = 'There was an error.';
    if (result.status === 'done') {
      liveRegionRef.current.textContent =
        result.eligible === null
          ? (result.foundArea ? `Found in ${result.foundArea}.` : 'No matching funding area found.')
          : result.eligible
          ? 'Eligible postcode found.'
          : 'Not eligible for selected areas.';
    }
  }, [result]);

  const formatForDisplay = (raw: string) => {
    const norm = normalizePostcode(raw);
    const m = norm.match(/^([A-Z]{1,2})(\d{1,2}[A-Z]?)(\d)([A-Z]{2})$/);
    return m ? `${m[1]}${m[2]} ${m[3]}${m[4]}` : norm;
  };

  const handleCheck = async () => {
    if (!postcode.trim()) { setFormError('Enter a postcode.'); return; }
    if (!isValidPostcode) { setFormError('Enter a valid UK postcode, e.g. BN1 1NB.'); return; }

    setFormError(null);
    setResult({ status: 'loading' });

    try {
      const normalized = normalizePostcode(postcode);
      const m = normalized.match(/^([A-Z]{1,2})(\d{1,2}[A-Z]?)(\d)([A-Z]{2})$/);
      const spacedPostcode = m ? `${m[1]}${m[2]} ${m[3]}${m[4]}` : normalized;

      const { data, error } = await supabase
        .from('funding_areas')
        .select('postcode, area')
        .eq('postcode', spacedPostcode);

      if (error) throw error;

      const foundArea = data && data.length > 0 ? data[0].area : null;
      const isEligible =
        selectedAreas.length > 0 && foundArea
          ? selectedAreas.includes(foundArea)
          : null;

      setResult({
        status: 'done',
        eligible: isEligible,
        foundArea,
        selectedAreas,
        postcode: formatForDisplay(postcode),
      });
    } catch (e) {
      console.error('Eligibility check error:', e);
      setResult({ status: 'error', message: 'Failed to check postcode. Please try again.' });
    }
  };

  const handleEnter = (e: React.KeyboardEvent) => { if (e.key === 'Enter') handleCheck(); };

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur border-b border-neutral-200">
  <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
    <div className="flex items-center gap-3">
      <img src="/ASF Favicon (2).svg" alt="ASF Logo" className="w-9 h-9" />
      <div>
        <h1 className="text-lg font-semibold text-neutral-900">Postcode Eligibility Checker</h1>
        <p className="text-xs text-neutral-500">Free instant check</p>
      </div>
    </div>

    {/* Actions */}
    <div className="flex items-center gap-3">
      {/* Contact us (black) */}
      <a
        href="mailto:albert@asfpostcodechecker.co.uk?subject=Question%20about%20Postcode%20Checker"
        className="inline-flex items-center gap-2 text-sm px-4 py-2 rounded-lg bg-neutral-900 text-white hover:bg-neutral-800"
      >
        Contact us
      </a>

      {/* Sign in (green) */}
      <Link
        to="/sign-in"
        style={{ backgroundColor: BRAND, color: '#fff' }}
        className="inline-flex items-center gap-2 text-sm px-4 py-2 rounded-lg font-medium transition-colors"
        onMouseOver={(e) => ((e.currentTarget as HTMLAnchorElement).style.backgroundColor = BRAND_HOVER)}
        onMouseOut={(e) => ((e.currentTarget as HTMLAnchorElement).style.backgroundColor = BRAND)}
      >
        Sign in <ArrowRight size={16} />
      </Link>
    </div>
  </div>
</header>


      {/* Main */}
      <main className="flex-1">
        <section className="max-w-5xl mx-auto px-4 py-10">
          {/* Hero */}
          <div className="text-center mb-10">
            <span
              className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide uppercase text-emerald-800"
              style={{ backgroundColor: '#E6F4EC', border: '1px solid #CDE9DA', borderRadius: '9999px', padding: '4px 10px' }}
            >
              <Shield size={14} /> Accurate, fast, compliant
            </span>
            <h2 className="mt-4 text-4xl font-bold tracking-tight text-neutral-900">Check eligibility by postcode</h2>
            <p className="mt-3 text-lg text-neutral-600">
              Enter a postcode to find its funding area. Select areas if you want to test eligibility.
            </p>
          </div>

          {/* Form + Result */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Form Card */}
            <div className="lg:col-span-2 bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
              <div className="space-y-6">
                {/* Postcode */}
                <div>
                  <label htmlFor="postcode" className="block text-sm font-medium text-neutral-900 mb-2">Postcode</label>
                  <input
                    id="postcode"
                    type="text"
                    value={postcode}
                    onChange={(e) => setPostcode(e.target.value.toUpperCase())}
                    onBlur={(e) => setPostcode(formatForDisplay(e.target.value))}
                    onKeyDown={handleEnter}
                    placeholder="e.g. BN1 1NB"
                    disabled={result.status === 'loading'}
                    className="w-full h-12 px-4 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-neutral-900 disabled:bg-neutral-100"
                    aria-invalid={!!formError && !isValidPostcode}
                    aria-describedby="postcode-help"
                  />
                  <div id="postcode-help" className="mt-2 flex items-center gap-2 text-xs text-neutral-500">
                    <Info size={14} /> Use full postcode. We’ll format it automatically.
                  </div>
                </div>

                {/* Areas (optional) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-medium text-neutral-900">Funding areas (optional)</label>
                    <div className="text-xs text-neutral-500 flex items-center gap-1">
                      <Sparkles size={14} className="text-amber-500" />
                      Choose to test eligibility
                    </div>
                  </div>
                  <MultiSelect
                    options={FUNDING_AREAS}
                    value={selectedAreas}
                    onChange={setSelectedAreas}
                    placeholder="Select funding areas… (optional)"
                    disabled={result.status === 'loading'}
                  />
                  <p className="mt-2 text-xs text-neutral-500">Skip this to just find the funding area for a postcode.</p>
                </div>

                {/* Errors */}
                {formError && (
                  <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                    <XCircle size={18} className="mt-0.5 flex-shrink-0" />
                    {formError}
                  </div>
                )}

                {/* Primary CTA (brand green) */}
                <button
                  onClick={handleCheck}
                  disabled={disableCheck}
                  style={{ backgroundColor: disableCheck ? '#A8B4AD' : BRAND, color: '#fff' }}
                  className="w-full inline-flex items-center justify-center gap-2 h-12 rounded-lg font-medium transition-colors"
                  onMouseOver={(e) => { if (!disableCheck) (e.currentTarget as HTMLButtonElement).style.backgroundColor = BRAND_HOVER; }}
                  onMouseOut={(e) => { if (!disableCheck) (e.currentTarget as HTMLButtonElement).style.backgroundColor = BRAND; }}
                >
                  {result.status === 'loading' ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Checking…
                    </>
                  ) : (
                    <>
                      <MapPin size={18} />
                      {ctaLabel}
                    </>
                  )}
                </button>

                {/* Live region */}
                <div ref={liveRegionRef} className="sr-only" role="status" aria-live="polite" aria-atomic="true" />
              </div>
            </div>

            {/* Result / Summary */}
            <aside className="lg:sticky lg:top-6">
              <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
                <h3 className="text-sm font-semibold text-neutral-900">Result</h3>
                <p className="text-xs text-neutral-500 mb-4">Updates after each check.</p>

                {result.status === 'idle' && (
                  <div className="text-sm text-neutral-600">Enter a postcode to find its funding area. Select areas to test eligibility.</div>
                )}

                {result.status === 'loading' && (
                  <div className="flex items-center gap-3 text-sm text-neutral-700">
                    <Loader2 size={18} className="animate-spin" />
                    Checking postcode…
                  </div>
                )}

                {result.status === 'error' && (
                  <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <XCircle size={18} className="text-red-600 mt-0.5" />
                    <div className="text-sm text-red-700">{result.message}</div>
                  </div>
                )}

                {result.status === 'done' && (
                  <div
                    className={[
                      'p-4 rounded-xl border',
                      result.eligible === null
                        ? 'bg-neutral-50 border-neutral-200'
                        : result.eligible
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-red-50 border-red-200',
                    ].join(' ')}
                  >
                    <div className="flex items-start gap-3">
                      {result.eligible === null ? (
                        <MapPin size={20} className="text-neutral-700 mt-0.5" />
                      ) : result.eligible ? (
                        <CheckCircle2 size={20} className="text-emerald-600 mt-0.5" />
                      ) : (
                        <XCircle size={20} className="text-red-600 mt-0.5" />
                      )}

                      <div>
                        <p
                          className={[
                            'text-sm font-medium',
                            result.eligible === null
                              ? 'text-neutral-800'
                              : result.eligible
                              ? 'text-emerald-800'
                              : 'text-red-800',
                          ].join(' ')}
                        >
                          {result.eligible === null
                            ? result.foundArea
                              ? `Found in ${result.foundArea}`
                              : 'No matching funding area found'
                            : result.foundArea
                            ? result.eligible
                              ? `Eligible in ${result.foundArea}`
                              : `Found in ${result.foundArea} — not eligible for your selected areas`
                            : 'Postcode not found in selected areas'}
                        </p>
                        <p className="mt-1 text-xs text-neutral-600">
                          Postcode: <span className="font-medium">{result.postcode}</span>
                        </p>
                      </div>
                    </div>

                    {result.selectedAreas.length > 0 && (
                      <div className="mt-4">
                        <span className="block text-xs text-neutral-500 mb-1">Selected areas</span>
                        <div className="flex flex-wrap gap-2">
                          {result.selectedAreas.map((a) => (
                            <span key={a} className="inline-flex items-center px-2.5 py-1 rounded-full text-xs bg-neutral-100 text-neutral-800 border border-neutral-200">
                              {a}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </aside>
          </div>

          {/* Product tiles */}
          <div className="mt-16">
            <div className="text-center mb-10">
              <h3 className="text-3xl font-bold text-neutral-900">All the ways to check</h3>
              <p className="mt-2 text-lg text-neutral-600">From single checks to bulk processing and CRM automation.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <article className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm text-center flex flex-col">
                <div className="w-14 h-14 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center mx-auto mb-4">
                  <MapPin size={28} />
                </div>
                <h4 className="text-lg font-semibold text-neutral-900">Bulk checker</h4>
                <p className="mt-2 text-sm text-neutral-600 flex-1">Upload spreadsheets and instantly tag eligibility by funding area.</p>
                <a
                  href="https://www.loom.com/share/fbbdc5f0d43d415b8331a2f0862ceead?sid=cc726121-dd99-4cf4-a33e-e0e1a71ee78f"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-neutral-900 text-white hover:bg-neutral-800"
                >
                  See demo <ArrowRight size={16} />
                </a>
              </article>

              <article className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm text-center flex flex-col">
                <div className="w-14 h-14 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 size={28} />
                </div>
                <h4 className="text-lg font-semibold text-neutral-900">Website widget</h4>
                <p className="mt-2 text-sm text-neutral-600 flex-1">Let learners self-check eligibility on your site and route qualified leads.</p>
                <a
                  href="https://functionalskillsuk.co.uk/eligibility-checker/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-neutral-900 text-white hover:bg-neutral-800"
                >
                  See example <ArrowRight size={16} />
                </a>
              </article>

              <article className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm text-center flex flex-col">
                <div className="w-14 h-14 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center mx-auto mb-4">
                  <Sparkles size={28} />
                </div>
                <h4 className="text-lg font-semibold text-neutral-900">CRM integration</h4>
                <p className="mt-2 text-sm text-neutral-600 flex-1">Auto-check on lead create/update. Works with HubSpot, Salesforce, Dynamics and more.</p>
                <a
                  href="https://www.loom.com/share/b92d28b4517148a7aca43539f272be6f?sid=6f786081-bbfa-49e0-b0ac-3a6ddfcb0d3a"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-neutral-900 text-white hover:bg-neutral-800"
                >
                  See demo <ArrowRight size={16} />
                </a>
              </article>
            </div>
          </div>

         {/* Pricing CTA (white card, second-to-last) — FULL WIDTH */}
<div className="mt-16">
  <div className="bg-white w-full border border-neutral-200 rounded-2xl p-8 shadow-sm text-center">
    <h4 className="text-2xl font-semibold text-neutral-900">
      Ready to streamline eligibility?
    </h4>
    <p className="mt-2 text-neutral-600">
      See plans and bundles tailored to your usage.
    </p>
    <Link
      to="/pricing"
      style={{ backgroundColor: BRAND, color: '#fff' }}
      className="mt-6 inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg font-medium transition-colors"
      onMouseOver={(e) => ((e.currentTarget as HTMLAnchorElement).style.backgroundColor = BRAND_HOVER)}
      onMouseOut={(e) => ((e.currentTarget as HTMLAnchorElement).style.backgroundColor = BRAND)}
    >
      View pricing
      <ArrowRight size={18} />
    </Link>
  </div>
</div>

        </section>
      </main>

      <Footer onPrivacyClick={() => setShowPrivacyNotice(true)} />
      {showPrivacyNotice && <PrivacyNotice onClose={() => setShowPrivacyNotice(false)} />}
    </div>
  );
}
